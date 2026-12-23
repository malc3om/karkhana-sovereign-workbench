# 02 — Requirements & Innovation (FINAL, locked)

**Status:** FINAL — locked 2026-09-20. See amendment table at the bottom for any change.
**Scope:** every requirement the PS imposes, what we build for each, our innovation on top,
and the exact acceptance proof. If a line here conflicts with the official PS text, the PS wins.

---

## 1. The PS, decoded — six criteria from five sentences

The official "Expected Solution" is five sentences; we track **six** criteria by splitting the
first sentence (working local deployment ⇒ model auto-selection across ≥2 task types):

| # | Criterion (C1–C6) | Verbatim PS anchor | Demo proof (what the judge sees) |
|---|---|---|---|
| C1 | **Working local deployment** on one workstation/server, mid-range GPU (smaller model sanctioned) | "demonstrable on a single workstation or server with a mid range GPU" | Boot → preflight T1 → all four flows run twice, <7 min, zero internet |
| C2 | **Model auto-selection across ≥2 task types** | "shows model auto selection across at least two different task types" | Router card: code task → coder model with reason; scan → vision model with reason |
| C3 | **Agentic end-to-end**: scanned report → findings → Word approval note | "reading a scanned inspection report, pulling out key findings and drafting an approval note as a Word file" | `approval_note_*.docx` opens in Word, cites SOP clause + page |
| C4 | **Coding task run and verified in sandbox** | "A coding task run and verified in a sandbox" | Code written → sandbox `exit=0` → `pytest PASS` on screen; one repair iteration shown |
| C5 | **Multimodal**: image/scanned-document understanding | "A multimodal task involving image or scanned document understanding" | P&ID/handwriting/scan understood; per-page citations; `ILLEGIBLE` markers |
| C6 | **Provable zero egress** (logs or visible monitor) | "no external calls are made at any point. That's the actual proof of the sovereign claim, not just a statement of it" | Deliberate egress attempt → red per-process event + audit record; audit chain verify green, RED after manual edit |

## 2. Requirement catalogue — per criterion, with acceptance tests

### C1 — Local deployment (single workstation)

| ID | Requirement | Acceptance |
|---|---|---|
| R-C1-1 | One codebase, tiered profiles (T0 CPU → T1 6–8 GB → T2 24 GB → T3 pool) selected by config/registry, never code forks | `VRAM_BUDGET=8` and CPU-only both complete the 7-min script |
| R-C1-2 | 6 GB profile is the release gate; 8 GB stretch, 16/24 GB free upgrades | All tests/evals/rehearsals pass on the team's RTX 3050/4050 6 GB |
| R-C1-3 | Everything pre-staged on an external SSD (models, wheels, images, datasets); zero downloads at the venue | Restore rehearsed once on a clean machine |
| R-C1-4 | Offline bundle: `docker save` images + model tars + vendored wheels + pre-seeded KB + samples | Bundle builds and restores with `curl api.openai.com` failing |

### C2 — Model auto-selection

| ID | Requirement | Acceptance |
|---|---|---|
| R-C2-1 | Registry-driven selection (`models/registry.yaml`): capability tags, ranks, VRAM, quant, enabled — `Registry.load` → filter → sort `(rank, vram_gb)` → first in-budget = primary, rest = fallbacks | `tests/test_router.py` all pass (`python -m tests.test_router`); new model selectable without code change |
| R-C2-2 | Cascade L0 rules → L1 classifier → optional L2 judge, every decision with a human-readable reason | Router card shows task class + model + reason + lane on screen |
| R-C2-3 | Confidence is displayed AND calibrated via `eval/` harness (~30 labeled prompts) | `eval/report.md` with accuracy + calibration table; L2 threshold set from data |
| R-C2-4 | Model fallback chain works when a model is missing (`enabled:false` → reroute, downgrade shown) | Failure drill passes twice |

### C3 — Agentic end-to-end (scan → findings → note)

| ID | Requirement | Acceptance |
|---|---|---|
| R-C3-1 | Real scanned-PDF lane: PDF → per-page raster (PyMuPDF) → PaddleOCR-VL-1.6 per page → merged findings with page citations | 3-page public scanned PDF yields p1/p2/p3 citations on the demo tier |
| R-C3-2 | One-pass structured extraction per page (metadata + findings + per-finding confidence + `illegible[]`), markdown fallback mandatory | Hermetic renderer test + live VLM check |
| R-C3-3 | Approval note generator (`gen_approval_note`) + provenance sidecar (`<name>.provenance.json` + "5. PROVENANCE" section) | Generate → verify hash green → flip one byte → verify red |
| R-C3-4 | Guard-before-tool gate: deterministic `policy_check(role, tool, args)` between lookup and execution; blocks become observations, logged with role id+version | Hermetic tests (no Ollama): denied tool, `../../secrets` path, L1 sign-off flag |

