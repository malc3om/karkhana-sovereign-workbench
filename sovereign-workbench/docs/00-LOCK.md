# 00 — LOCK MANIFEST (v1.0, 2026-09-20)

**PS 26117 · MRPL · Sovereign On-Premise Agentic AI Workbench (working name: KARKHANA)**

This is the front door. Three documents and this manifest are **FINAL**. Nothing in them may be
contradicted by code, slides, or conversation without a dated amendment row in that document's
own amendment table. Code may lag a document; code may never silently disagree with it.

---

## 1. What is locked

| Artifact | Path | State |
|---|---|---|
| Research & tech stack | `docs/01-research-and-tech-stack.md` | **LOCKED** — stack table, model pool, 20-source audit, hard rules, verification log |
| Requirements & innovation | `docs/02-requirements-and-innovation.md` | **LOCKED** — 6 PS criteria → 29 requirements + 6 innovation points + scope contract |
| Backend architecture & flows | `docs/03-backend-architecture-and-flows.md` | **LOCKED** — topology, request lifecycle, per-subsystem process flows, API contract, error model |
| This manifest | `docs/00-LOCK.md` | **LOCKED** |
| Role bundles | `roles/<id>/role.yaml` + `workstation.yaml` ×3 | **LOCKED** (bundle contract in `roles/README.md`) |
| Model registry | `models/registry.yaml` | **LOCKED** (7 entries, all tags verified to exist) |
| UI design language | `ui/css/style.css` + `ui/index.html` + `ui/js/*` | **LOCKED** (Pieces-style wizard + workstation) |

## 2. Verification status (what was actually checked, 2026-09-20)

**Verified against primary sources — Ollama tag listings + HuggingFace model cards:**

