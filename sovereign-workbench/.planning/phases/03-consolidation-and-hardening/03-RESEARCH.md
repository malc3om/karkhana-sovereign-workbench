# Phase 03 Research: Consolidation & Hardening (`03-consolidation-and-hardening`)

**Researched:** 2026-12-23  
**Workspace:** `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\sovereign-workbench` (sibling docs in `..`, required by `tests/test_repo_integrity.py`)  
**Objective:** Turn the consolidated KARKHANA PS 26117 codebase into a green, fail-closed, consistent, demo-ready, and venue-ready baseline **without** rewriting the architecture.

---

## User Constraints

1. **Preserve the architecture & invariants — surgical hardening only.** Do not rewrite FastAPI/Bun/YAML architecture, split monoliths (defer P2-15 refactor beyond Phase 03), or change server-authoritative policy/opaque-handle invariants `[VERIFIED: .planning/codebase/ARCHITECTURE.md:290-302]`.
2. **Core invariants that must survive every Phase 03 edit** `[VERIFIED: ../MEMORY.md:69-88]`:
   - Old transcripts are never replayed into new model prompts.
   - Step budgets cannot be widened by the browser; downward/clamped budgets are enforced server-side and audited.
   - Refusal, pre-flight, plan approval, grounding, final, and error events can never be toggled off in the timeline.
   - Every UI toggle must actually filter something (`tests/frontend/domain.test.ts` guards this).
   - Run snapshots are bounded and disclose truncation; `logs/audit.jsonl` + `.head.json` is authoritative.
3. **11 sibling root docs stay one level above `sovereign-workbench/`.** Do not move them inside `sovereign-workbench/`; `tests/test_repo_integrity.py` resolves citations across both `ROOT` and `ROOT.parent` `[VERIFIED: ../SOURCE_MANIFEST.md:13-25; tests/test_repo_integrity.py:51-59]`.
4. **Never hand-edit `ui/`.** `ui/` is generated output owned exclusively by `scripts/build.ts` (`bun run build`); after any edit under `frontend/src/`, re-run `bun run build` so `test_generated_ui_is_current_with_the_frontend_sources` stays green `[VERIFIED: ../MEMORY.md:61-65; tests/test_repo_integrity.py:210-221]`.
5. **No git repo inside `sovereign-workbench/` yet.** Do not assume `.git/` exists during Phase 03 scripts or plans; `Test-Path .git` returned `False` `[VERIFIED: cmd Get-ChildItem/.git check 2026-12-23]`. (Initialising a local git repo is optional/separate if requested by the operator; note `.planning/STATE.md:5-6` falsely claims clean git at `0167c34`.)
6. **Do not claim unverified air-gap, Docker sandbox, or OCR proofs.** Any control not executed on the target Linux/air-gapped host must report `unverified` or `disabled`, never `enforced`/`pass`/`verified: true` `[VERIFIED: orchestrator/main.py:1040-1071; orchestrator/system.py:382-393; orchestrator/tools/gen_docs.py:90,126,157]`.
7. **Observed session runtime constraints (2026-12-23):**
   - `bun run check` (`tsc --noEmit`) fails with `command not found: tsc` until `bun install` runs because `node_modules/` was excluded during consolidation `[VERIFIED: Test-Path node_modules -> False; session baseline; ../SOURCE_MANIFEST.md:74]`.
   - `python -m pytest` currently executes from unrelated `C:\Users\sansk\AppData\Local\hermes\hermes-agent\venv\Scripts\python.exe` (Python `3.11.9`) which already has `laya==0.3.21` and `pymupdf==1.28.2` installed `[VERIFIED: cmd python importlib.metadata 2026-12-23]`.
   - Default-env `pytest` baseline reported by caller: `158 passed, 3 failed (379.68s)` (triggered `convaiinnovations/laya` fetch + invalid temperature warning `choice:11+=0.10058 -> 0.5`); `LAYA_ENABLED=0 USE_LLM_JUDGE=0 SWB_PROFILE=cpu`: `159 passed, 2 failed (45.63s)` `[VERIFIED: caller baseline; .planning/codebase/TESTING.md:128-140]`.
   - `bun test` baseline: `23 pass, 0 fail (64 expect calls)` `[VERIFIED: caller baseline; .planning/codebase/TESTING.md:130]`.

---

## Standard Stack

| Component | Declared / Installed Version | Where Declared | Notes for Phase 03 |
|---|---|---|---|
| Python runtime | Python `3.11.9` (`python:3.11-slim` in Docker) | `docker/Dockerfile.orchestrator:3`, `sandbox/Dockerfile:3` | Pin a project-local `.venv` on Windows/Linux hosts instead of relying on the global `hermes-agent` venv `[VERIFIED: cmd python sys.version]`. |
| Backend API | `fastapi>=0.110` (`0.133.1`), `uvicorn[standard]>=0.29` (`0.41.0`), `httpx>=0.27` (`0.28.1`), `pydantic` (`2.13.4`), `starlette` (`1.3.1`) | `orchestrator/requirements.txt:1-3` | `starlette.concurrency.run_in_threadpool` is already imported in `orchestrator/main.py:25` `[VERIFIED: orchestrator/main.py:25]`. |
| Auth & config | `argon2-cffi>=23.1` (`25.1.0`), `pyyaml>=6.0` (`6.0.3`), `python-multipart>=0.0.9` | `orchestrator/requirements.txt:4,8-9` | `yaml` is installed; only missing the `import yaml` statement in `orchestrator/main.py` `[VERIFIED: cmd importlib.metadata; orchestrator/main.py:14-43]`. |
| Docs & OCR | `python-docx>=1.1` (`1.2.0`), `openpyxl>=3.1` (`3.1.5`), `python-pptx>=0.6` (`1.0.2`), `Pillow>=10.0` (`13.0.0`) | `orchestrator/requirements.txt:5-7,33` | Host venv also has `pymupdf==1.28.2` (`fitz`) **undeclared**, which exposes the `_rasteriser()` bug in `ocr_vision.py:145` `[VERIFIED: cmd importlib.metadata; orchestrator/tools/ocr_vision.py:123-146]`. |
| Optional L1 router | `laya>=0.1` (`0.3.21` installed) | `orchestrator/requirements-routing.txt:11`, `scripts/build_offline_bundle.sh:16` | Package pulls `torch`. GitHub repo is `NandhaKishorM/laya` (confirmed in `laya/shortlist.py:13`); Hugging Face model repo is `convaiinnovations/laya` (pinned commit `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851` in `laya/revisions.py:28`) `[VERIFIED: laya package inspection]`. |
| Test runner (Python) | `pytest>=8.0` (`9.1.1`) | `orchestrator/requirements-dev.txt:1` | Always run `python -m pytest tests -q`, never `unittest discover` `[VERIFIED: orchestrator/requirements-dev.txt:2-8]`. |
| Frontend & build | `bun@1.4.2`, `typescript@^7.0.2`, `@types/bun@^1.4.2`, `gsap@^3.15.0`, `playwright@^1.63.0` | `package.json:6-21` | `bun install` is required before `bun run check` (`tsc --noEmit`). `bun` `1.4.2` is installed `[VERIFIED: cmd bun --version]`. |
| Air-gapped container runtime | `docker` + `docker compose`, `nginx:alpine`, `ollama/ollama:latest`, `qdrant/qdrant:latest`, `swb-sandbox:latest` | `docker/docker-compose.yml:21,39,70,77`, `sandbox/Dockerfile` | Pin image tags/digests before offline tarball export; `qdrant` runs idle with zero Python callers `[VERIFIED: docker/docker-compose.yml:20-85; .planning/codebase/INTEGRATIONS.md:14]`. |