### C4 — Coding verified in sandbox

| ID | Requirement | Acceptance |
|---|---|---|
| R-C4-1 | Sandbox execution with `--network none`, mem/cpu/pids caps (`exec_sandbox`) | `exit=0` line visible on screen |
| R-C4-2 | `verify`: generated code ships `test_*.py`; `run_tests` (pytest) must PASS before the loop returns "final"; one repair iteration on failure | Failing code fixed by the loop at least once in rehearsal |
| R-C4-3 | Hermetic agent-loop integration test (fake LLM): write→run→verify sequence + MAX_STEPS guard | `tests/test_agent_loop.py` passes without Ollama [**CLOSED 2026-09-26 — file created, 26 tests pass hermetically**] |

### C5 — Multimodal

| ID | Requirement | Acceptance |
|---|---|---|
| R-C5-1 | VLM lane (`qwen3-vl:4b-instruct`) for P&IDs, handwriting, photos, stamped scans | Findings table from a public scan |
| R-C5-2 | Honesty invariant: unreadable → `ILLEGIBLE`, never a guessed value; per-field confidence <0.6 flagged amber | Visible `ILLEGIBLE` markers in demo flow B |
| R-C5-3 | OCR lane simplified to PaddleOCR-VL-1.6 primary (+VLM fallback); CPU path validated or VLM-only fallback declared | Decision recorded before T0 depends on it |

### C6 — Provable sovereignty

| ID | Requirement | Acceptance |
|---|---|---|
| R-C6-1 | Decision logging conventions + registry version: routing decision + confidence + alternatives + model/role versions in the audit log | `tail logs/audit.jsonl` shows the shaped records |
| R-C6-2 | Hash-chained audit log (`prev_hash`/`hash`), `GET /api/audit/verify`, UI Verify button | Edit a line → verify turns RED live on stage |
| R-C6-3 | Real network witness: Falco per-process (preferred) or Zeek; red per-process event within 2 s on Linux+Docker; honest "DEV: enforcement off" badge elsewhere (`/ws/radar` is the planned pipe; today the witness is firewall LOG + the egress-probe audit record) | Egress attempt → red event + audit record |
| R-C6-4 | Refusal/grounding guardrail: off-KB answer → `grounding_warning` + amber "NOT GROUNDED IN YOUR DOCUMENTS" banner | Off-KB question produces the banner |
| R-C6-5 | Deliberate-failure demo beat: blocked-then-rerouted agent (role without sandbox permission) | The 40-second governed-autonomy sequence |

---

## 3. Cross-cutting requirements (apply to every criterion)

| ID | Requirement | Acceptance |
|---|---|---|
| R-X-1 | Knowledge grounding: hybrid retrieval (BM25 now, BM25+dense later), mandatory citations `source + page`, refusal policy | Off-KB refusal + on-KB `[source p#]` |
| R-X-2 | Document generation: docx/pptx/xlsx from org templates, live Excel formulas, step-shown calculations (sympy), reopen-and-diff artifact verification | Files open in Word/Excel; formulas live |
| R-X-3 | Onboarding flow: preflight → air-gap check → sealed config → Role Foundry (corpus, interview, compile, eval, approve) → My-tasks tasker → role workstation. The served UI implements the wizard shell (welcome → persona → machine/models → completing-setup with honest live probes); full backend wiring (sealed config, Role Compiler, tasker/tasks store, approval queues) is specified in `ONBOARDING_AND_WORKSTATIONS.md` and remains to build | Guided run completes without code |
| R-X-4 | Three reference roles seeded as data (drafter, inspection reviewer, vendor summariser) + user-built roles possible | Compile a working role in minutes |
| R-X-5 | Failure drills: model missing → reroute; loop → MAX_STEPS; Docker absent → declared dev mode | Drill card passes twice |
| R-X-6 | No fake-dashboard theatre: every number reproducible by a judge on the spot (eval slide = `eval/report.md`) | Judge re-runs the script |

---

## 4. OUR INNOVATION (locked — this is what competitors don't have)

These are team decisions, frozen. They are what the deck sells and what the jury scores beyond the six criteria.