- All 7 registry tags exist, with real sizes: `qwen3:4b-instruct` 2.5 GB/256K · `qwen3:4b` 2.5 GB/256K · `qwen3:8b` 5.2 GB/**40K** · `qwen3:14b` 9.3 GB/**40K** · `qwen2.5-coder:7b` 4.7 GB/32K · `qwen3-vl:4b-instruct` 3.3 GB/256K · `qwen3-vl:8b` 6.1 GB/256K. Fallback `qwen3-vl:2b-instruct` 1.9 GB/256K.
- Licences: Qwen3-VL-4B-Instruct **Apache-2.0** · Qwen3-Embedding-0.6B **Apache-2.0** · Phi-4-mini-instruct **MIT** · sarvamai/sarvam-30b **Apache-2.0** (32.15B params, F32 weights = 128.6 GB download, tool-calling template, 21 Indic languages).
- PS text re-confirmed verbatim against the official listing, including the dataset clause *"no proprietary data required"*.

**Verified operationally:** `main.py` (all 7 endpoints + 3 static mounts) · `llm.py` · `registry.py` select logic · `router.py` cascade · `loop.py` ReAct protocol · all 11 tools · `audit.py` · `kb/ingest.py` · `sandbox/Dockerfile` · `docker-compose.yml` airlock topology · the served UI (HTTP 200, all assets, fonts, live API responses).

**NOT verified — do not claim:**

1. **PaddleOCR-VL specifics** — the family exists (`PaddlePaddle/PaddleOCR-VL`, 0.9B, olmOCR-bench 80), but the repo id `-1.6`, the "official 0.94 GB GGUF" and the Apache-2.0 tag could not be confirmed. **Demoted to optional; Qwen3-VL-4B is the single visual model.** Nothing in the demo depends on it.
2. **Any test count** — superseded 2026-09-26: four suites exist (`test_api_security` 4, `test_router` 14, `test_workbench_api` 27, `test_agent_loop` 27) = **72 collected**, and the entry point is now `python -m pytest tests -q`. The superseded `python -m unittest discover` invocations under-collected at **31**, because `test_router.py` and `test_agent_loop.py` are bare `def test_*` functions rather than `unittest.TestCase` classes, so unittest never loads them. Three consecutive `pytest tests -q` runs on 2026-09-26 pass 72/72 and leave no `logs/audit.jsonl` in the tree, which is the check that the suite is actually isolated. A count is still not a claim about coverage.
3. **Anything marked PLANNED** in doc 03 §14 — that list is the definitive "not built" register, and was reconciled against the tree on 2026-09-26.
4. **`frontend/` landing page** — *reconciled 2026-09-26: this item previously read "it loads GSAP from `cdn.jsdelivr.net`". That reference is no longer in the tree.* `frontend/index.html` loads only `/css/style.css` and `/js/app.js`; `frontend/src/main.ts` line 1 imports `{ gsap } from "gsap"`, the npm dependency pinned in `package.json`; and a grep for `jsdelivr|unpkg|cdn\.` across `frontend/` and `ui/` returns nothing. The shipped `ui/` build was and stays unaffected: `ui/index.html` loads only local assets, `ui/js/app.js` has GSAP inlined, and `ui/js/vendor/gsap.min.js` + `ScrollTrigger.min.js` are vendored on disk. Standing caution, not a finding: `frontend/` is the source tree and `ui/` is what ships, so re-check both before the demo rather than treating this as permanent proof (risk R6 / FR-LAND-1).
5. **The VLM's own reading quality** — the NEW-T1/NEW-T2 verifier ships and is unit-tested with the model call stubbed, but no real read has run on this host (Ollama down, no GPU). The *verifier* is verified; the *reader* is not.

**New requirement discovered by verification:** Qwen3-VL needs **Ollama ≥ 0.12.7**. Pin it in the runner image and assert it in preflight — an older Ollama fails the vision lane silently.

---

## 3. The critical path (five things that actually decide the outcome)

Everything else is polish. In order:

| # | Item | Why it decides | Size of job |
|---|---|---|---|
| 1 | **Guard-before-tool gate** — `policy_check(role, tool, args)` between tool lookup and execution; blocks become observations + `blocked` event + audit record with role id+version | The docs promise "denials are enforced, not advisory." Today they aren't. This is the enforcement point for roles-as-data (innovation #1) | ~50 lines + hermetic tests |
| 2 | **Hash-chained audit + verify + tamper drill + certificate** | The single highest-value stage moment: edit a line → Verify goes RED. Turns the sovereignty claim into evidence | ~30 lines + UI wiring |
| 3 | **Fix KB page numbers** — everything currently ingests as `p1` | A citation `[SOP/MECH/042 p14]` is **false** today. Never put an unverifiable citation on stage | small ingest change |
| 4 | **Rehearse on the demo machine** — Ollama ≥ 0.12.7, all models pulled, Docker sandbox built, 7-minute script twice consecutively | Risk R1: nothing has run end-to-end. This is the only item that can lose the whole thing | a day, plus drills |
| 5 | **Offline bundle** — images + weights + wheels + seed + checksums, restore-rehearsed on a clean machine | The venue has no internet. Nothing can be downloaded there | Phase 4.1 |

Not on the critical path, in priority order after the five above: structured extraction schema (1.5.3) · refusal/grounding banner + citation verifier (2.2) · routing eval + calibration (1.5.5) · provenance sidecar (1.5.4) · witness radar (2.3) · Role Compiler backend · task board · model-approval flow.

## 4. The demo/claim line (never blur it)

**Demoed live on one workstation:** router auto-selection with reasons (≥2 task types) · scanned report → findings with `ILLEGIBLE` → Word approval note opened live · coding task run and verified in the sandbox · multimodal (P&ID / handwriting / photo) · live egress witness + deliberate-failure drill · role-scoped block (once the gate lands) · (target) audit chain verify + tamper drill.

**Claimed on a slide, with config shipped — never said to be running:** GPU pooling / multi-node · NAS-streamed 744B–2.8T async batch lane · CubeSandbox microVM + audited L7 egress · corpus-scale fine-tuning · RBAC/SSO/LDAP/retention · hundreds of roles · Sarvam-30B/105B lanes.

**Burned from the product (do not resurrect):** Jev/any cloud decision API · any cloud LLM or hosted memory · browser/web automation (ego-lite) · cloud-API tutorials (build-ai-agents-free) · odysseus/agenticSeek as components (AGPL/GPL) · OpenHarness as a runtime (needs a cloud subscription) · a virtual terminal in place of the sandbox · C2PA claims.

## 5. Standing rules

1. **Honesty engineering is not optional.** `ILLEGIBLE` over guesses. "NOT ENFORCED on this host" over fake green. Indicative-eval headers. Preview chips on anything unbuilt. The system prefers to *look broken over looking right*.
2. **Two registries, both data.** Adding a model = weights + a registry line (admin-approved). Adding a role = a folder of YAML. Neither is a code change — that is the PS's "addable without redesign."
3. **Layout can never widen permissions.** `workstation.yaml` is presentation; the gate reads `role.yaml` only.
4. **Autonomy is earned.** L1 report-only by default; L2 needs evals ≥90% + a verifier track record; L3 needs a named owner. Demotion is one click and logged.
5. **No new runtime without a PS criterion.** The freeze is the contract. Every dependency is another thing that must prove it never phones home.
6. **The tool registry stays at 5 families.** If behaviour needs code, it belongs in a tool or the policy layer — never in a role file.
7. **Every number on a slide is reproducible** by a judge running the shipped script on the spot.

## 6. Why this wins (the positioning, in one paragraph)

Everything that exists today is a chat console with RAG (Open WebUI, LibreChat), a workflow
builder (Dify), or an agent framework (agenticSeek) — none produce **signable PSU deliverables**,
none provide **tamper-evident audit plus per-process egress evidence**, and none let the
organisation **compile its own governed roles from its own SOPs**. That triangle — deliverables,
evidentiary sovereignty, role ownership — is the unclaimed space. The closest shipping product
(odysseus, AGPL, 87k★) ships email, calendar and web research, which means it cannot pass the
air-gap clause as shipped.

## 7. Lock statement

**Locked 2026-09-20.** From this point: no new runtimes, no new models outside the registry
process, no new claims beyond §4, and no edits to the three documents except appended amendment
rows. If reality diverges from a document, the document gets an amendment row first — that is the
only change path.

**Open team decisions still outstanding (they do not block the build):** product-name
ratification · team/workstream assignment · whether a memory layer (EverOS / ai-memory) is in
scope post-SIH · whether the Sarvam lane ships as a llama.cpp sidecar.
| 2026-09-26 | **Amendment 1 - the vision lane became a verifier, and the demo/claim line held.** NEW-T1/NEW-T2 shipped: a page is read in bands and then read again independently, and the two are scored on normalised extracted values, with any single contested value failing the check. NEW-T3 shipped and is wired into the plan gate and the approval re-check. Nothing here moved the claim line: no GPU host, no PaddleOCR, no Needle, and the reader itself is unverified - so the demo claim is still verification and refusal, not OCR accuracy. Lock rule 5 was honoured under pressure: Pillow would have made tiling cleaner, but it is not in requirements.txt and no PS criterion demands it, so tiling is opportunistic and its absence is reported rather than hidden. Doc 03 section 14 was corrected, because a not-built register that lists built things as missing is itself a false claim. | team |

| 2026-09-26 | **Amendment 2 - L1 became a tri-state, optional semantic lane, and the router said so out loud.** `orchestrator/config.py` now defaults `LAYA_ENABLED` to `auto` rather than `0`: `auto` uses Laya if the package imports and otherwise falls back to the deterministic keyword classifier, reporting `laya: "not-installed"` through `/api/registry`; `0` never uses it even when installed. `laya>=0.1` lives in a new `orchestrator/requirements-routing.txt` and is deliberately absent from `requirements.txt`, because it pulls torch and a CPU-only plant must install the base app without a multi-gigabyte ML stack. Lock rule 5 held: the new lane was admitted as optional, not as a sixth runtime, and the decision trace names the engine that actually ran (`L1-laya-v1` vs the classifier's own name) so the UI cannot claim Laya drove a decision it did not. An uncalibrated Laya answer (no confidence) is escalated to the L2 judge rather than allowed to decide alone. Two tests in `tests/test_router.py` now drive the adapter with a stand-in Router, and two more pin the tri-state itself: `auto` must degrade gracefully with the reason reported, and `1` must REFUSE rather than fall back. That second test exists because a documentation pass caught the first implementation collapsing `1` and `auto` into the same boolean - so "require Laya" was documented but not shipped. Setting `1` is the operator naming the engine they approved; silently degrading to a different classifier would run something other than what was signed off on while the UI kept looking healthy. `LAYA_REQUIRED` now makes that refusal real, and `/api/registry` reports `laya: "required-but-missing"`. The suite is 70. | team |
| 2026-09-26 | **Amendment 3 - the test-count and CDN entries were reconciled against the tree, and one of them was wrong in a way that flattered us.** The §2 item 2 count was stale on two axes: `test_router` is 12, not 10, and the suite total is 70, not 67; the entry point is now `python -m pytest tests -q`. The old `python -m unittest discover` was under-collecting at 31 tests against 70 under pytest, because `test_router.py` and `test_agent_loop.py` are bare `def test_*` functions rather than `unittest.TestCase` classes - so the old command was reporting a green "OK" over 39 tests it never loaded, which is exactly the failure mode honesty rule 1 exists to prevent. Separately, §2 item 4's `cdn.jsdelivr.net` GSAP claim no longer matches the tree: `frontend/src/main.ts` imports GSAP from the npm package and the shipped `ui/js/app.js` bundles it locally with no external reference, so the shipped UI is clean. The item is kept, not deleted, because `frontend/` is the source tree and `ui/` is what ships - the check has to be repeated, not filed. The count is also no longer hedged: an earlier pass of this reconciliation had recorded the suite as "not yet deterministic" after a back-to-back run produced anchor disagreements. That was not flakiness, it was a real bug, and it is fixed - see Amendment 4. Three consecutive clean runs now pass 70/70. | team |

| 2026-09-26 | **Amendment 4 - the anchor was bound at import, and that was a real bug, not flake.** `audit.ANCHOR_PATH` was a module constant derived from `config.AUDIT_LOG` when `orchestrator.audit` was first imported. The trail is operator-configurable and the test suite redirects it into a temp directory per test, so a redirected trail still wrote its anchor to the *real* repository file: two tests fought over one anchor, and the second append was refused with `AuditIntegrityError: the audit head does not match its anchor` - a security control firing correctly on a state nobody had tampered with. Five tests failed until `anchor_path()` derived the location per call. The suite is now genuinely isolated, which is verified by the fact that a full run no longer creates `logs/audit.jsonl` in the tree at all. This is recorded because the visible symptom (intermittent red tests) looked like flakiness and would have been filed as such; the audit trail refusing to append was the correct behaviour meeting a bug in how the trail was addressed. Honesty rule 1 applies to the team's own tooling before it applies to the product. | team |