---

## Architecture Patterns

### 1. Prescriptive Wave Sequencing (Zero File-Conflict Slicing)

Phase 03 touches backend core, tools, tests, frontend, scripts, config, and docs. Group plans into **4 sequential waves** so parallel tasks never collide on `orchestrator/main.py` or `frontend/src/main.ts`, and `bun run build` runs once after all frontend edits:

| Wave | Scope | Files Owned | Verification Gate |
|---|---|---|---|
| **Wave 1 — P0 Runtime Correctness & Hygiene** | P0-1..P0-5, P0-7, P0-8, `_run_stream` `policy=policy`, `api_chat_plan` edited `steps`, `scripts/routing_eval.py` `decision.task_class`, `views.ts` `sovereignty_witness` + `icon("x")`, `ocr_vision.py` `_rasteriser` tiling fix | `orchestrator/main.py`, `orchestrator/hardware.py`, `orchestrator/tokenize.py`, `orchestrator/tools/ocr_vision.py`, `scripts/routing_eval.py`, `frontend/src/main.ts`, `frontend/src/views.ts` | Targeted unit tests for `/api/setup/seal`, `/api/tasks` GET/POST, `ocr_vision._tiled_read`, `_windows_cim`, `tokenize._embedding_model`, `routing_eval.py`; `bun run build` |
| **Wave 2 — P1 Security, Governance & Integrity Hardening** | `SANDBOX_MODE="disabled"` default + `system.py` demo-warning accuracy, `exec_sandbox.py` allowlisted env + post-resolve confinement, `policy.py` NTFS junction check, `foundry.py` wildcard `_glob_root` + `approve_bundle` re-check, `gen_docs.py` honest SHA-256 provenance, `laya_engine.py` strict fail-closed `LAYA_REQUIRED`, `kb_search.py` policy scoping (or explicit disclosure), `models/registry.yaml` remove demo `llama3:8b`, `monitor/setup-firewall.sh` `-i` + dynamic bridge, `gpu-host/start-pod.sh` full egress block, scrub hardcoded IP/key/`demo_password` & remove `workspace/artifacts/browser-smoke-state/auth.sqlite3*` | `orchestrator/config.py`, `orchestrator/system.py`, `orchestrator/policy.py`, `orchestrator/foundry.py`, `orchestrator/router/laya_engine.py`, `orchestrator/tools/exec_sandbox.py`, `orchestrator/tools/gen_docs.py`, `orchestrator/tools/ocr_vision.py`, `orchestrator/tools/kb_search.py`, `models/registry.yaml`, `monitor/setup-firewall.sh`, `gpu-host/start-pod.sh`, `scripts/start-local.ps1`, `provision_user.py`, `update_user.py`, `demo_driver.js`, `final_comprehensive_jury_verification.js` | New negative security tests (demo sandbox default off, env scrub, junction check, `reads: ["**"]` rejected, `LAYA_REQUIRED=1` raises, no `"verified": true` in sidecar) |
| **Wave 3 — Product Gaps, Build/Dev Alignment & Test Suite Repair** | `output_folder` decision (recommend **wire end-to-end** — see below), `scripts/build.ts` + `scripts/dev.ts` alignment, `kb/okf/index.md` 6 concepts, `requirements-routing.txt` + `build_offline_bundle.sh` pin/HF revision alignment, `COOKIE_SECURE` / `LAYA_ENABLED` policy clarity, `test_repo_integrity.py` `.planning` in `SKIP_DIRS` + broader import/license checks, `test_router.py` `VRAM_BUDGET_GB` + Laya isolation fixture (`tests/conftest.py`), `test_api_security.py` duplicate test rename, `test_conversations_and_tokens.py` move `unittest.main()` to EOF & rescue `test_candidate_models_are_deduplicated` | `orchestrator/main.py` (only if wiring `output_folder`), `orchestrator/tools/gen_docs.py`, `orchestrator/artifacts.py`, `frontend/src/api.ts`, `frontend/src/main.ts`, `scripts/build.ts`, `scripts/dev.ts`, `scripts/build_offline_bundle.sh`, `orchestrator/requirements-routing.txt`, `kb/okf/index.md`, `tests/conftest.py`, `tests/test_router.py`, `tests/test_api_security.py`, `tests/test_conversations_and_tokens.py`, `tests/test_repo_integrity.py`, `tests/test_agent_loop.py` | `bun install && bun run check && bun test && bun run build`; `python -m pytest tests -q` **0 failed** (both with `LAYA_ENABLED=0` AND default env via `conftest.py` isolation!); `python scripts/routing_eval.py` generates real `eval/report.md` |
| **Wave 4 — Documentation Reconciliation & Venue Runbook** | Reconcile `MASTER_README.md`, `.planning/STATE.md`, `../MEMORY.md`, `.planning/codebase/CONCERNS.md`, `demo/DRIVER_PROMPT.md`, and add concise Linux venue proof checklist (Docker sandbox + `iptables` `-i` + `tcpdump` + Laya offline `HF_HOME` + `LAYA_REVISION=reviewed`) | `../MASTER_README.md`, `.planning/STATE.md`, `../MEMORY.md`, `.planning/codebase/CONCERNS.md`, `demo/DRIVER_PROMPT.md`, `docs/venue-airgap-proof.md` (or update `monitor/README.md`) | `pytest tests/test_repo_integrity.py -q` green with zero dangling doc refs |

### 2. Core Design Patterns to Preserve While Hardening

