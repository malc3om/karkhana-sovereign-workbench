"""Cascade router: L0 rules -> L1 classifier -> (optional) L2 LLM judge ->
registry lookup. Every decision carries a human-readable reason; showing that
reason in the UI is the demo's proof of "automatic model selection".
"""
from dataclasses import dataclass, field

from .. import config
from ..registry import Registry, TASK_CAPABILITY
from . import laya_engine
from . import rules
from .classifier import KeywordClassifier

_classifier = KeywordClassifier()


@dataclass
class RoutingDecision:
    task_class: str
    model: str
    reason: str
    plan: list = field(default_factory=list)
    fallbacks: list = field(default_factory=list)
    confidence: float = 0.0
    stages: list = field(default_factory=list)
    requested_model: str | None = None
    override_applied: bool = False
    override_warning: str | None = None
    # NEW-T3: the plan is checked against the persona budget and the tool
    # registry before the operator is asked to approve it.
    preflight: dict = field(default_factory=dict)
    # placement: where this run will execute, and on what authority
    lane: str = "gpu"           # cpu | hybrid | gpu
    device: str = "gpu"         # the device the selected model was matched against
    profile: str = ""           # cpu | hybrid | gpu
    profile_source: str = ""    # "local probe" | "operator override"
    placement_note: str = ""


TASK_PLANS = {
    "code": ["draft code", "exec_sandbox (run + tests)", "fix on failure", "final"],
    "doc_summary": ["read source", "summarize with citations", "final"],
    "rag_qa": ["kb_search", "answer grounded in citations", "final"],
    "vision_doc": ["ocr_vision extract", "structure findings", "final"],
    "data_analysis": ["read sheet", "exec_sandbox (pandas)", "chart", "final"],
    "calculation": ["extract givens", "exec_sandbox (sympy, steps shown)", "final"],
    # The render step names a real registered tool. It used to say `gen_docs`,
    # which does not exist -- the generators are gen_approval_note, gen_excel
    # and gen_ppt -- so the flagship deliverable plan could never have run as
    # written. Caught by the NEW-T3 pre-flight check on its first live route.
    "draft_deliverable": ["gather inputs (kb_search/ocr_vision)",
                          "gen_approval_note render template", "final"],
    "conversation": ["reply"],
}


def _semantic_classify(text: str) -> tuple[str, float | None, str, str] | None:
    """L1: the laya engine when enabled, else the keyword classifier.

    Returns (task_class, confidence_or_None, why, engine_name). confidence is
    None when the engine cannot calibrate one; the caller must treat that as
    judge-eligible rather than silently final.
    """
    laya = laya_engine.classify(text)
    if laya:
        label, conf, why = laya
        return label, conf, why, "laya-v1"
    kw = _classifier.classify(text)
    return kw[0], kw[1], kw[2], _classifier.name


