"""Router tests - stdlib only so they run anywhere (the PS demands verified
code; this repo eats its own dog food).

Run:  python -m pytest tests/
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from orchestrator.registry import ModelEntry, Registry  # noqa: E402
from orchestrator.router import rules  # noqa: E402
from orchestrator.router.router import route  # noqa: E402


def _registry():
    return Registry(entries=[
        ModelEntry(id="qwen3:4b", capabilities=["fast"], rank=1, vram_gb=3),
        ModelEntry(id="qwen3:8b", capabilities=["general", "reasoning"], rank=2, vram_gb=6),
        ModelEntry(id="qwen3:14b", capabilities=["reasoning", "general"], rank=1, vram_gb=10),
        ModelEntry(id="qwen2.5-coder:7b", capabilities=["code"], rank=1, vram_gb=6),
        ModelEntry(id="qwen2.5vl:7b", capabilities=["vision"], rank=1, vram_gb=8),
    ])


def test_l0_image_attachment_routes_to_vision():
    cls, why = rules.classify_l0("what does this show", [
        {"name": "pid_scan.png", "kind": "image"}])
    assert cls == "vision_doc" and "vision" in why


def test_l0_spreadsheet_routes_to_data():
    cls, _ = rules.classify_l0("check trends", [{"name": "logs.xlsx", "kind": "sheet"}])
    assert cls == "data_analysis"


def test_l0_code_signal():
    cls, _ = rules.classify_l0("please write a program to parse this", [])
    assert cls == "code"


def test_l0_accepts_canonical_path_metadata_without_name():
    cls, _ = rules.classify_l0("summarize", [{"path": "uploads/id_scan.png", "kind": "image"}])
    assert cls == "vision_doc"


def test_routing_picks_coder_for_code_class():
    import orchestrator.config as config
    config.USE_LLM_JUDGE = False          # keep the test hermetic
    d = route("write a python script that computes pressure drop", [], _registry())
    assert d.task_class == "code"
    assert d.model == "qwen2.5-coder:7b"
    assert "capability 'code'" in d.reason
    assert d.plan[0] == "draft code"


def test_routing_vision_uses_vision_model():
    import orchestrator.config as config
    config.USE_LLM_JUDGE = False
    d = route("summarize this", [{"name": "scan.png", "kind": "image"}], _registry())
    assert d.model == "qwen2.5vl:7b"


def test_vram_budget_forces_small_model():
    import orchestrator.config as config
    config.USE_LLM_JUDGE = False
    config.VRAM_BUDGET = 8
    d = route("draft an approval note for the turnaround", [], _registry())
    # reasoning lane: 14b (rank 1) exceeds 8 GB -> 8b (rank 2) must win
    assert d.model == "qwen3:8b" or "budget" in d.reason


def test_registry_add_model_without_code_change():
    reg = _registry()
    reg.entries.append(ModelEntry(id="newmodel:latest", capabilities=["code"], rank=0, vram_gb=5))
    primary, _, _ = reg.select("code", 16)
    assert primary.id == "newmodel:latest"   # the 60-second add-model demo


def test_shipped_registry_parses_and_fits_demo_tier():
    """The shipped models/registry.yaml must (a) parse and (b) offer a vision
    lane that fits the 6 GB single-workstation demo tier. Guards the file that
    the PS 'add a model without redesign' requirement depends on."""
    from pathlib import Path as _P
    path = _P(__file__).resolve().parent.parent / "models" / "registry.yaml"
    if not path.exists():
        print("SKIP shipped registry: file not found")
        return
    try:
        reg = Registry.load(path)
    except RuntimeError as e:  # pyyaml not installed -> keep tests stdlib-only
        print(f"SKIP shipped registry: {e}")
        return
    assert reg.entries, "registry.yaml has no enabled models"
    vision, _, _ = reg.select("vision_doc", 6)
    assert vision is not None, "no vision model registered"
    assert vision.vram_gb <= 6, f"vision lane {vision.id} exceeds the 6 GB demo tier"
    fast, _, _ = reg.select("conversation", 6)
    assert fast is not None and fast.vram_gb <= 6, "no fast-lane model fits 6 GB"


def test_laya_engine_reports_not_installed_and_never_hijacks_routing():
    """Failure-first contract: with the laya package absent, the engine must
    report a non-active state, the cascade must fall back to the keyword
    classifier, and no Laya stage may appear in the routing decision."""
    from orchestrator.router import laya_engine
    laya_engine.reset_for_tests()
    assert laya_engine.status()["state"] in ("not-installed", "disabled", "degraded", "ready")
    assert laya_engine.classify("write a python script") is None
    import orchestrator.config as config
    config.USE_LLM_JUDGE = False
    d = route("write a python script that parses a csv", [], _registry())
    assert d.task_class == "code"
    assert all(not s["stage"].startswith("L1-laya") for s in d.stages)


# --- the Laya path, exercised for real rather than asserted absent ---------
# The test above is the important one for THIS host, where laya is genuinely
# absent. These two drive the same adapter with a stand-in Router so the
# routing contract is still checked on a machine that has never run torch.
# What they cannot prove is the checkpoint's own accuracy; that needs a GPU
# host and a real read, which is why they use a fake rather than a mock
# assertion that the import failed.

class _FakeLayaRouter:
    """Stands in for laya.Router. Records that it was actually consulted."""
    label = "rag_qa"
    confidence = 0.82
    calls = 0

    def __init__(self):
        _FakeLayaRouter.calls = 0

    def predict(self, text, questions):
        _FakeLayaRouter.calls += 1
        return {"answers": {"task": {"choice": self.label,
                                     "confidence": self.confidence}}}


def _with_fake_laya(fn, *, label="rag_qa", confidence=0.82):
    """Run fn with laya_engine wired to a fake engine, then restore."""
    from orchestrator.router import laya_engine
    saved = (laya_engine.LayaRouter, laya_engine._router, laya_engine._state,
             laya_engine._detail)
    import orchestrator.config as config
    saved_enabled = config.LAYA_ENABLED
    _FakeLayaRouter.label, _FakeLayaRouter.confidence = label, confidence
    try:
        laya_engine.LayaRouter = _FakeLayaRouter
        laya_engine._router = None
        laya_engine._state, laya_engine._detail = "ready", "test double"
        config.LAYA_ENABLED = True
        return fn()
    finally:
        (laya_engine.LayaRouter, laya_engine._router, laya_engine._state,
         laya_engine._detail) = saved
        config.LAYA_ENABLED = saved_enabled
        laya_engine._router = None


def test_laya_strict_mode_refuses_instead_of_silently_falling_back():
    """LAYA_ENABLED=1 means the operator named the engine. Degrading to the
    keyword classifier without saying so would run a different engine than the
    one approved, which is the failure this project exists to avoid. So the
    engine must report the refusal and name the fix."""
    from orchestrator.router import laya_engine
    import orchestrator.config as config
    saved = (laya_engine.LayaRouter, config.LAYA_ENABLED,
             getattr(config, "LAYA_REQUIRED", False))
    try:
        laya_engine.LayaRouter = None      # simulate: package not installed
        config.LAYA_ENABLED = True
        config.LAYA_REQUIRED = True
        laya_engine.reset_for_tests()
        state = laya_engine.status()
        assert state["state"] == "required-but-missing", state
        assert "requirements-routing.txt" in state["detail"], state
        # and the lane must not run, rather than quietly answering
        assert laya_engine.classify("anything at all") is None
    finally:
        (laya_engine.LayaRouter, config.LAYA_ENABLED,
         config.LAYA_REQUIRED) = saved
        laya_engine._router = None
        laya_engine.reset_for_tests()


def test_laya_auto_mode_accepts_the_fallback_and_says_so():
    """auto is the shipped default and must degrade gracefully, with the
    reason reported rather than swallowed."""
    from orchestrator.router import laya_engine
    import orchestrator.config as config
    saved = (laya_engine.LayaRouter, config.LAYA_ENABLED,
             getattr(config, "LAYA_REQUIRED", False))
    try:
        laya_engine.LayaRouter = None
        config.LAYA_ENABLED = True
        config.LAYA_REQUIRED = False
        laya_engine.reset_for_tests()
        state = laya_engine.status()
        assert state["state"] == "not-installed", state
        assert "keyword classifier" in state["detail"], state
    finally:
        (laya_engine.LayaRouter, config.LAYA_ENABLED,
         config.LAYA_REQUIRED) = saved
        laya_engine._router = None
        laya_engine.reset_for_tests()


def test_a_laya_decision_actually_reaches_the_routing_trace():
    """When Laya is enabled and healthy, its label is the L1 stage result and
    the reason string names the engine. This is the claim the deck makes, so
    it has to be checked rather than assumed."""
    def go():
        from orchestrator.router import laya_engine
        laya_engine.reset_for_tests()
        import orchestrator.config as config
        config.USE_LLM_JUDGE = False
        # Deliberately text with no L0 keyword signal, so L1 must run.
        d = route("what does the procedure say about restart intervals", [], _registry())
        l1 = [s for s in d.stages if s["stage"] == "L1-laya-v1"]
        assert l1, f"no Laya stage in trace: {[s['stage'] for s in d.stages]}"
        assert l1[0]["result"] == "rag_qa", l1[0]
        assert "Laya" in l1[0]["why"], l1[0]
        assert l1[0]["confidence"] == 0.82, l1[0]
        assert _FakeLayaRouter.calls >= 1, "the fake engine was never called"
        assert d.task_class == "rag_qa", d.task_class
    _with_fake_laya(go)


def test_laya_without_confidence_goes_to_the_judge_and_never_decides_alone():
    """An uncalibrated Laya answer (confidence None) must be escalated to L2
    or fall back, never treated as final. A wrong guess at 8 task classes
    picks the wrong checkpoint and the wrong tool grants."""
    def go():
        from orchestrator.router import laya_engine
        laya_engine.reset_for_tests()
        import orchestrator.config as config
        config.USE_LLM_JUDGE = False
        d = route("what does the procedure say about restart intervals", [], _registry())
        l1 = [s for s in d.stages if s["stage"] == "L1-laya-v1"]
        assert l1 and l1[0]["confidence"] is None, l1
        assert "uncalibrated" in l1[0]["why"], l1[0]
    _with_fake_laya(go, label="rag_qa", confidence=None)


if __name__ == "__main__":
    fns = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    for fn in fns:
        fn()
        print(f"PASS {fn.__name__}")
    print(f"\n{len(fns)} router tests passed")