- **Single effective policy per run:** `api_chat()` and `api_chat_plan()` resolve `step_budget, step_budget_source = resolve_step_budget(policy, requested)` once, construct `effective_policy = replace(policy, max_steps=step_budget)`, and pass that identical policy to `planner.validate()` and `agent_run()` `[VERIFIED: orchestrator/main.py:820-835,926-935]`. Preserve this when fixing `_run_stream()` (`policy=policy`) and passing edited `steps` (`replace(decision, plan=steps)`).
- **Fail-closed defaults + explicit opt-in:** Mirror `COOKIE_SECURE` and `SWB_TRUST_PROXY` — dangerous dev affordances (`SANDBOX_MODE=demo`, `SWB_INFERENCE_SSH` TOFU) must require explicit opt-in, never be defaults `[VERIFIED: orchestrator/config.py:56,77; orchestrator/security.py:293]`.
- **Honest telemetry over optimistic fallbacks:** Whenever a check cannot verify enforcement (e.g., `SANDBOX_MODE=demo`, `egress_drill` exception, `gen_docs` unverified draft, `ocr_vision` fallback), report the exact state (`fail`, `blocked_unverified`, `unverified_draft`, `section-scoped fallback`) `[VERIFIED: orchestrator/main.py:1058-1071; orchestrator/tools/ocr_vision.py:145-177]`.
- **Shared `tests/conftest.py` for Laya / Judge hermeticity:** Rather than editing 14 test functions individually, put an `autouse` pytest fixture in `tests/conftest.py` that saves/restores `config.LAYA_ENABLED`, `config.LAYA_REQUIRED`, `config.USE_LLM_JUDGE`, `config.VRAM_BUDGET_GB`, and resets `laya_engine` state (defaulting `LAYA_ENABLED=False` and `USE_LLM_JUDGE=False` inside tests unless explicitly overridden by a test using `patch`/helper). That fixes the 379.68 s stall in default env **without** weakening Laya unit tests `[VERIFIED: tests/test_router.py:140-209; .planning/codebase/TESTING.md:13-14,104]`.
- **`output_folder` strategy — wire cleanly OR hide truthfully:** Two valid options:
  - **Recommended (Wire cleanly, small surface):** Add `output_folder: str = ""` (validated with `_safe_folder`) to `ChatRequest` (`main.py:78`), `PendingRun` (`runs.py`), `agent_run(..., output_folder="")` (`loop.py:67`), pass into `gen_docs` (`_output_path(..., subfolder="")`) and `fs_ops.write_file` (when targeting `outputs/`), scan `config.OUTPUTS.rglob("*")` safely in `artifacts.py`, and pass `output_folder: state.outputFolder` from `frontend/src/main.ts:1562`. Note: `api_chat_plan()` uses `parked.output_folder`.
  - **Fallback (if Phase 03 budget-constrained):** Remove/hide `#folder-select` and `new-folder` button and replace toast `"Deliverables will be written to workspace/outputs/${name}/"` until Phase 04. Never ship the current fake toast `[VERIFIED: frontend/src/main.ts:1868; .planning/codebase/CONCERNS.md:30]`.
- **Build/dev consistency:** `scripts/build.ts` currently writes `ui/index.html` and `frontend/dist/css/app.css` while `scripts/dev.ts` serves `frontend/dist/index.html` (which does not exist!) and expects `/css/style.css` + `/assets/*` `[VERIFIED: scripts/build.ts:32-49; scripts/dev.ts:6,29; Test-Path frontend/dist/index.html -> False]`. Fix `scripts/build.ts` to also emit `frontend/dist/index.html` (using `/css/app.css?v=...` and `/js/app.js?v=...`, OR copy `app.css` to `frontend/dist/css/style.css` as well) and copy `ui/assets/` to `frontend/dist/assets/` so `bun run dev` actually works.

---

## Don't Hand-Roll

| Need | Use Existing / Standard Utility | Do NOT Hand-Roll |
|---|---|---|
| Excel column letters (`gen_docs.py:112`) | `openpyxl.utils.get_column_letter(len(headers))` | `chr(ord("A") + len(headers) - 1)` (breaks at column 27 or empty `headers`) `[VERIFIED: orchestrator/tools/gen_docs.py:112]` |
| Atomic file writes & cross-platform locking | Reuse `tempfile.NamedTemporaryFile(dir=..., delete=False)` + `os.replace()` (pattern in `audit.py` / `foundry.py`) and `audit._FileLock` / `threading.Lock` | Raw `Path.write_text()` or shared `.tmp` filenames for `onboarding.sealed`, `tasks.yaml`, or `conversations/*.json` `[VERIFIED: orchestrator/main.py:451,1093; orchestrator/audit.py:67-98]` |
| Request validation on `/api/tasks` & `/api/output-folders` | Pydantic `BaseModel` (`TaskCreate`, `FolderCreate`) with `Field(max_length=...)` | Raw `body: dict` parameters `[VERIFIED: orchestrator/main.py:699,1085]` |
| Glob escaping for bare filenames (`ocr_vision.py:81`) | `glob.escape(rel.name)` + `.resolve().relative_to(config.UPLOADS.resolve())` | Unescaped `config.UPLOADS.glob(f"*_{rel.name}")` `[VERIFIED: orchestrator/tools/ocr_vision.py:81]` |
| Concurrent OCR tile scratch dirs (`ocr_vision.py:168`) | `tempfile.TemporaryDirectory(dir=scratch)` | Shared `scratch / f"{p.stem}-band{index + 1}.png"` `[VERIFIED: orchestrator/tools/ocr_vision.py:168]` |
| Laya checkpoint pinning & SHA-256 verification | Built-in `laya==0.3.21` env vars `LAYA_REVISION=reviewed` and `LAYA_SHA256_DIGESTS` (`laya/revisions.py:9-15`) | Custom Hugging Face digest verification wrapper `[VERIFIED: laya/revisions.py:1-118]` |
| Docker bridge name discovery (`monitor/setup-firewall.sh:8`) | `docker network inspect sovereign-workbench_airlock -f '{{.Id}}'` -> `br-${NET_ID:0:12}` (or read `com.docker.network.bridge.name`) | Hardcoded `br-sovereign_workbench-airlock` `[VERIFIED: monitor/setup-firewall.sh:8; docker/docker-compose.yml:11,14]` |
| Windows NTFS junction detection (`policy.py:148`) | Python 3.12+ `cursor.is_junction()` OR Python 3.11-compatible `os.lstat(cursor).st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT` (guarded with `sys.platform == "win32"`) | `cursor.is_symlink()` alone (misses NTFS directory junctions on Windows) `[VERIFIED: orchestrator/policy.py:148]` |
| Non-blocking HTTP inside `async def api_upload` | `await run_in_threadpool(tokenize.count_tokens, ...)` (already imported at `main.py:25`) with a short `timeout=5.0` | Calling synchronous `httpx.post(..., timeout=240)` directly in `async def` `[VERIFIED: orchestrator/main.py:25,457,487; orchestrator/tokenize.py:98-102]` |
| FastAPI admin guard consolidation | Import or unify `require_admin` / `require_csrf_admin` (prefer keeping `ApiError(403, "ADMIN_REQUIRED", ...)` structured JSON contract in `main.py` or raising a shared helper from `security.py`) | Two diverging `require_admin` definitions (`security.py:331` vs `main.py:1136`) `[VERIFIED: orchestrator/security.py:331; orchestrator/main.py:1136]` |
| Vision MIME detection (`llm.py:30`) | `mimetypes.guess_type(str(image_path))[0]` with extension map fallback | Hardcoding `data:image/png;base64,` for `.jpg`/`.tiff`/`.webp` `[VERIFIED: .planning/codebase/INTEGRATIONS.md:31]` |