def route(text: str, attachments: list[dict], registry: Registry | None = None,
          persona_preferences: list[str] | None = None,
          requested_model: str | None = None,
          forbidden_capabilities: list[str] | None = None,
          policy=None) -> RoutingDecision:
    reg = registry or Registry.load(config.REGISTRY_PATH)
    stages = []

    task_class, why = rules.classify_l0(text, attachments)
    if task_class:
        stages.append({"stage": "L0-rules", "result": task_class, "why": why})
    else:
        semantic = _semantic_classify(text)
        if semantic is None:
            task_class, conf, why, engine_name = ("conversation", 0.3,
                                                  "classifier unavailable; safe default",
                                                  _classifier.name)
        else:
            task_class, conf, why, engine_name = semantic
        stages.append({"stage": f"L1-{engine_name}", "result": task_class,
                       "why": why, "confidence": conf})

        # An uncalibrated Laya guess (confidence None) must go to the L2
        # judge when one is configured; it is never allowed to be final.
        conf_for_judge = 0.0 if conf is None else conf
        if config.USE_LLM_JUDGE and conf_for_judge < 0.5:
            judged = _llm_judge(text)
            if judged:
                stages.append({"stage": "L2-judge", "result": judged[0],
                               "why": judged[1]})
                task_class = judged[0]

    # --- placement: decide the lane before choosing a checkpoint ------------
    try:
        from ..system import detected_profile  # local import keeps router importable stdlib-only
        profile = detected_profile()
    except Exception:  # noqa: BLE001 - placement must never block a run
        profile = {"profile": "gpu", "source": "unavailable", "label": "GPU only",
                   "reason": "hardware probe unavailable"}
    lane = profile.get("profile", "gpu")
    device = "cpu" if lane == "cpu" else "gpu"
    placement_note = ""
    stages.append({"stage": "placement", "result": lane,
                   "why": f"{profile.get('reason', '')} (source: {profile.get('source', 'unknown')})"})

    primary, fallbacks, why = reg.select(
        task_class, config.VRAM_BUDGET_GB,
        preferred_capabilities=persona_preferences,
        forbidden_capabilities=forbidden_capabilities,
        device=device)
    if primary is None and device == "cpu":
        # No approved checkpoint advertises CPU placement. Rather than fail the
        # request, run the smallest GPU-lane checkpoint on CPU and say so: the
        # operator gets a slow answer instead of a dead end, and the log records
        # that the placement claim was not met.
        primary, fallbacks, why = reg.select(
            task_class, config.VRAM_BUDGET_GB,
            preferred_capabilities=persona_preferences,
            forbidden_capabilities=forbidden_capabilities)
        if primary is not None:
            device = "gpu"
            placement_note = (
                f"no approved checkpoint declares CPU placement; {primary.id} will run on CPU "
                "and is expected to be slow — stage a CPU-lane model to fix this")
            stages.append({"stage": "placement-degraded", "result": primary.id,
                           "why": placement_note})
    override_applied = False
    override_warning = None
    if requested_model and requested_model != "auto":
        selected = reg.get(requested_model)
        required_cap = TASK_CAPABILITY.get(task_class, "general")
        if selected is None:
            override_warning = f"Requested model '{requested_model}' is not in the enabled registry."
        elif not selected.supports(required_cap):
            override_warning = (f"Requested model '{requested_model}' does not advertise the "
                                f"required '{required_cap}' capability.")
        elif any(selected.supports(tag) for tag in (forbidden_capabilities or [])):
            override_warning = (f"Requested model '{requested_model}' has a capability forbidden "
                                "by the active persona policy.")
        elif selected.vram_gb > config.VRAM_BUDGET_GB:
            override_warning = (f"Requested model '{requested_model}' needs {selected.vram_gb} GB, "
                                f"above the configured {config.VRAM_BUDGET_GB} GB budget.")
        else:
            primary = selected
            fallbacks = [m for m in reg.entries
                         if m.id != selected.id and m.supports(required_cap)
                         and not any(m.supports(tag) for tag in (forbidden_capabilities or []))]
            why = (f"operator selected {selected.id}; registry confirms it is enabled, fits the "
                   f"configured budget, and advertises '{required_cap}'. This is not a quality claim.")
            override_applied = True
    if primary is None:
        model_id = ""
    else:
        model_id = primary.id
    stages.append({"stage": "registry", "result": model_id, "why": why})

    reason = f"{why}; plan={TASK_PLANS.get(task_class, ['reply'])}"
    if placement_note:
        reason = f"{reason}; {placement_note}"

    # NEW-T3: validate the plan against the role's real budget before the
    # operator is asked to approve it. With no policy (internal callers, tests)
    # the plan is reported unchecked rather than silently declared fine.
    plan = TASK_PLANS.get(task_class, ["reply"])
    if policy is not None:
        from ..planner import validate as validate_plan
        preflight = validate_plan(plan, policy).as_event()
        preflight.pop("type", None)
        if preflight["verdict"] != "ok":
            stages.append({"stage": "plan-preflight", "result": preflight["verdict"],
                           "why": preflight["summary"]})
    else:
        preflight = {"verdict": "unchecked",
                     "summary": "Plan was not checked against a role budget.",
                     "findings": [], "steps": len(plan), "tool_steps": 0,
                     "unknown_tools": [], "denied_tools": [], "write_conflicts": [],
                     "cycles": [], "critical_path": [], "est_s": 0, "budget": {}}

    return RoutingDecision(
        task_class=task_class,
        model=model_id,
        reason=reason,
        plan=plan,
        fallbacks=[m.id for m in fallbacks],
        confidence=stages[0].get("confidence", 1.0) if stages else 0.0,
        stages=stages,
        requested_model=requested_model,
        override_applied=override_applied,
        override_warning=override_warning,
        preflight=preflight,
        lane=lane,
        device=device,
        profile=lane,
        profile_source=str(profile.get("source", "")),
        placement_note=placement_note,
    )


def _llm_judge(text: str):
    """Ask the small local model to classify ambiguous prompts. Returns
    (task_class, why) or None on any failure — the cascade degrades to L1."""
    prompt = (
        "Classify the user request into exactly one of: "
        + ", ".join(sorted(set(("code", "doc_summary", "rag_qa", "vision_doc",
                                "data_analysis", "calculation",
                                "draft_deliverable", "conversation"))))
        + '. Reply with strict JSON {"class": "..."} only.\n\nRequest: '
        + text[:1500]
    )
    try:
        from ..llm import chat  # local import: keeps router importable stdlib-only
        raw = chat(model=config.JUDGE_MODEL,
                   messages=[{"role": "user", "content": prompt}],
                   temperature=0.0, max_tokens=4096)
        import json, re
        m = re.search(r"\{.*\}", raw, re.S)
        cls = json.loads(m.group(0))["class"]
        if cls in ("code", "doc_summary", "rag_qa", "vision_doc", "data_analysis",
                   "calculation", "draft_deliverable", "conversation"):
            return cls, f"judge ({config.JUDGE_MODEL}) classified as {cls}"
    except Exception as e:  # noqa: BLE001 - judge is best-effort by design
        return None
    return None