1. **Roles as data, not code (Role/Skill Compiler).** The org authors its own workforce from its own SOPs: onboarding interview → compiled role bundle → auto-generated evals → human review → versioned, signed registration. Adding a role = dropping a folder. Rationale: nothing in the competitor analyses (odysseus/Dify/Open WebUI/agenticSeek) does this; it converts a feature into a product.
2. **Deterministic-policy-first governance.** Explicit denials and filesystem confinement enforced in code *before* any tool runs; model judgment only as escalation. Stronger for a PSU than a closed-source classifier because it is auditable line-by-line.
3. **Evidentiary sovereignty (three layers).** Internal-network topology + firewall LOG + per-process Falco event + hash-chained audit + Verify button + deliberate-failure test on demand. Competitors assert sovereignty; we hand over evidence and invite the jury to break it.
4. **Honesty engineering as a feature.** `ILLEGIBLE` markers, degraded-mode banners, "NOT ENFORCED on this host" instead of fake green, indicative-eval headers, "what we do NOT claim" disclosure. Guaranteed-success demos are cheap; ours sometimes shows failure on purpose, which is what makes the successes credible.
5. **Configuration as a first-class artefact.** Tier, knowledge sources, guardrails, roles, model ladder — all versioned human-readable files a plant can diff quarterly like a procedure.
6. **Keep control in code; let the model supply only the fuzzy judgments.** The one-line doctrine: routing confidence, tool gating, thresholds and side effects are code; semantic judgment is the model. Re-implemented System One patterns locally — Jev itself is never called (cloud API, would violate zero-egress).

## 5. Scope contract (locked)

**Ships and is demonstrated live on one workstation:** capacity-aware router with reasons ·
governed agent loop · file IO, sandboxed+verified code exec, cited KB search, OCR/vision,
docx/pptx/xlsx generation · scan → findings → Word note · coding verified in sandbox ·
multimodal · egress witness + hash-chained audit + Verify · onboarding → Role Compiler +
3 reference roles · offline bundle + CPU-only mode + failure drills.

**Roadmap (architecture + shipped config, never claimed as running):** GPU pooling/multi-node ·
NAS-streamed 744B–2.8T async lane · CubeSandbox + L7 egress · corpus-scale fine-tuning ·
RBAC/SSO/LDAP/retention · hundreds of roles. Blurring this line loses the "show me it
running" question — the most common jury ask.

## 6. Open questions for the team (answer before code, not after)

1. **Product name:** ratify KARKHANA / Karya / Pehredaar / Sankalan before the deck (PRODUCT.md §6).
2. **siHone citation:** `sihone.pages.dev` is a third-party aggregator "not officially affiliated with MoE/AICTE" — re-verify the PS wording against `sih.gov.in` or the original PS document before the deck.
3. **Exact 6-member team + SIH female-member rule** → assign the 4 build workstreams (PDF/VLM+eval · sandbox+loop · witness/audit/UI · deck/datasets/rehearsal).
4. **PaddleOCR-VL CPU path:** validate this week or rehearse Qwen3-VL-4B as sole OCR — no improvisation.
5. **Sarvam lane runtime:** Ollama has no Sarvam entry → llama.cpp sidecar, second runtime; confirm the team accepts that scope before the deck claims it.

## Amendments

| Date | Change | Author |
|---|---|---|
| 2026-09-20 | v1.0 locked | team |
| 2026-09-20 | **Amendment 1 — final verification pass.** R-C2-1 acceptance re-worded to "all tests pass" (the exact test count was never verified); R-C4-3 carries a `FILE MISSING` marker (`tests/test_agent_loop.py` does not exist — must be created before that requirement can be called done); R-C6-3 now states that today's witness is firewall LOG + the egress-probe audit record, with `/ws/radar` as the planned pipe; R-X-3 now states the wizard is a shell with live probes and that sealed config / Role Compiler / tasker / approval queues remain backend work. PS text re-confirmed verbatim against the official listing (dataset clause: "no proprietary data required"). | team |
| 2026-09-26 | **Amendment 3 - the three declared innovations are now code, not prose.** NEW-T1 tiled read + double-read verifier shipped in orchestrator/tools/ocr_vision.py: a page is read in overlapping horizontal bands (Pillow when present, section-scoped fallback that SAYS it did not tile), then read again independently at a different temperature. NEW-T2 cross-model agreement shipped in the same module: agreement is computed on normalised extracted VALUES (4.5 mm/s == 4,50mm/s), and a single contested value fails the check on its own regardless of ratio, because one wrong measurement in a signed approval note is a worse defect than one blank cell. NEW-T3 pre-flight plan validator shipped in orchestrator/planner.py and is wired into the router, the plan gate, and approval: a plan is checked against the role budget, tool grants, write conflicts, dependency cycles, critical path and wall clock BEFORE the operator approves, and RE-CHECKED after an operator edit, with a 422 PLAN_PREFLIGHT_BLOCKED refusal and a plan_preflight_blocked audit record if it still cannot run. R-C4-3 CLOSED: tests/test_agent_loop.py created, 26 hermetic tests. Two real defects were found and fixed while testing: the approve path read body.allow_step_editing (a non-existent field) so ANY step edit crashed with AttributeError, and the OKF citation path was a bare filename rather than a path a reviewer can open. Unverified and NOT claimed: real VLM read quality (no Ollama on this host; the reads are stubbed in tests), PaddleOCR remains pending, Needle remains not-integrated, Role Compiler backend remains unbuilt. | team |