---

## Common Pitfalls

1. **Fixing `frontend/src/*` without rebuilding `ui/`:** `test_generated_ui_is_current_with_the_frontend_sources` compares mtime of `ui/index.html` against every file under `frontend/src/` and fails if `bun run build` was skipped. Also note `bun run check` fails until `bun install` installs `typescript@^7.0.2` `[VERIFIED: tests/test_repo_integrity.py:210-221; package.json:19]`.
2. **Default `pytest` hanging/taking ~380 s because `laya` IS installed in the host venv:** Running `python -m pytest tests` without `conftest.py` isolation triggers `LayaRouter()` on unmocked `route()` calls in `tests/test_agent_loop.py`, loading `convaiinnovations/laya` (~421 M ModernBERT-large) and emitting the upstream temperature clamping warning `[VERIFIED: caller baseline 379.68s; laya/agent.py:483-488]`.
3. **Misdiagnosing Laya's `choice:11+=0.10058 -> 0.5` warning as a KARKHANA bug:** The warning comes verbatim from `laya/agent.py:484-488` and `laya/common.py:504-509` (`TEMP_MIN = 0.5`, `TEMP_MAX = 5.0`) because the upstream `convaiinnovations/laya` checkpoint ships `choice:11+ = 0.10058`. KARKHANA's `_QUESTIONS["task"]` has **8** classes (`k=8`), which hits bucket `choice:6-10` — not `choice:11+` (`laya/common.py:500`). Do **not** silence `RuntimeWarning` globally or patch `site-packages/laya`; document it as an upstream checkpoint calibration note and verify `choice:6-10` is inside `[0.5, 5.0]` during offline staging `[VERIFIED: laya/common.py:499-520; orchestrator/router/laya_engine.py:32-47]`.
4. **Assuming `PyMuPDF` (`fitz`) enables tiling:** In `orchestrator/tools/ocr_vision.py:124-146`, `_rasteriser()` probes `"fitz"` **before** `"PIL.Image"`, yet `_tiled_read()` checks `if _rasteriser() != "PIL.Image":`. On hosts with `pymupdf` installed (like this machine, `1.28.2`), Pillow tiling is silently disabled, causing `test_verifier_tiles_a_page_and_reports_that_it_did` to fail! `[VERIFIED: orchestrator/tools/ocr_vision.py:123-146; cmd importlib.metadata]`.
5. **Passing `decision` with unchanged `.plan` in `api_chat_plan()`:** `api_chat_plan()` validates operator-edited `steps` and emits them in `plan_approved`, then re-calls `route(...)` and passes `decision` (whose `.plan` is reset to `TASK_PLANS[task_class]`) into `agent_run()`. Fix by `decision = replace(decision, plan=steps)` before calling `agent_run()` `[VERIFIED: orchestrator/main.py:953-978; orchestrator/agent/loop.py:84]`.
6. **Passing `model_decision` with `RoutingDecision.role_id` in `scripts/routing_eval.py`:** `RoutingDecision` has `task_class`, NOT `role_id` (`orchestrator/router/router.py:16-36`). Also note `EVAL_PROMPTS` currently expects role IDs (`maintenance-approval-drafter`, etc.), whereas `route()` classifies into the 8 **task classes** (`draft_deliverable`, `code`, `vision_doc`, `conversation`, ...). Fix BOTH the attribute (`decision.task_class`) AND the expected labels (or add a documented `TASK_TO_ROLE` map) `[VERIFIED: scripts/routing_eval.py:7-55; orchestrator/router/router.py:16-36]`.
7. **Misreading `.planning/` failure in `test_repo_integrity.py`:** `TESTING.md` attributed the failure to `./ARCHITECTURE.md`, but running `pytest tests/test_repo_integrity.py` shows the **actual** failures are `.planning\codebase\CONCERNS.md` referencing `planning/STATE.md` and `planning/codebase/CONCERNS.md` (regex drops leading `.` from `.planning/` because `.planning` is missing from `SKIP_DIRS`) `[VERIFIED: cmd pytest tests/test_repo_integrity.py]`.
8. **Mixing up `workspace/state/` vs `workspace/artifacts/browser-smoke-state/`:** Current disk check shows `workspace/state/` is **empty**, whereas `workspace/artifacts/browser-smoke-state/` still contains `auth.sqlite3` (28,672 B, with user `('aarav.sharma', 'admin')`), `auth.sqlite3.key` (32 B), and `audit.jsonl` (2,960 B). Remove/exclude `browser-smoke-state/auth.sqlite3*` from distributed bundles `[VERIFIED: cmd python pathlib/sqlite3 check 2026-12-23]`.
9. **Assuming `NandhaKishorM/laya` vs `convaiinnovations/laya` is a conflict:** It is NOT — `NandhaKishorM/laya` is the upstream GitHub repo (`laya/shortlist.py:13`) and `convaiinnovations/laya` is the official Hugging Face model ID (`laya/router.py:48`, pinned revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851` in `laya/revisions.py:28`). What **is** drifting is `requirements-routing.txt` (`laya>=0.1`) vs `build_offline_bundle.sh` (`laya==0.3.21`, missing `revision=...`, missing `requirements-routing.txt` in install script, missing `HF_HUB_OFFLINE=1`, wrong `../orchestrator/requirements.txt` relative path if run from inside `offline_bundle/`). Note `C:\Users\sansk\.cache\huggingface\hub\models--convaiinnovations--laya\snapshots\` also holds an older snapshot `ed6524f5...` alongside `55cf4c4e...` `[VERIFIED: laya inspection; cmd HF cache check]`.
10. **Changing `SANDBOX_MODE` default without checking tests & `start-local.ps1`:** Switching `config.py:56` default to `"disabled"` will immediately disable demo host execution unless `scripts/start-local.ps1` or demo operator explicitly sets `$env:SANDBOX_MODE = "demo"` (with a visible warning in `system.py:385-393`). Check `tests/test_api_security.py` and `tests/test_workbench_api.py` to make sure sandbox unit tests explicitly set the mode they test `[VERIFIED: orchestrator/config.py:56; scripts/start-local.ps1:1-14]`.
11. **Changing `COOKIE_SECURE` default blindly:** `config.py:77` defaults `COOKIE_SECURE=0` (required for plain HTTP `http://127.0.0.1:8000` in dev/SSH-tunnelled laptop mode), while `docker/docker-compose.yml:62` sets `COOKIE_SECURE=1` behind HTTP-only `nginx:alpine` `listen 80;` (`docker/nginx.conf:2`). Modern browsers treat `127.0.0.1`/`localhost` as a potentially trustworthy origin, **but** LAN HTTP access fails login silently if `COOKIE_SECURE=1` without TLS. Recommendation: keep `config.py` default `"0"` for explicit local dev, keep `COOKIE_SECURE=${COOKIE_SECURE:-1}` in `docker-compose.yml` **with** explicit doc/env guidance for loopback HTTP vs TLS proxy termination, and align comments in `Dockerfile.orchestrator:30` and `docker-compose.yml:53-62` `[VERIFIED: orchestrator/config.py:77; docker/docker-compose.yml:53-62; docker/nginx.conf:2]`.
12. **Leaving `demo_driver.js` or `final_comprehensive_jury_verification.js` able to mutate repo files or strip `disabled`:** `demo_driver.js` appends `llama3:8b` to `models/registry.yaml` in-place; both scripts force-enable disabled `button[data-action="plan-approve"]`. Never run them unmodified during Phase 03 verification `[VERIFIED: .planning/codebase/CONCERNS.md:50,55; .planning/codebase/TESTING.md:45-46]`.

---

## Code Examples

Exact surgical patches for the highest-risk fixes (verify surrounding lines before editing):

### 1. `orchestrator/main.py` — P0-1, P0-2, P0-3 (imports + `GET /api/tasks` + atomic seal)
```python
# Top of orchestrator/main.py (add alongside existing stdlib imports)
from datetime import datetime, timezone
import yaml
import os
import tempfile

# api_setup_seal (replaces lines 444-453)
@app.post("/api/setup/seal")
def api_setup_seal(principal: Principal = Depends(require_csrf)):
    """Seals onboarding completion atomically."""
    seal_path = config.DATA_DIR / "onboarding.sealed"
    seal_path.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps({
        "sealed": True,
        "by": principal.username,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })
    with tempfile.NamedTemporaryFile(
        mode="w", encoding="utf-8", dir=seal_path.parent, suffix=".tmp", delete=False
    ) as tmp:
        tmp.write(payload)
        tmp_path = Path(tmp.name)
    os.replace(tmp_path, seal_path)
    audit.log("system.onboarded", actor=principal.username)
    return {"sealed": True}

# api_tasks_get (replaces line 1077; use current_principal on read-only GET)
@app.get("/api/tasks")
def api_tasks_get(principal: Principal = Depends(current_principal)):
    tasks_file = config.DATA_DIR / "tasks.yaml"
    if not tasks_file.exists():
        return {"tasks": []}
    return {"tasks": yaml.safe_load(tasks_file.read_text(encoding="utf-8")) or []}
```
*(For `api_tasks_post`, add a Pydantic `TaskCreate`, lock with `threading.Lock` + `audit._FileLock`, handle `yaml.safe_load(...) or []`, generate `f"task_{uuid.uuid4().hex[:12]}"`, write with `encoding="utf-8"` atomically via `os.replace()`.)*

### 2. `orchestrator/main.py` — `_run_stream()` `policy=policy` + `api_chat_plan()` edited `steps`
```python
# In _run_stream() (~line 750)
decision = route(text, attachments,
                 persona_preferences=list(policy.model_preferences),
                 requested_model=model,
                 forbidden_capabilities=list(policy.model_forbidden),
                 policy=policy)

# In api_chat_plan() (~line 972, after route())
if edited:
    decision = replace(decision, plan=list(steps))
```

### 3. `orchestrator/tokenize.py` + `orchestrator/main.py` — P0-8 (typo + non-blocking upload)
```python
# orchestrator/tokenize.py:60-63
def _embedding_model(registry_model: str | None = None) -> str:
    if registry_model:
        return registry_model
    return "qwen3-embedding:0.6b"  # hyphen, matching models/registry.yaml:160

# orchestrator/tokenize.py:101 (short timeout for token probing)
response = httpx.post(
    f"{config.OLLAMA_BASE}/api/embed",
    json={"model": model, "input": body, "truncate": True},
    timeout=float(os.getenv("TOKENIZE_TIMEOUT_S", "5.0")),
)

# orchestrator/main.py:487 (inside async def api_upload)
tokens = await run_in_threadpool(
    tokenize.count_tokens, dest, suffix, tokenize._candidate_models(None)
)
```

### 4. `orchestrator/hardware.py:259` — P0-7 (`logical_cores` KeyError)
```python
empty = {"name": UNAVAILABLE, "physical_cores": UNAVAILABLE,
         "logical_cores": UNAVAILABLE, "free_memory_kb": UNAVAILABLE}
```

### 5. `orchestrator/tools/ocr_vision.py:123-146` — P2-2 (`fitz` disabling Pillow tiling)
```python
def _rasteriser() -> str:
    # _tiled_read uses Pillow; prefer PIL.Image whenever available until fitz
    # band-tiling is implemented.
    for module in ("PIL.Image", "fitz"):
        try:
            __import__(module)
            return module
        except Exception:  # noqa: BLE001
            continue
    return "none"
```

### 6. `frontend/src/main.ts` & `frontend/src/views.ts` — P0-4, P0-5, `sovereignty_witness`, `icon("x")`
```ts
// frontend/src/main.ts:1264-1275 (stop swallowing sealSetup errors)
try {
  await api.sealSetup();
} catch (error) {
  const { message, next } = errorText(error);
  toast(next ? `${message} — ${next}` : message, "bad");
  announce(`Could not seal setup: ${message}`, true);
  return; // keep wizard open until server confirms seal
}
state.wizard = false;
sessionStorage.setItem(ONBOARDING_KEY, "1");
render();

// frontend/src/main.ts:1887 (only close foundry when clicking backdrop or close button)
case "close-foundry":
  if (node.classList.contains("foundry-overlay") && event.target !== node) return;
  closeFoundry();
  return;

// frontend/src/views.ts:732 -> fix typo
if (panel === "sovereignty_witness") {

// frontend/src/views.ts:1370 -> use existing ICON_PATHS key "x"
<button class="icon-button" data-action="close-foundry" aria-label="Close">${icon("x")}</button>
```

### 7. `orchestrator/config.py:56` + `orchestrator/tools/exec_sandbox.py` — P1-1, P1-2, P1-3
```python
# orchestrator/config.py:56
SANDBOX_MODE = os.getenv("SANDBOX_MODE", "disabled")  # disabled | docker | demo

# orchestrator/tools/exec_sandbox.py (safe demo path + minimal env)
def _demo_script_path(rel: str) -> Path:
    root = config.OUTPUTS.resolve()
    script = (config.WORKSPACE / rel).resolve()
    script.relative_to(root)  # raises ValueError on escape
    return script

def _minimal_env() -> dict[str, str]:
    # Never spread os.environ (avoids leaking SWB_SSH_KEY, tokens, SSH_AUTH_SOCK)
    import os
    env = {
        "PYTHONDONTWRITEBYTECODE": "1",
        "PYTHONNOUSERSITE": "1",
        "TMPDIR": str(config.OUTPUTS),
        "TEMP": str(config.OUTPUTS),
        "TMP": str(config.OUTPUTS),
    }
    if "SYSTEMROOT" in os.environ:
        env["SYSTEMROOT"] = os.environ["SYSTEMROOT"]  # needed by Python stdlib on Windows
    return env
```

### 8. `orchestrator/policy.py:148` — Windows NTFS junction check
```python
import os, stat, sys

def _is_link_or_junction(path: Path) -> bool:
    if path.is_symlink():
        return True
    if hasattr(path, "is_junction") and path.is_junction():
        return True
    if sys.platform == "win32":
        try:
            attrs = os.lstat(path).st_file_attributes
            return bool(attrs & stat.FILE_ATTRIBUTE_REPARSE_POINT)
        except OSError:
            return False
    return False
```

### 9. `orchestrator/foundry.py:260-268` — P1-5 (`reads: ["**"]` bypass)
```python
for blocked in ceiling["denied_paths"]:
    if blocked in denied_paths:
        continue
    blocked_root = _glob_root(blocked)
    for scope in reads:
        scope_root = _glob_root(scope)
        if scope_root in ("", "/") or blocked_root.startswith(scope_root):
            raise DraftError(
                f"'{scope}' covers '{blocked}', which is denied "
                f"organisation-wide by an installed role")
```

### 10. `orchestrator/router/laya_engine.py:93-95` — P1-17 (fail-closed `LAYA_REQUIRED`)
```python
if not config.LAYA_ENABLED:
    return None
if LayaRouter is None:
    if getattr(config, "LAYA_REQUIRED", False):
        raise RuntimeError(_detail or "LAYA_ENABLED=1 but laya package is not installed")
    return None
```
*(Handle the raised `RuntimeError` in `api_chat()`'s existing `except Exception` -> HTTP `503 ROUTER_UNAVAILABLE`.)*

### 11. `monitor/setup-firewall.sh` — P1-14 (bridge discovery + `-i` egress direction)
```bash
NET_NAME="${1:-sovereign-workbench_airlock}"
NET_ID="$(docker network inspect "$NET_NAME" -f '{{.Id}}')"
BRIDGE="br-${NET_ID:0:12}"
# ... SWB_EGRESS chain rules ...
iptables -C FORWARD -i "$BRIDGE" -j SWB_EGRESS 2>/dev/null || \
  iptables -A FORWARD -i "$BRIDGE" -j SWB_EGRESS
```
*(Verify in `gpu-host/start-pod.sh:115` too: replace single-port `--dport 443` rule with default-deny non-loopback `OUTPUT` rules allowing only loopback `lo` and the operator's active SSH port `ESTABLISHED,RELATED`, never leaving port 53/80 open.)*

---

## Open Gaps & Prioritized Findings

### Complete Phase 03 Checklist Mapped by Priority

| Priority | IDs | Status in Source (2026-12-23) | Key Target Files |
|---|---|---|---|
| **P0** | P0-1, P0-2, P0-3 | Confirmed broken (`NameError` on `datetime`/`timezone`/`yaml`, `require_csrf` on `GET /api/tasks`) `[VERIFIED: orchestrator/main.py:451,1077-1095]` | `orchestrator/main.py` |
| **P0** | P0-4 | Confirmed (`api.sealSetup()` caught & swallowed) `[VERIFIED: frontend/src/main.ts:1265-1274]` | `frontend/src/main.ts` |
| **P0** | P0-5, `sovereignty_witness`, `icon("close")` | Confirmed (`foundry-overlay` wraps dialog; typo at `views.ts:732`; `icon("close")` absent from `ICON_PATHS`) `[VERIFIED: frontend/src/views.ts:10-41,732,1360,1370; orchestrator/roles.py:32]` | `frontend/src/views.ts`, `frontend/src/main.ts` |
| **P0** | P0-6 (`output_folder`) | Confirmed unwired end-to-end (`saveRun()` only; fake toast at `main.ts:1868`) `[VERIFIED: frontend/src/main.ts:1562,1717,1868; orchestrator/main.py:78-107]` | Wire through `main.py`, `runs.py`, `loop.py`, `gen_docs.py`, `artifacts.py`, `api.ts`, `main.ts` (or remove UI control) |
| **P0** | P0-7 | Confirmed (`logical_cores` missing in `empty`) `[VERIFIED: orchestrator/hardware.py:259,276]` | `orchestrator/hardware.py` |
| **P0** | P0-8 | Confirmed (`"qwen3:embedding:0.6b"` typo + sync `httpx.post` 240s inside `async def api_upload`) `[VERIFIED: orchestrator/tokenize.py:63,102; orchestrator/main.py:457,487]` | `orchestrator/tokenize.py`, `orchestrator/main.py` |
| **P0** | `_run_stream` + `api_chat_plan` | Confirmed (missing `policy=policy` at `main.py:750`; edited `steps` discarded at `main.py:967-976`) `[VERIFIED: orchestrator/main.py:750,967-976]` | `orchestrator/main.py` |
| **P0** | `scripts/routing_eval.py` | Confirmed (`decision.role_id` AttributeError + prompt labels expect role IDs instead of task classes) `[VERIFIED: scripts/routing_eval.py:7-55; orchestrator/router/router.py:16-36]` | `scripts/routing_eval.py` |
| **P1** | P1-1, P1-2, P1-3 | Confirmed (`SANDBOX_MODE="demo"` default; `os.environ` spread; `Path(rel).name` flatten & no `.relative_to`; no NTFS junction check) `[VERIFIED: orchestrator/config.py:56; orchestrator/tools/exec_sandbox.py:46-58,89-100; orchestrator/policy.py:148]` | `orchestrator/config.py`, `orchestrator/tools/exec_sandbox.py`, `orchestrator/policy.py`, `orchestrator/system.py` |
| **P1** | P1-4 (`gen_docs.py`) | Confirmed (hardcoded `"verified": True` ×3, no SHA-256/actor/run_id, missing `encoding="utf-8"`) `[VERIFIED: orchestrator/tools/gen_docs.py:84-93,120-129,151-160]` | `orchestrator/tools/gen_docs.py` |
| **P1** | P1-5, P1-6 (`foundry.py`) | Confirmed (`_glob_root("**") == "/"` bypass; `approve_bundle` skips ceiling re-check & line-replaces all `status:`) `[VERIFIED: orchestrator/foundry.py:264,468-514]` | `orchestrator/foundry.py` |
| **P1** | P1-7 (`system.py` SSH) | Confirmed (no `--`, unvalidated host/user, IPv6 `partition(":")`, ignores bad port, `accept-new` TOFU) `[VERIFIED: orchestrator/system.py:168-203]` | `orchestrator/system.py` |
| **P1** | P1-8, P1-9, P1-10 | Confirmed (raw `dict` bodies + `task_{len+1}` race; `ocr_vision` unescaped glob + shared tile name; `kb_search` ignores `policy`) `[VERIFIED: orchestrator/main.py:699,1085-1095; orchestrator/tools/ocr_vision.py:81,168; orchestrator/tools/kb_search.py:43-66]` | `orchestrator/main.py`, `orchestrator/tools/ocr_vision.py`, `orchestrator/tools/kb_search.py` |
| **P1** | P1-11, P1-12, P1-13 | Confirmed (`demo_password` in `provision_user.py`, hardcoded `198.13.252.105:55134` & `C:\Users\sansk\.ssh\id_ed25519` in `scripts/start-local.ps1`; `workspace/state/` is already clean, **only** `workspace/artifacts/browser-smoke-state/auth.sqlite3*` remains on disk) `[VERIFIED: provision_user.py:11; scripts/start-local.ps1:3-4; cmd state check]` | `provision_user.py`, `update_user.py`, `scripts/start-local.ps1`, `workspace/artifacts/browser-smoke-state/`, `demo_driver.js`, `final_comprehensive_jury_verification.js` |
| **P1** | P1-14 (`setup-firewall.sh` / `start-pod.sh`) | Confirmed (`-o "$BRIDGE"` wrong direction; hardcoded bridge name; single-port `--dport 443` rule) `[VERIFIED: monitor/setup-firewall.sh:8,20-21; gpu-host/start-pod.sh:115]` | `monitor/setup-firewall.sh`, `gpu-host/start-pod.sh` |
| **P1** | P1-17 (`laya_engine.py`), P1-18 (`registry.yaml`) | Confirmed (`LAYA_REQUIRED` returns `None` instead of failing closed; `llama3:8b` appended at lines 202-214 violates Apache-2.0/MIT header & `main.py:382`) `[VERIFIED: orchestrator/router/laya_engine.py:93-95; models/registry.yaml:30,202-214; orchestrator/main.py:382]` | `orchestrator/router/laya_engine.py`, `models/registry.yaml` |
| **P2 / Hygiene** | `ocr_vision.py` tiling + `kb/okf/index.md` + `scripts/build.ts` + `scripts/dev.ts` + `requirements-routing.txt` + `build_offline_bundle.sh` | Confirmed (`_rasteriser()` returns `"fitz"` before `"PIL.Image"`; `index.md` omits `corrosion-rate-limits.md` & `pid-review-checklist.md`; `frontend/dist/index.html` missing; `laya>=0.1` vs `laya==0.3.21` + missing pinned HF revision `55cf4c4e...`) `[VERIFIED: ocr_vision.py:123-146; kb/okf/index.md; cmd Get-ChildItem kb/okf; scripts/build.ts; scripts/dev.ts; orchestrator/requirements-routing.txt; scripts/build_offline_bundle.sh]` | Listed files |
| **P2 / Tests** | `test_router.py:67`, `test_api_security.py:65,193`, `test_conversations_and_tokens.py:369-374`, `test_repo_integrity.py:22-23`, `tests/conftest.py` | Confirmed (`config.VRAM_BUDGET = 8` typo; duplicate `test_first_run_auth_csrf_and_single_admin`; `unittest.main()` mid-file hiding 2 classes + unreachable `test_candidate_models_are_deduplicated`; `.planning` missing from `SKIP_DIRS`) `[VERIFIED: tests/test_router.py:67; tests/test_api_security.py:65,193; tests/test_conversations_and_tokens.py:369-374; tests/test_repo_integrity.py:22-23]` | `tests/` |
| **P2 / Frontend extra** | `decidePlan` deny guard, `AbortSignal`, foundry `#fr-subtitle` + `instanceof` listener, logout state reset, `api.ts` `revokeObjectURL` delay | Documented in `CONCERNS.md` P2-10..P2-12; `main.ts:1986` (`instanceof HTMLTextAreaElement`) and `main.ts:2131` (`#fr-subtitle`), `main.ts:1596`, `api.ts:264`, `main.ts:1933-1940` directly verified `[VERIFIED: frontend/src/main.ts:1596,1933-1940,1986,2131; frontend/src/api.ts:264]` | `frontend/src/main.ts`, `frontend/src/api.ts` |
| **P3 / Docs** | `MASTER_README.md`, `.planning/STATE.md`, `../MEMORY.md`, `.planning/codebase/CONCERNS.md`, `demo/DRIVER_PROMPT.md` | Confirmed stale counts (`31`/`21`/`77`/`144`/`486`), Role Compiler marked `NOT BUILT`, git claim `0167c34`, `workspace/state/auth.sqlite3` claim vs disk `[VERIFIED: ../MASTER_README.md:221,347,414,438,510,543,549; .planning/STATE.md:5-6,13; ../MEMORY.md:57]` | Listed docs |

### Live Air-Gapped Venue Proof Requirements (Linux Target Host)

Cannot be claimed green from Windows dev testing alone — Phase 03 must deliver reproducible runbook commands & scripts, and mark them `pending_venue_execution` until captured on the air-gapped Linux target:

1. **Docker sandbox proof (`swb-sandbox:latest`):**
   - Build pinned image (`sandbox/Dockerfile` with pinned package versions), run `SANDBOX_MODE=docker`.
   - Execute a negative probe inside the sandbox verifying (a) `socket.create_connection(("1.1.1.1", 443), 2)` fails (`--network none`), (b) write to `/etc/test` fails (`--read-only`), (c) read of host `/etc/shadow` or `workspace/state/auth.sqlite3` fails (only `outputs:rw`, `uploads:ro` mounted), (d) `pytest` passes on a real file in `outputs/`. `[ASSUMED: requires Linux Docker daemon not verified on this Windows host]`.
2. **Real `iptables` egress witness + `tcpdump` capture proof:**
   - Apply fixed `monitor/setup-firewall.sh` using `-i "$BRIDGE"` on the inspected `sovereign-workbench_airlock` bridge (and default-deny non-loopback `OUTPUT` rules on a single-host/GPU-pod install).
   - Start `sudo tcpdump -i "$BRIDGE" -nn 'not net 172.16.0.0/12 and not net 10.0.0.0/8 and not net 192.168.0.0/16' -w /tmp/egress_proof.pcap` + tail `sudo dmesg -w | grep SWB_BLOCKED_EGRESS`.
   - Trigger `POST /api/sovereignty/drill` from the UI -> confirm `blocked_unverified` in app **plus** matching `SWB_BLOCKED_EGRESS` kernel drop log lines (and zero egress packets escaping `eth0` in `tcpdump`). Save log + pcap checksum as venue artifact `[VERIFIED: monitor/setup-firewall.sh:16-24; orchestrator/main.py:1040-1071]`.
3. **Laya offline checkpoint staging & temperature warning check:**
   - Pre-stage `convaiinnovations/laya` at pinned revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851` (exact SHA in `laya/revisions.py:28`) into `HF_HOME` (`scripts/build_offline_bundle.sh`), remove unrelated/old snapshot `ed6524f5...` from tarballs, export `HF_HUB_OFFLINE=1` + `LAYA_REVISION=reviewed` (and optional `LAYA_SHA256_DIGESTS`).
   - Run `python scripts/test_laya_engine.py` with network disconnected to confirm zero outbound fetches and `status()["state"] == "active"`.
   - Record upstream `RuntimeWarning: choice:11+=0.10058 -> 0.5` as known upstream clamping in `laya==0.3.21` (`laya/common.py:504-509`), noting KARKHANA's 8-class task routing uses bucket `choice:6-10` — verify `choice:6-10` directly on the staged root `config.json` `[VERIFIED: laya/common.py:499-509; laya/revisions.py:28]`.
4. **Windows symlink / NTFS junction test gap:**
   - Because Windows restricts `os.symlink()` without Developer Mode/Admin, add unit tests mocking `_is_link_or_junction` / `os.lstat` (checking `FILE_ATTRIBUTE_REPARSE_POINT`) so `policy.py` junction blocking is tested unconditionally on Windows **and** run a real symlink + NTFS junction (`mklink /J`) test on the Linux/Windows target host `[VERIFIED: orchestrator/policy.py:148; .planning/codebase/CONCERNS.md:107]`.
5. **Project-isolated Python `.venv` & `bun` lock check:**
   - Do not ship or benchmark against `AppData\Local\hermes\hermes-agent\venv\`. Create a fresh project `.venv` from `orchestrator/requirements.txt` + `orchestrator/requirements-dev.txt` (plus `requirements-routing.txt` only for GPU/Laya profile), run `bun install`, then execute the full validation gate `[VERIFIED: cmd python sys.executable; .planning/codebase/CONCERNS.md:109]`.
6. **Official PS 26117 wording & license re-check:**
   - Verify final deck/report wording against the official `sih.gov.in` PS 26117 PDF (`PS26117_AUDIT_REPORT.md`), and remove demo-appended `llama3:8b` (`license: Llama-3`) from `models/registry.yaml` before citing `"Apache-2.0 or MIT"` `[VERIFIED: models/registry.yaml:30,202-214; orchestrator/main.py:382; .planning/codebase/CONCERNS.md:88]`.

### Minor Findings Outside Core P0/P1 (Defer or Bundle Opportunistically)
- `orchestrator/tools/fs_ops.py:22` returns absolute server path `p` in `write_file` message (`f"wrote {len(content)} chars to {p}"`). Prefer returning workspace-relative path.
- `orchestrator/tools/gen_docs.py`: `excel_table` formula injection neutralization (`=`, `+`, `-`, `@`), `p.style` null guard, UTC timestamp + short UUID suffix, template-fallback provenance flag.
- `orchestrator/main.py:1136` vs `orchestrator/security.py:331`: duplicate `require_admin` helper.
- `orchestrator/conversations.py:100,132`: `float(row.get("updated_at") or 0.0)` sorting safety + file lock + unique temp file.
- `docker/docker-compose.yml`: pin image tags/digests, mount `../roles:/app/roles` if Role Foundry persistence is needed across restarts, gate unused `qdrant` behind a Compose profile.
- `orchestrator/main.py:48`: `ui/js/app.js.map` (658.6 KB) served statically; consider omitting sourcemap in release builds.
- `frontend/src/views.ts` / `main.ts` UTF-8 mojibake cleanup (referenced in `CONCERNS.md` P2-11) — fix opportunistically when touching `views.ts`/`main.ts`.
- `orchestrator/tools/kb_search.py:81,101`: cache initial `okf.search(query, top_k=10)` call and guard `int(top_k)` conversion.

---

## Confidence Summary

| Area | Confidence | Basis |
|---|---|---|
| P0 runtime bugs (`main.py`, `main.ts`, `views.ts`, `hardware.py`, `tokenize.py`, `ocr_vision.py`, `routing_eval.py`) | **High** | Every single bug read verbatim in source with exact line numbers `[VERIFIED: read_file]` |
| P1 security & integrity gaps (`config.py`, `exec_sandbox.py`, `policy.py`, `foundry.py`, `gen_docs.py`, `laya_engine.py`, `system.py`, `registry.yaml`, `setup-firewall.sh`, `start-pod.sh`, `provision_user.py`, `start-local.ps1`) | **High** | Verified verbatim from source files `[VERIFIED: read_file]` |
| Runtime environment, `laya==0.3.21` internals & HF cache | **High** | Inspected live `importlib.metadata`, `laya/common.py`, `laya/agent.py`, `laya/revisions.py`, and `%USERPROFILE%\.cache\huggingface\hub` `[VERIFIED: run_command]` |
| `workspace/state` vs `browser-smoke-state` & `test_repo_integrity.py` failure | **High** | Corrected stale `CONCERNS.md`/`TESTING.md` claims by directly inspecting SQLite DBs and executing `pytest tests/test_repo_integrity.py` `[VERIFIED: run_command]` |
| Build/dev script mismatch (`build.ts` vs `dev.ts`) & `kb/okf/` inventory | **High** | Read both scripts, `frontend/index.html`, `kb/okf/index.md`, and listed `kb/okf/` `[VERIFIED: read_file + run_command]` |
| `test_router.py`, `test_api_security.py`, `test_conversations_and_tokens.py` defects | **High** | Read exact failing lines directly `[VERIFIED: read_file]` |
| `laya` root `config.json` `choice:6-10` value | **Medium** | `encoder/config.json` had `None`; top-level checkpoint `config.json` was not enumerated in our glob — must be confirmed on the staged offline bundle `[ASSUMED]` |
| Live Docker sandbox, `iptables` + `tcpdump` capture, and `bun run check` (`tsc`) pass | **Low (Unverified on host)** | `node_modules/` absent (needs `bun install`), and Linux Docker/iptables venue host is not available in this Windows session `[VERIFIED: Test-Path node_modules -> False; ASSUMED for Linux venue]` |
| Caller-reported `pytest` full run timings (`379.68s` / `45.63s`) & `bun test` (`23/23`) | **High** | Directly reported by caller session baseline and corroborated by `.planning/codebase/TESTING.md` `[VERIFIED: caller baseline; TESTING.md:128-130]` |
| `tempmail` token mentioned in `CONCERNS.md` P1-13 | **Low / Unreproduced** | Substring search of `../MASTER_README.md` returned zero matches for `tempmail`/`rotate`/`token`; verify manually against git history or parent docs if needed |
