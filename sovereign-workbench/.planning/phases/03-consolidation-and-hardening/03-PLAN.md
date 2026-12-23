# Phase 03 Execution Plan: Consolidation & Hardening (`03-consolidation-and-hardening`)

**Workspace Root:** `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\sovereign-workbench` (sibling docs live one level above in `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\`)  
**Date:** 2026-12-23  
**Strategy:** Surgical hardening across 4 sequential waves (31 tasks total). Zero architectural rewrites. Preserve all core invariants (`MEMORY.md`, `ARCHITECTURE.md`): no transcript replay into prompts, server-authoritative step-budget clamping, non-hideable audit/refusal timeline events, every UI toggle filters live data, bounded run snapshots, `logs/audit.jsonl` + `.head.json` authoritative, 11+ sibling root docs stay in `..`, and `ui/` is generated exclusively by `scripts/build.ts` (`bun run build`).  
**Shell Note:** Local commands use **Windows PowerShell 5.1** syntax (`;`, `$env:VAR`, `if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }`). Shell scripts (`*.sh`) are syntax-checked with `bash -n` where Git Bash/WSL is available and executed on Linux in Phase 04.

---

## Goal-Backward Must-Haves

### Truths (Observable Guarantees After Phase 03)
1. **No guaranteed P0 runtime crashes remain:** `POST /api/setup/seal`, `GET /api/tasks`, `POST /api/tasks`, `POST /api/upload` (non-blocking, hyphenated `qwen3-embedding:0.6b`), `_windows_cim()` (malformed `parts[3]`), `ocr_vision._tiled_read()` (with PyMuPDF installed), `_run_stream()` (passes `policy=policy`), `api_chat_plan()` (applies edited `steps` and `effective_policy`), `main.ts` (`sealSetup` failure stays in wizard; Foundry inner clicks stay open), `views.ts` (`sovereignty_witness` and `icon("x")`), and `scripts/routing_eval.py` all execute cleanly.
2. **Fail-closed defaults everywhere:** `SANDBOX_MODE` defaults to `"disabled"`; `system.py` reports `demo` mode accurately as `"status": "fail"`; `exec_sandbox.py` passes an allowlisted `_sandbox_env()` and confines post-resolve paths to `config.OUTPUTS`; `policy.py` rejects Windows NTFS directory junctions/reparse points; `foundry.py` blocks wildcard `reads: ["**"]` bypasses and re-validates on `approve_bundle()`; `laya_engine.py` raises `RuntimeError` (HTTP `503 ROUTER_UNAVAILABLE`) when `LAYA_REQUIRED=1` and Laya is missing or fails; `gen_docs.py` never writes hardcoded `"verified": True` and records SHA-256 + `verification_status: "unverified_draft"`; `kb_search.py` filters raw hits against `policy.path_decision()`.
3. **Network, registry & credential hygiene enforced:** `monitor/setup-firewall.sh` dynamically discovers the Docker bridge and filters `-i "$BRIDGE"`; `gpu-host/start-pod.sh` drops all non-loopback egress (not only TCP/443); `models/registry.yaml` no longer ships demo-appended `llama3:8b` (`license: Llama-3`); hardcoded RunPod IP, `demo_password`, and personal `C:\Users\sansk\...` paths are removed from tracked scripts/tests/docs; `workspace/artifacts/browser-smoke-state/auth.sqlite3*` and `audit.jsonl` are deleted.
4. **Full suite green in both modes & frontend build coherent:** `bun install && bun run check && bun test && bun run build` exits `0`; `frontend/dist/index.html` exists so `bun run dev` serves cleanly; `python -m pytest tests -q` exits `0` both under default environment (via `tests/conftest.py` isolation) AND with `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; $env:SWB_PROFILE="cpu"`; zero duplicate/unreachable tests remain; `kb/okf/index.md` lists all 6 concepts.
5. **Truthful docs, eval report, venue runbook & clean git baseline:** `MASTER_README.md`, `STATE.md`, `MEMORY.md`, `COMPLETION.md`, `SOURCE_MANIFEST.md`, `demo/DRIVER_PROMPT.md`, and `CONCERNS.md` match actual code/disk counts (34 modules, 40 routes, actual collected pytest count, 500 audit records, Foundry built); `eval/prompts.jsonl` + `eval/report.md` exist and disclose evaluation mode; `docs/venue-airgap-proof.md` marks Linux air-gap proofs `pending_venue_execution`; a clean `git` repository exists at `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\` with `.gitignore` guarding all runtime state/keys.

### Artifacts (Created or Modified & Verified on Disk)
- **Backend fixes:** `orchestrator/main.py`, `orchestrator/config.py`, `orchestrator/system.py`, `orchestrator/security.py`, `orchestrator/policy.py`, `orchestrator/foundry.py`, `orchestrator/hardware.py`, `orchestrator/tokenize.py`, `orchestrator/runs.py`, `orchestrator/artifacts.py`, `orchestrator/conversations.py`, `orchestrator/llm.py`, `orchestrator/agent/loop.py`, `orchestrator/router/laya_engine.py`, `orchestrator/tools/exec_sandbox.py`, `orchestrator/tools/ocr_vision.py`, `orchestrator/tools/gen_docs.py`, `orchestrator/tools/kb_search.py`, `orchestrator/tools/fs_ops.py`, `kb/ingest.py`.
- **Frontend & build:** `frontend/src/main.ts`, `frontend/src/views.ts`, `frontend/src/api.ts`, `scripts/build.ts`, `scripts/dev.ts`, rebuilt `ui/` + `frontend/dist/index.html`.
- **Ops, registry, knowledge & bundles:** `models/registry.yaml`, `monitor/setup-firewall.sh`, `gpu-host/start-pod.sh`, `gpu-host/tunnel.ps1`, `scripts/start-local.ps1`, `scripts/build_offline_bundle.sh`, `orchestrator/requirements-routing.txt`, `orchestrator/requirements-dev.txt`, `docker/docker-compose.yml`, `docker/Dockerfile.orchestrator`, `sandbox/Dockerfile`, `kb/okf/index.md`.
- **Tests & eval:** `tests/conftest.py` (new), `tests/test_repo_integrity.py`, `tests/test_router.py`, `tests/test_api_security.py`, `tests/test_conversations_and_tokens.py`, `tests/test_foundry.py`, `tests/test_agent_loop.py`, `tests/test_workbench_api.py`, `tests/test_inference_host.py`, `tests/test_gen_docs.py` (new), `eval/prompts.jsonl` (new), `eval/report.md` (new), `scripts/routing_eval.py`.
- **Docs & baseline:** `docs/venue-airgap-proof.md` (new), `../MASTER_README.md`, `../MEMORY.md`, `../SOURCE_MANIFEST.md`, `.planning/STATE.md`, `.planning/phases/02-readiness-completion/COMPLETION.md`, `.planning/codebase/CONCERNS.md`, `demo/DRIVER_PROMPT.md`, `../.gitignore` (new), `../.git/` (new).

### Key Links (Cross-Module Wiring Verified)
- `frontend/src/main.ts` (`api.sealSetup()`) -> `POST /api/setup/seal` (`orchestrator/main.py`) -> atomic `workspace/state/onboarding.sealed` + `audit.log("system.onboarded")`.
- `frontend/src/main.ts` (`api.run` / `api.decidePlan`) -> `ChatRequest.output_folder` / `PendingRun.output_folder` -> `agent_run(..., output_folder=...)` -> `gen_docs._output_path(..., subfolder=...)` + `fs_ops.write_file(..., subfolder=...)` -> `artifacts.list_artifacts()` recursive safe scan.
- `orchestrator/main.py` (`_run_stream` / `api_chat_plan`) -> `route(..., policy=effective_policy)` -> `replace(decision, plan=list(steps))` -> `agent_run(...)`.
- `orchestrator/router/laya_engine.py` (`LAYA_REQUIRED=True`) -> raises `RuntimeError` -> `api_chat()` HTTP `503 ROUTER_UNAVAILABLE` (zero silent fallback).
- `orchestrator/foundry.py` (`compile_draft` + `approve_bundle`) -> `_glob_root()` wildcard guard -> `organisation_ceiling()` re-validation -> `roles.load_bundle()`.
- `scripts/build.ts` -> writes both `ui/index.html` + `frontend/dist/index.html` + `frontend/dist/assets/` -> served by `scripts/dev.ts` and validated by `tests/test_repo_integrity.py`.

---

## Wave Structure

| Wave | Name | Tasks | Depends On | Exit Gate |
|---|---|---|---|---|
| **Wave 1** | P0 Runtime, Routing, UI & Tool Fixes | `T1.1` – `T1.7` (7 tasks) | None | Targeted P0 pytest checks green + `bun run build` exit `0` |
| **Wave 2** | P1 Security, Fail-Closed Defaults, Firewall & Credential Hygiene | `T2.1` – `T2.11` (11 tasks) | Wave 1 | Negative security test suite green + `bash -n` on `.sh` + zero smoke auth DBs/hardcoded secrets |
| **Wave 3** | Product Wiring, P2 Fixes, Test Repairs, Build Alignment & Offline Bundle | `T3.1` – `T3.9` (9 tasks) | Wave 2 | `bun install && bun run check && bun test && bun run build` exit `0` + `pytest tests -q` `0 failed` (default & `LAYA_ENABLED=0`) |
| **Wave 4** | Doc Reconciliation, Eval Harness, Venue Runbook & Git Baseline | `T4.1` – `T4.4` (4 tasks) | Wave 3 | `eval/report.md` generated + `pytest tests/test_repo_integrity.py -q` exit `0` + clean `git status` & commit SHA recorded |

---

## Wave 1 — P0 Runtime, Routing, UI & Tool Fixes

### Task `T1.1` — Fix `orchestrator/main.py` missing imports, `GET /api/tasks` auth, atomic seal, `_run_stream` policy, and `api_chat_plan` edited `steps`
- **Files:** `orchestrator/main.py`
- **Action:**
  1. Add missing module-level imports alongside stdlib imports (lines 14-20): `import os`, `import tempfile`, `from datetime import datetime, timezone`, and third-party `import yaml` (after `pydantic`/`starlette`).
  2. Replace `api_setup_seal` (lines 444-453): write `{"sealed": True, "by": principal.username, "timestamp": datetime.now(timezone.utc).isoformat()}` via `tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=seal_path.parent, suffix=".tmp", delete=False)` followed by `os.replace(tmp_path, seal_path)`. Use `config.DATA_DIR / "onboarding.sealed"`. Keep `audit.log("system.onboarded", actor=principal.username)`.
  3. Change `api_tasks_get` (line 1077) dependency from `Depends(require_csrf)` to `Depends(current_principal)`. Pass `encoding="utf-8"` to `tasks_file.read_text(encoding="utf-8")`.
  4. In `api_tasks_post` (lines 1085-1095), change `yaml.safe_load(tasks_file.read_text())` to `(yaml.safe_load(tasks_file.read_text(encoding="utf-8")) or [])` (also creates `tasks_file.parent.mkdir(parents=True, exist_ok=True)` and passes `encoding="utf-8"` to `write_text`). Full Pydantic schema, locking, and UUID IDs land in `T2.7`.
  5. In `_run_stream()` (lines 749-753), pass `policy=policy` to `route(...)` so pre-flight checks run against the effective run policy inside shared streaming runs.
  6. In `api_chat_plan()` (lines 967-976), pass `policy=effective_policy` to `route(...)` (instead of `bundle.policy`) AND immediately after `route(...)`, apply `if edited: decision = replace(decision, plan=list(steps))` so operator-edited steps are actually passed to `agent_run()` and emitted in the `router` event.
- **Depends on:** None
- **Verify:** `python -c "import ast, pathlib; ast.parse(pathlib.Path('orchestrator/main.py').read_text(encoding='utf-8')); print('syntax ok')" ; python -m pytest tests/test_workbench_api.py -q --tb=short`
- **Done criteria:** Zero syntax errors; `test_workbench_api.py` passes; inspecting `orchestrator/main.py` confirms `datetime`, `timezone`, `yaml`, `os`, `tempfile` imported, `GET /api/tasks` uses `current_principal`, `_run_stream()` passes `policy=policy`, and `api_chat_plan()` applies `replace(decision, plan=list(steps))`.

### Task `T1.2` — Fix `tokenize.py` model ID typo, short probe timeout, and non-blocking `api_upload`
- **Files:** `orchestrator/tokenize.py`, `orchestrator/main.py`
- **Action:**
  1. In `orchestrator/tokenize.py:60-63`, change fallback `"qwen3:embedding:0.6b"` to `"qwen3-embedding:0.6b"` (hyphen, matching `models/registry.yaml:160`).
  2. In `orchestrator/tokenize.py:98-105`, replace `timeout=config.LLM_TIMEOUT_S` (240 s) with `timeout=float(os.getenv("TOKENIZE_TIMEOUT_S", "5.0"))` (add `import os` at top if absent) so unreachable Ollama fails fast within 5 s per candidate instead of 720 s.
  3. In `orchestrator/main.py:487` (inside `async def api_upload`), replace direct synchronous `tokenize.count_tokens(...)` call with `tokens = await run_in_threadpool(tokenize.count_tokens, dest, suffix, tokenize._candidate_models(None))`. (`run_in_threadpool` is already imported at line 25.)
- **Depends on:** `T1.1` (both touch `orchestrator/main.py`)
- **Verify:** `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; python -c "from orchestrator import tokenize; assert tokenize._embedding_model() == 'qwen3-embedding:0.6b'; print('ok')" ; python -m pytest tests/test_conversations_and_tokens.py -q --tb=short`
- **Done criteria:** `_embedding_model()` returns `"qwen3-embedding:0.6b"`, `api_upload` awaits `run_in_threadpool`, and `test_conversations_and_tokens.py` exits `0`.

### Task `T1.3` — Fix `ocr_vision._rasteriser()` order so Pillow tiling runs when PyMuPDF is installed
- **Files:** `orchestrator/tools/ocr_vision.py`
- **Action:**
  1. In `_rasteriser()` (lines 123-130), reverse probe order from `("fitz", "PIL.Image")` to `("PIL.Image", "fitz")` with an inline comment explaining that `_tiled_read()` uses Pillow crop bands until native `fitz` rasterization is implemented.
  2. Update module docstring (lines 25-26) to accurately note that `Pillow>=10.0` is declared in `orchestrator/requirements.txt` line 33 (removing the stale claim that Pillow is undeclared).
- **Depends on:** None
- **Verify:** `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; python -m pytest tests/test_agent_loop.py -q --tb=short`
- **Done criteria:** All 27 tests in `tests/test_agent_loop.py` pass including `test_verifier_tiles_a_page_and_reports_that_it_did` (even with `pymupdf` installed in the venv).

### Task `T1.4` — Fix `_windows_cim()` `KeyError: 'logical_cores'` in `orchestrator/hardware.py`
- **Files:** `orchestrator/hardware.py`
- **Action:**
  1. In `_windows_cim()` (line 259), add `"logical_cores": UNAVAILABLE` to the `empty` dictionary so non-digit `parts[3]` at line 276 falls back cleanly instead of raising `KeyError`.
- **Depends on:** None
- **Verify:** `python -c "from unittest.mock import patch; from orchestrator import hardware; fake = type('R', (), {'returncode': 0, 'stdout': 'Intel CPU|4|16384|badcount\n', 'stderr': ''})(); p = patch('subprocess.run', return_value=fake); p.start(); out = hardware._windows_cim(); p.stop(); assert out['logical_cores'] == hardware.UNAVAILABLE, out; print('ok')"`
- **Done criteria:** Verification snippet exits `0` with `out['logical_cores'] == hardware.UNAVAILABLE`.

### Task `T1.5` — Fix `api.sealSetup()` error swallowing and Foundry overlay click propagation in `frontend/src/main.ts`
- **Files:** `frontend/src/main.ts`
- **Action:**
  1. In the onboarding finish handler (lines 1264-1275), replace silent `console.error(...)` catch with proper error handling: on catch, extract `{ message, next } = errorText(error)`, call `toast(next ? `${message} — ${next}` : message, "bad")`, call `announce(`Could not seal setup: ${message}`, true)`, and `return` without setting `state.wizard = false` or `sessionStorage.setItem(ONBOARDING_KEY, "1")`. Only dismiss the wizard and persist `ONBOARDING_KEY` after `await api.sealSetup()` resolves.
  2. In the delegated click handler `case "close-foundry":` (line 1887), add `if (node.classList.contains("foundry-overlay") && event.target !== node) return;` before calling `closeFoundry()` so clicks on inputs, textareas, selects, labels, and buttons inside `<section class="foundry-dialog">` do not close the modal.
- **Depends on:** None
- **Verify:** `bun test tests/frontend/domain.test.ts` (note full `tsc --noEmit` runs in `T3.8` after `bun install`)
- **Done criteria:** `api.sealSetup()` failure leaves `state.wizard === true` and displays an error toast; clicking inner modal elements does not trigger `closeFoundry()`.

### Task `T1.6` — Fix `sovereignty_witness` typo and `icon("close")` key in `frontend/src/views.ts` + rebuild `ui/`
- **Files:** `frontend/src/views.ts`, `ui/` (generated solely via `bun run build`)
- **Action:**
  1. At `frontend/src/views.ts:732`, change the panel string check to `if (panel === "sovereignty_witness") {` (matching `orchestrator/roles.py:32`).
  2. At `frontend/src/views.ts:1370`, change `${icon("close")}` to `${icon("x")}` (matching existing `ICON_PATHS` key `"x"`).
  3. Run `bun run build` so `ui/` is regenerated cleanly from `frontend/src/` (never hand-edit `ui/`).
- **Depends on:** `T1.5` (rebuild `ui/` once after both frontend edits)
- **Verify:** `bun run build ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; bun test ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; python -c "from pathlib import Path; v = Path('frontend/src/views.ts').read_text(encoding='utf-8'); assert 'sovereignty_witness' in v and 'icon(\"close\")' not in v; print('ok')"`
- **Done criteria:** `bun run build` succeeds, `bun test` reports 23 pass / 0 fail, `ui/index.html` mtime is newer than `frontend/src/views.ts` and `frontend/src/main.ts`, and `icon("close")` is absent.

### Task `T1.7` — Fix `scripts/routing_eval.py` schema mismatch (`decision.role_id` -> `decision.task_class`)
- **Files:** `scripts/routing_eval.py`
- **Action:**
  1. Replace `actual = decision.role_id` (line 50) with `actual = decision.task_class` (matching `RoutingDecision` in `orchestrator/router/router.py:16-36`).
  2. Update `EVAL_PROMPTS` expected labels from role IDs to the 8 canonical task classes (`draft_deliverable`, `code`, `vision_doc`, `conversation`, `doc_summary`, `rag_qa`, `data_analysis`, `calculation`) and add a `TASK_TO_ROLE` mapping dict for informational display alongside the task class in the report table.
  3. Note the active routing mode (`LAYA_ENABLED` / `USE_LLM_JUDGE` / `laya_engine.status()["state"]`) inside the generated markdown header so results are honest. (Full `eval/prompts.jsonl` migration happens in `T4.1`.)
- **Depends on:** None
- **Verify:** `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; python scripts/routing_eval.py ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; Select-String -Path "eval\report.md" -Pattern "has no attribute" -Quiet`
- **Done criteria:** Script exits `0`, `eval/report.md` contains zero `AttributeError` rows, and `Select-String` returns `False`.

---

## Wave 2 — P1 Security, Fail-Closed Defaults, Firewall & Credential Hygiene

### Task `T2.1` — Default `SANDBOX_MODE="disabled"`, report `demo` honestly in `system.py`, align `COOKIE_SECURE` & `LAYA_ENABLED` env contracts
- **Files:** `orchestrator/config.py`, `orchestrator/system.py`, `docker/docker-compose.yml`, `docker/Dockerfile.orchestrator`, `scripts/start-local.ps1`
- **Action:**
  1. In `orchestrator/config.py:56`, change `SANDBOX_MODE = os.getenv("SANDBOX_MODE", "demo")` to `SANDBOX_MODE = os.getenv("SANDBOX_MODE", "disabled")`.
  2. In `orchestrator/system.py:382-395`, handle all three modes explicitly: `"docker"` -> existing unverified/available status; `"disabled"` -> `"status": "pass"` (local execution disabled, fail-closed); `"demo"` -> `"status": "fail"` with detail explicitly stating `"Unsandboxed host subprocess execution IS ENABLED (SANDBOX_MODE=demo); permitted for isolated dev only."`.
  3. Keep `COOKIE_SECURE = os.getenv("COOKIE_SECURE", "0") == "1"` in `config.py:77` for loopback HTTP dev, and change `docker/docker-compose.yml:62` to `COOKIE_SECURE: "${COOKIE_SECURE:-1}"` with explicit adjacent comments in both `docker/docker-compose.yml` and `docker/Dockerfile.orchestrator` explaining TLS proxy termination (`1`) vs loopback-only plain HTTP behind `nginx:alpine` `listen 80;` (`0`).
  4. In `docker/docker-compose.yml`, pin explicit digest-commented version placeholders only after checking local images — if offline host lacks digests, pin current major/minor tag comment + gate unused `qdrant` service under `profiles: ["vector-future"]` + add `../roles:/app/roles` volume note so Foundry roles persist across container restarts.
  5. Document `LAYA_ENABLED=auto|1|0` contract in `config.py:86-93` (explicitly matching `T2.6` fail-closed behavior).
  6. Update `scripts/start-local.ps1` to set `$env:SANDBOX_MODE = "disabled"` by default (operators who intentionally want demo subprocess execution must pass `-EnableDemoSandbox` switch).
- **Depends on:** `T1.1`
- **Verify:** `python -c "import os; os.environ.pop('SANDBOX_MODE', None); from orchestrator import config; assert config.SANDBOX_MODE == 'disabled'; print('ok')"`
- **Done criteria:** Default `config.SANDBOX_MODE` is `"disabled"`; `system.py` flags `"demo"` as `"fail"`; `docker-compose.yml` gates `qdrant` under a profile and documents `COOKIE_SECURE` TLS requirement accurately.

### Task `T2.2` — Harden `orchestrator/tools/exec_sandbox.py` (allowlisted env, `.relative_to()` confinement, `TimeoutExpired`)
- **Files:** `orchestrator/tools/exec_sandbox.py`
- **Action:**
  1. Add helper `_sandbox_env() -> dict[str, str]` returning strictly `PYTHONDONTWRITEBYTECODE="1"`, `PYTHONNOUSERSITE="1"`, `TMPDIR`/`TEMP`/`TMP` set to `str(config.OUTPUTS.resolve())`, and `SYSTEMROOT` copied only if present on Windows (`os.name == "nt"`). Replace `{**os.environ, ...}` in `run_python` and omitted `env` in `run_tests` with `env=_sandbox_env()`.
  2. Add helper `_demo_target(rel: str) -> Path` that resolves `(config.WORKSPACE / rel).resolve()` and asserts `target.relative_to(config.OUTPUTS.resolve())` (raising `ValueError` on escape). Remove `Path(rel).name` flattening at lines 46-50 and 89-93 so `outputs/sub/a.py` executes `outputs/sub/a.py`, never a sibling `outputs/a.py`.
  3. In Docker `subprocess.run(...)` calls (lines 35, 70, 113), catch `subprocess.TimeoutExpired` alongside `FileNotFoundError` and return `"error: docker sandbox timed out after ...s"`.
  4. Wire or remove the dead `verify: bool = False` parameter in `run_python` (if keeping signature compatibility for callers/tests, document and pass through to run `pytest` on matching `test_<stem>.py` when present, or explicitly raise/warn when `verify=True` and no tests exist).
- **Depends on:** `T2.1`
- **Verify:** `python -c "import os; os.environ['SWB_SSH_KEY']='SECRET'; from orchestrator.tools import exec_sandbox as e; env = e._sandbox_env(); assert 'SWB_SSH_KEY' not in env and env['PYTHONNOUSERSITE']=='1'; print('ok')"`
- **Done criteria:** No `os.environ` spread remains in `exec_sandbox.py`; `_demo_target` enforces `.relative_to(config.OUTPUTS.resolve())`; `TimeoutExpired` returns an error string instead of crashing.

### Task `T2.3` — Add Windows NTFS junction / reparse-point check to `orchestrator/policy.py`
- **Files:** `orchestrator/policy.py`
- **Action:**
  1. Add `import os`, `import stat`, `import sys` at top of `orchestrator/policy.py`.
  2. Add `_is_link_or_junction(path: Path) -> bool`: returns `True` if `path.is_symlink()`, OR `hasattr(path, "is_junction") and path.is_junction()`, OR on `sys.platform == "win32"` when `bool(os.lstat(path).st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT)` (returning `False` on `OSError` for non-existent paths).
  3. Replace `cursor.is_symlink()` at line 148 inside `safe_workspace_relative()` with `_is_link_or_junction(cursor)`.
- **Depends on:** None
- **Verify:** `python -c "from pathlib import Path; from unittest.mock import patch; import stat; from orchestrator import policy; fake = type('S', (), {'st_file_attributes': stat.FILE_ATTRIBUTE_REPARSE_POINT})(); p = patch('orchestrator.policy.os.lstat', return_value=fake); p2 = patch('orchestrator.policy.sys.platform', 'win32'); p.start(); p2.start(); assert policy._is_link_or_junction(Path('.')); p2.stop(); p.stop(); print('ok')"`
- **Done criteria:** `_is_link_or_junction()` returns `True` on symlinks and Windows reparse points; unit test in `T2.11` guards `safe_workspace_relative()` rejection.

### Task `T2.4` — Fix Role Foundry `_glob_root("**")` bypass and `approve_bundle()` ceiling re-validation
- **Files:** `orchestrator/foundry.py`, `orchestrator/main.py` (caller passing `approved_by=principal.username`)
- **Action:**
  1. In `compile_draft()` (`orchestrator/foundry.py:259-267`), compute `scope_root = _glob_root(scope)` and reject whenever `scope_root in ("", "/") or blocked_root.startswith(scope_root)` (closing the `reads: ["**"]` / `["*"]` / `["**/secret"]` bypass). Also validate the same ceiling check in `approve_bundle()`.
  2. In `approve_bundle(role_id: str, approved_by: str = "")` (`orchestrator/foundry.py:468-502`):
     - Load and validate the bundle via `roles.load_bundle(role_id)` **before** modifying `role.yaml`.
     - Re-run tool and denied-path ceiling checks against `organisation_ceiling()` (excluding `role_id` itself because drafts are non-selectable) and raise `DraftError` if tampered since install.
     - Replace only the top-level YAML `status:` key (using `raw["status"] = "approved"`, optional `approved_by`/`approved_at` UTC ISO timestamp when `approved_by` is supplied, and safe YAML/regex replacement anchored to column 0 before the first nested block rather than rewriting every line starting with `status:`).
  3. In `orchestrator/main.py` (`api_roles_approve`, ~line 1213), pass `approved_by=principal.username` to `foundry.approve_bundle(body.role_id, approved_by=principal.username)` and include `approved_by` in the `audit.log(...)` call.
- **Depends on:** `T1.1`
- **Verify:** `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; python -m pytest tests/test_foundry.py -q --tb=short`
- **Done criteria:** Existing 20 Foundry tests pass; `reads: ["**"]` raises `DraftError`; `approve_bundle` refuses tampered drafts exceeding org ceiling and updates only top-level `status:`.

### Task `T2.5` — Replace hardcoded `"verified": True` in `orchestrator/tools/gen_docs.py` with honest SHA-256 provenance and fix generator bugs
- **Files:** `orchestrator/tools/gen_docs.py`
- **Action:**
  1. Move `import json`, `import hashlib`, `import uuid`, and `from openpyxl.utils import get_column_letter` to top-level imports (remove 3 inline `import json` lines).
  2. Add helper `_write_provenance(out: Path, metadata: dict, *, actor: str = "", run_id: str = "", template_used: str = "none") -> Path` that computes `sha256` by streaming `out` in 64 KiB chunks, sets `"verification_status": "unverified_draft"` (never `"verified": True`), includes `"timestamp"` (UTC ISO), `"sha256"`, `"bytes"`, `"template_used"`, `"actor"`, `"run_id"`, `"source": "Sovereign AI Workbench"`, and writes via `encoding="utf-8"`.
  3. In `approval_note()`: record `template_used` (`"mrpl_approval_template.docx"` vs `"fallback_generated"`), guard `if p.style is not None and p.style.font is not None:`, and name output with UTC timestamp + 6-hex UUID suffix (`approval_note_{dt.datetime.now(dt.timezone.utc):%Y%m%d_%H%M%S}_{uuid.uuid4().hex[:6]}.docx`).
  4. In `excel_table()`: neutralize formula injection on string cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` by prefixing `'`; use `get_column_letter(len(headers))` when `headers` is non-empty instead of `chr(ord("A") + len(headers) - 1)`; only emit `=SUM(...)` when the last column values are numeric (`int`/`float`, not `bool`).
  5. In `ppt_outline()`: guard `if len(slide.placeholders) > 1:` before writing `placeholders[1].text`.
  6. Update `_output_path(filename: str, suffix: str, subfolder: str = "") -> Path` signature ready for `T3.1` (default `""` preserves existing callers).
- **Depends on:** None
- **Verify:** `python -c "from pathlib import Path; s = Path('orchestrator/tools/gen_docs.py').read_text(encoding='utf-8'); assert '\"verified\": True' not in s and 'unverified_draft' in s and 'get_column_letter' in s; print('ok')"`
- **Done criteria:** Zero occurrences of `"verified": True` in `gen_docs.py`; all 3 sidecars written in UTF-8 with real SHA-256 digest and `verification_status: "unverified_draft"`.

### Task `T2.6` — Make `LAYA_REQUIRED` fail closed in `orchestrator/router/laya_engine.py` and expose `LAYA_REVISION` pin metadata
- **Files:** `orchestrator/router/laya_engine.py`, `orchestrator/config.py`
- **Action:**
  1. In `orchestrator/config.py` (under `# --- decision engines ---`), add `LAYA_REVISION = os.getenv("LAYA_REVISION", "reviewed").strip()` and `LAYA_SHA256_DIGESTS = os.getenv("LAYA_SHA256_DIGESTS", "").strip()` (documenting that `laya==0.3.21` natively reads both env vars in `laya/revisions.py`). Note `HF_HUB_OFFLINE` guidance in comments.
  2. In `orchestrator/router/laya_engine.py:93-107`:
     - When `not config.LAYA_ENABLED`: return `None` (intentional opt-out).
     - When `LayaRouter is None`: if `config.LAYA_REQUIRED` is `True`, raise `RuntimeError(_detail or "LAYA_ENABLED=1 but laya package is not installed")`; otherwise return `None`.
     - Inside `except Exception as exc:` during `LayaRouter()` init or `_router.predict(...)`: record `_state = "degraded"` and `_detail = ...`; if `config.LAYA_REQUIRED` is `True`, raise `RuntimeError(_detail) from exc` instead of silently returning `None`.
  3. Include `"revision": config.LAYA_REVISION` and `"offline_mode": os.getenv("HF_HUB_OFFLINE", "0") == "1"` in `status()`.
  4. Verify `api_chat()` and `_run_stream()` catch `RuntimeError` cleanly and emit `503 ROUTER_UNAVAILABLE` / NDJSON `RUN_FAILED` without falling back to `KeywordClassifier`.
- **Depends on:** `T2.1`
- **Verify:** `$env:LAYA_ENABLED="1"; $env:USE_LLM_JUDGE="0"; python -m pytest tests/test_router.py -q --tb=short`
- **Done criteria:** `test_router.py` passes; with `LAYA_REQUIRED=True` and missing/failing `LayaRouter`, `laya_engine.classify()` raises `RuntimeError` rather than returning `None`.

### Task `T2.7` — Input validation, locking, OCR confinement, KB policy scoping, SSH option hardening, and auth DoS fixes
- **Files:** `orchestrator/main.py`, `orchestrator/tools/ocr_vision.py`, `orchestrator/tools/kb_search.py`, `orchestrator/system.py`, `orchestrator/security.py`
- **Action:**
  1. `orchestrator/main.py`: Add Pydantic models `TaskCreate(title: str = Field(min_length=1, max_length=200), status: str = Field(default="open", max_length=32), role_id: str = Field(default="", max_length=80), notes: str = Field(default="", max_length=2000))` and `FolderCreate(name: str = Field(min_length=1, max_length=80))`. Guard `api_tasks_post` with module `threading.Lock()` + `audit._FileLock` on `tasks.yaml.lock`, generate `f"task_{uuid.uuid4().hex[:12]}"`, and write atomically via `NamedTemporaryFile` + `os.replace()`. Replace raw `body: dict` in `api_create_output_folder` (`line 699`) with `FolderCreate`.
  2. `orchestrator/tools/ocr_vision.py`: (a) At line 81, escape bare filename via `glob.escape(rel.name)` and verify `match.resolve().relative_to(config.UPLOADS.resolve())` and `not _is_link_or_junction(match)`. (b) At line 168, create per-call `tempfile.TemporaryDirectory(dir=scratch)` for band tiles so concurrent calls cannot collide. (c) When `cross_model=True` and only 1 vision model is approved, run the second confirm pass on `models[0]` at `temperature=0.4` instead of skipping it. (d) When registry loading fails in `_vision_models()`, return an explicit error message instead of hardcoding `["qwen3-vl:4b-instruct"]`.
  3. `orchestrator/tools/kb_search.py`: Cache initial `okf.search(query, top_k=10)` result (eliminate duplicate call at line 81); guard `int(top_k)` with `try/except ValueError` falling back to `5`; accept optional `policy=None` in `kb_search()` and filter `_raw_lane` hits with `policy.path_decision(source)` when `policy` is supplied (wired from `agent/loop.py` in `T3.9`).
  4. `orchestrator/system.py`: In `_ssh_prefix()` (lines 168-203), validate `user` (`^[A-Za-z0-9._-]+$`) and `host` (RFC hostname/IPv4 regex or bracketed IPv6 `^\[[0-9a-fA-F:]+\]$`), reject invalid/out-of-range (`1..65535`) ports explicitly instead of silently ignoring, support `SWB_SSH_KNOWN_HOSTS` (when set, use `StrictHostKeyChecking=yes` + `-o UserKnownHostsFile=<path>`), and insert `"--"` end-of-options separator immediately before the destination target.
  5. `orchestrator/security.py`: Prune expired entries from `_login_failures` when inserting new keys (bounded map size); wrap `PASSWORD_HASHER.hash(password)` in `create_admin()` inside `_HASH_SLOTS`; keep `require_admin` in `orchestrator/main.py` as single source raising `ApiError(403, "ADMIN_REQUIRED", ...)` or change `security.require_admin` to accept an optional error factory so the duplicate definition is eliminated (import directly in `main.py`).
- **Depends on:** `T1.2`, `T1.3`, `T2.3`
- **Verify:** `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; python -m pytest tests/test_inference_host.py tests/test_api_security.py tests/test_workbench_api.py -q --tb=short`
- **Done criteria:** Zero raw `body: dict` parameters remain on `/api/tasks` or `/api/output-folders`; `ocr_vision.py` uses `glob.escape` and `TemporaryDirectory`; `kb_search` accepts `policy` and filters denied hits; `_ssh_prefix()` inserts `--` and rejects `-oProxyCommand=x` and port `99999`; `security._login_failures` prunes stale entries.

### Task `T2.8` — Fix `monitor/setup-firewall.sh` egress direction & bridge discovery, `gpu-host/start-pod.sh` full egress block, and `gpu-host/tunnel.ps1` `$Host` bug
- **Files:** `monitor/setup-firewall.sh`, `gpu-host/start-pod.sh`, `gpu-host/tunnel.ps1`
- **Action:**
  1. In `monitor/setup-firewall.sh`: replace hardcoded `BRIDGE="${1:-br-sovereign_workbench-airlock}"` with dynamic lookup:
     ```bash
     NET_NAME="${1:-sovereign-workbench_airlock}"
     NET_ID="$(docker network inspect "$NET_NAME" -f '{{.Id}}')"
     BRIDGE="br-${NET_ID:0:12}"
     ```
     Change lines 20-21 from `-o "$BRIDGE"` to `-i "$BRIDGE"` (container egress direction). Add check verifying `ip link show "$BRIDGE"` exists before applying rules.
  2. In `gpu-host/start-pod.sh` line 115: replace single-port `sudo iptables -A OUTPUT -p tcp --dport 443 -j DROP` with complete non-loopback egress drop snippet allowing only `lo` and `ESTABLISHED,RELATED` SSH traffic (explicitly dropping DNS port 53, HTTP port 80, HTTPS port 443, and all other outbound traffic). Also update line 108 hint from `-Host <pod-host>` to `-RemoteHost <pod-host>`.
  3. In `gpu-host/tunnel.ps1` line 24: rename `[string]$Host` (shadows PowerShell read-only `$Host`) to `[Alias("HostName")][string]$RemoteHost` and add `-o BatchMode=yes -o ExitOnForwardFailure=yes` flags plus pinned known-hosts comment.
- **Depends on:** None
- **Verify:** `Get-Command bash -ErrorAction SilentlyContinue | ForEach-Object { bash -n monitor/setup-firewall.sh; bash -n gpu-host/start-pod.sh } ; Select-String -Path "monitor\setup-firewall.sh" -Pattern '-i "\$BRIDGE"' -Quiet ; Select-String -Path "gpu-host\tunnel.ps1" -Pattern '\[string\]\$RemoteHost' -Quiet`
- **Done criteria:** `setup-firewall.sh` uses dynamic `docker network inspect` + `-i "$BRIDGE"`; `start-pod.sh` drops all non-loopback egress (not only `--dport 443`); `tunnel.ps1` no longer shadows `$Host`; both `.sh` scripts pass `bash -n` (when bash is available) and PowerShell parses `tunnel.ps1` with `[System.Management.Automation.Language.Parser]::ParseFile`.

### Task `T2.9` — Remove demo-appended `llama3:8b` from `models/registry.yaml` and align license policy
- **Files:** `models/registry.yaml`, `orchestrator/main.py` (confirm line 382 note matches)
- **Action:**
  1. Remove lines 202-214 (`llama3:8b`, `license: Llama-3`, `notes: Demo appended model.`) from `models/registry.yaml` and normalize trailing newline/line endings consistently with the rest of `models/registry.yaml`.
  2. Confirm every `status: approved` entry in `models/registry.yaml` carries `Apache-2.0` or `MIT` (matching header line 30 and `orchestrator/main.py:382`).
- **Depends on:** None
- **Verify:** `python -c "import yaml; from pathlib import Path; d = yaml.safe_load(Path('models/registry.yaml').read_text(encoding='utf-8')); ids = [m['id'] for m in d['registry']]; assert 'llama3:8b' not in ids; approved = {m['license'] for m in d['registry'] if m.get('status')=='approved'}; assert approved <= {'Apache-2.0','MIT'}, approved; print('ok', approved)"`
- **Done criteria:** `llama3:8b` is absent from `models/registry.yaml`; every `approved` model has license in `{"Apache-2.0", "MIT"}`.

### Task `T2.10` — Scrub hardcoded IPs/credentials/personal paths, fix verification scripts, and delete `workspace/artifacts/browser-smoke-state/` auth DB & key
- **Files:** `scripts/start-local.ps1`, `provision_user.py`, `update_user.py`, `demo_driver.js`, `final_comprehensive_jury_verification.js`, `demo/DRIVER_PROMPT.md`, `tests/test_inference_host.py`, `workspace/artifacts/browser-smoke-state/` (delete DB, key, audit files)
- **Action:**
  1. First verify zero test or source files reference `browser-smoke-state` (already confirmed across non-planning files; re-verify during execution). Then delete `workspace/artifacts/browser-smoke-state/auth.sqlite3`, `workspace/artifacts/browser-smoke-state/auth.sqlite3.key`, and `workspace/artifacts/browser-smoke-state/audit.jsonl` (plus remove any nested `workspace/artifacts/browser-smoke-state/workspace/` auth DBs if present). Confirm `workspace/state/` has no unexpected `.key` or populated user DBs.
  2. In `scripts/start-local.ps1`: remove hardcoded `198.13.252.105:55134` and `C:\Users\sansk\.ssh\id_ed25519`; read `$env:SWB_INFERENCE_SSH` and `$env:SWB_SSH_KEY` (or optional `param([string]$RemoteSsh = $env:SWB_INFERENCE_SSH, [string]$SshKey = $env:SWB_SSH_KEY, [switch]$EnableDemoSandbox)`), exiting with a clear usage line only if remote GPU SSH is requested without key path. Default `SANDBOX_MODE="disabled"`.
  3. In `tests/test_inference_host.py:92, 99`: replace `198.13.252.105:55134` with RFC 5737 documentation IP `203.0.113.10:55134`.
  4. In `provision_user.py`: replace hardcoded `demo_user` / `demo_password` and invalid `["reviewer"]` persona with `argparse` + `getpass.getpass()`, enforce the 12-character password minimum matching `SetupRequest`, and default persona to a valid role discovered via `roles.discover_roles()`. Remove `update_user.py` SQLite patch script (or replace with clean CLI flag `--personas` inside `provision_user.py` and delete `update_user.py`).
  5. In `demo_driver.js` and `final_comprehensive_jury_verification.js`: remove hardcoded `demo_password`, read credentials from `process.env.SWB_ADMIN_USER` / `process.env.SWB_ADMIN_PASS`, replace `C:/Users/sansk/.gemini/...` with `process.env.SWB_ARTIFACT_DIR ?? "workspace/artifacts/jury"`, remove all DOM hacks stripping `disabled` / `aria-disabled` from `button[data-action="plan-approve"]`, remove in-place `fs.appendFileSync('models/registry.yaml', ...)` mutation (use a temporary copy if demonstrating dynamic reload), and test real onboarding seal instead of clicking `"Skip for now"`.
  6. In `demo/DRIVER_PROMPT.md`: replace `198.13.252.105:55134`, `C:\Users\sansk\...`, and stale usernames with env-driven placeholders (`<pod-host>:<ssh-port>`, `scripts/start-local.ps1`, admin created at `/api/auth/setup`).
- **Depends on:** `T2.1`, `T2.9`
- **Verify:** `Get-ChildItem -Recurse -File -Include *.py,*.ts,*.js,*.md,*.ps1,*.sh,*.yml,*.yaml | Where-Object { $_.FullName -notmatch '\\(node_modules|\.planning|__pycache__|ui|workspace|\.git)\\' } | Select-String -Pattern "198\.13\.252\.105|demo_password|Users\\sansk|Users/sansk|browser-smoke-state" ; Test-Path "workspace\artifacts\browser-smoke-state\auth.sqlite3" ; Test-Path "workspace\artifacts\browser-smoke-state\auth.sqlite3.key"`
- **Done criteria:** Zero matches for `198.13.252.105`, `demo_password`, `Users\sansk`, or `Users/sansk` outside `.planning/` history notes; both `Test-Path` checks return `False`.

### Task `T2.11` — Add Wave 2 negative security & P0 regression tests
- **Files:** `tests/test_api_security.py`, `tests/test_foundry.py`, `tests/test_agent_loop.py`, `tests/test_workbench_api.py`, `tests/test_gen_docs.py` (new), `tests/test_inference_host.py`
- **Action:**
  1. In `tests/test_api_security.py`: assert default `config.SANDBOX_MODE == "disabled"` when env unset; assert `exec_sandbox._sandbox_env()` strips `SWB_SSH_KEY` and `SSH_AUTH_SOCK`; assert `exec_sandbox._demo_target("../../orchestrator/main.py")` and sibling flattening escapes raise `ValueError`; assert `policy.safe_workspace_relative` rejects a mocked Windows reparse-point (`FILE_ATTRIBUTE_REPARSE_POINT`).
  2. In `tests/test_workbench_api.py`: add tests for `POST /api/setup/seal` (writes atomic JSON + `system.onboarded` audit record), `GET /api/tasks` (works with auth cookie and **without** `X-CSRF-Token`), `POST /api/tasks` (validates Pydantic `TaskCreate`, creates UUID `task_` id, rejects oversized payloads with `422`), `POST /api/chat/plan` edited `steps` actually carried into `agent_run()`, and `system_status` reporting `demo` sandbox as `"fail"`.
  3. In `tests/test_foundry.py`: add tests confirming `reads: ["**"]` is rejected with `DraftError`, and `approve_bundle()` refuses a draft whose YAML was tampered post-install to exceed `organisation_ceiling()`, and only updates top-level `status:`.
  4. In `tests/test_agent_loop.py`: add test confirming `kb_search` filters out denied paths when `policy` is supplied, and `ocr_vision._safe_upload_lookup` escapes glob wildcards (`*.png`).
  5. In `tests/test_inference_host.py`: add test confirming `_ssh_prefix()` inserts `--`, accepts bracketed IPv6, rejects `-oProxyCommand=id`, and rejects invalid port `"abc"`.
  6. Create `tests/test_gen_docs.py`: verify `approval_note()`, `excel_table()` (including formula neutralization `=1+1` -> `'=1+1` and >26 columns using `get_column_letter`), and `ppt_outline()` produce sidecars with valid `sha256`, `verification_status == "unverified_draft"`, and NO `"verified": True` key.
  7. In `tests/test_router.py`: add test confirming `LAYA_REQUIRED=True` with `LayaRouter=None` raises `RuntimeError` (never returns `None`).
- **Depends on:** `T2.2`, `T2.3`, `T2.4`, `T2.5`, `T2.6`, `T2.7`
- **Verify:** `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; $env:SWB_PROFILE="cpu"; python -m pytest tests/test_gen_docs.py tests/test_foundry.py tests/test_api_security.py tests/test_workbench_api.py tests/test_agent_loop.py tests/test_inference_host.py -q --tb=short`
- **Done criteria:** Every new negative security and P0 regression test passes with exit code `0`.

---

## Wave 3 — Product Wiring, P2 Fixes, Test Repairs, Build Alignment & Offline Bundle

### Task `T3.1` — Wire `output_folder` end-to-end (UI -> API -> `PendingRun` -> `agent_run` -> `gen_docs`/`fs_ops` -> `artifacts.py`)
- **Files:** `orchestrator/main.py`, `orchestrator/runs.py`, `orchestrator/agent/loop.py`, `orchestrator/tools/gen_docs.py`, `orchestrator/tools/fs_ops.py`, `orchestrator/artifacts.py`, `frontend/src/api.ts`, `frontend/src/main.ts`
- **Action:**
  1. `orchestrator/main.py`: Add `output_folder: str = ""` to `ChatRequest` and validate non-empty values through `_safe_folder(value)` (rejecting traversal/bad chars with `400 FOLDER_NAME_REJECTED`). Pass `output_folder` into `runs.RUNS.park(...)`, `_run_stream(...)`, and `agent_run(...)`. In `api_chat_plan()`, read `parked.output_folder` (never let approval widen/escape it).
  2. `orchestrator/runs.py`: Add `output_folder: str = ""` field to `PendingRun`.
  3. `orchestrator/agent/loop.py`: Accept `output_folder: str = ""` in `run(...)`; when invoking `gen_approval_note`, `gen_excel`, `gen_ppt`, pass `subfolder=output_folder` (or bind via a per-run tool wrapper so the model cannot redirect outside `output_folder`), and when invoking `fs_ops.write_file` targeting `outputs/...`, scope under `outputs/<output_folder>/...`.
  4. `orchestrator/tools/gen_docs.py`: Wire `subfolder: str = ""` into `_output_path()` (validating with `safe_workspace_relative` and `.relative_to(config.OUTPUTS.resolve())`).
  5. `orchestrator/tools/fs_ops.py`: Return workspace-relative path (`p.relative_to(config.WORKSPACE).as_posix()`) instead of leaking absolute host path in `write_file()` message (`line 22`).
  6. `orchestrator/artifacts.py`: Compute SHA-256 by streaming 64 KiB chunks (optional `(size, mtime_ns)` in-memory cache) instead of `path.read_bytes()`, and scan `config.OUTPUTS.rglob("*")` safely (skipping symlinks/junctions and unsafe filenames, preserving opaque ID contract).
  7. `frontend/src/api.ts` & `frontend/src/main.ts`: Include `output_folder: state.outputFolder` in `api.run()` payload (`main.ts:1562`); only show `"Deliverables will be written to workspace/outputs/${name}/"` toast when the server confirms folder creation (`POST /api/output-folders` returns 2xx) and `state.outputFolder` matches.
- **Depends on:** `T2.5`, `T2.7`
- **Verify:** `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; python -m pytest tests/test_workbench_api.py tests/test_gen_docs.py -q --tb=short` (plus add assertion in `test_workbench_api.py` that `output_folder="../escape"` returns `400 FOLDER_NAME_REJECTED` and valid subfolder places generated deliverable inside `workspace/outputs/<folder>/` and appears in `GET /api/artifacts`)
- **Done criteria:** Deliverables generated with `output_folder="turnaround-2026"` land inside `workspace/outputs/turnaround-2026/` and are downloadable via opaque ID from `GET /api/artifacts`; invalid folder names fail with `400`.

### Task `T3.2` — Bundle frontend P2 state, handler, null-guard, UTF-8 mojibake & blob download fixes
- **Files:** `frontend/src/main.ts`, `frontend/src/views.ts`, `frontend/src/api.ts`
- **Action:**
  1. `frontend/src/main.ts`:
     - In `decidePlan` (`lines 1596-1597`): guard empty-step check with `if (decision === "approve" && steps.length === 0)` so operators can always **deny** a plan even when all checkboxes are unticked, and correct toast copy to `"Select at least one step to approve, or deny the plan."`.
     - Pass `runController.signal` into `api.run()` / `api.decidePlan()` (`line 1620`) so `beforeunload` actually cancels active fetches.
     - Fix Foundry `change` listener (`line 1986`) to check `target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement`.
     - On logout (`lines 1930-1942`): abort active `runController`, reset `wizard`, `conversationId`, `replayId`, `sessionOpen`, `sessionRun`, `attachments`, `roles`, and `outputFolder`.
     - In `deleteConversation`: restore previous `replayId`/`sessionRun` if the `DELETE` API call fails.
     - Guard `drill` (`line 1901`) and `checkpoint` buttons with in-flight disabled state to prevent double-submit races.
     - Clean UTF-8 mojibake characters in `main.ts` (`lines 1025, 1909`).
  2. `frontend/src/views.ts`:
     - Render `#fr-subtitle` input in Foundry form (matching `main.ts:2131` `collectFoundryForm()`).
     - Guard `item.args ?? {}` at `lines 789, 823` so missing args cannot throw `TypeError`.
     - Rename `const vision = lanes?.okf?.available` (`line 1028`) to `okfAvailable` and remove dead ternary `"shield" in ICON_PATHS` (`line 1092`).
     - Replace mojibake glyphs across affected lines (`479, 486, 533, 611, 619, 999, 1149, 1164, 1298`) with clean UTF-8 punctuation/symbols.
  3. `frontend/src/api.ts`:
     - Accept optional `signal?: AbortSignal` on `stream()` / `run()` / `decidePlan()`.
     - In blob download helper (`lines 251-265`), append `link` to `document.body`, click, remove, and call `setTimeout(() => URL.revokeObjectURL(url), 1000)` instead of revoking synchronously.
- **Depends on:** `T1.6`, `T3.1`
- **Verify:** Verified cleanly in `T3.8` (`bun install && bun run check && bun test && bun run build`).
- **Done criteria:** Zero TypeScript errors under strict `tsconfig.json`; `bun test` passes all guards; zero mojibake strings remain in `frontend/src/views.ts` or `frontend/src/main.ts`.

### Task `T3.3` — Update `kb/okf/index.md` to index all 6 curated concept files
- **Files:** `kb/okf/index.md`
- **Action:**
  1. Add rows for `[corrosion-rate-limits.md](corrosion-rate-limits.md)` and `[pid-review-checklist.md](pid-review-checklist.md)` (reading their YAML frontmatter titles/owners first so labels match verbatim).
  2. Update prose on line 21 from `"loads all four files"` to `"loads all six files"` and increment `revision: "2"`, `updated: "2026-12-23"`.
- **Depends on:** None
- **Verify:** `python -c "from pathlib import Path; okf = {p.name for p in Path('kb/okf').glob('*.md') if p.name != 'index.md'}; idx = Path('kb/okf/index.md').read_text(encoding='utf-8'); missing = [n for n in okf if n not in idx]; assert not missing, missing; print('all indexed:', sorted(okf))"`
- **Done criteria:** Output confirms all 6 `.md` concept files are linked in `kb/okf/index.md`.

### Task `T3.4` — Align `scripts/build.ts` with `scripts/dev.ts` (`frontend/dist/index.html` + assets + sourcemap flag)
- **Files:** `scripts/build.ts`, `scripts/dev.ts`
- **Action:**
  1. In `scripts/build.ts`:
     - Only emit linked sourcemap when `Bun.env.SWB_SOURCEMAP === "1"` (in default/release builds set `sourcemap: "none"` and remove stale `ui/js/app.js.map` so 658.6 KB source maps are not served statically at `/js/app.js.map`).
     - Copy `ui/assets/` (if present) into `frontend/dist/assets/`.
     - Write `frontend/dist/index.html` rewriting `/css/style.css` -> `/css/app.css?v=${fingerprint(cssBytes)}` and `/js/app.js` -> `/js/app.js?v=${fingerprint(jsBytes)}` so `scripts/dev.ts` serves a complete working app out of `frontend/dist/`.
  2. In `scripts/dev.ts`: enforce strict path boundary using `path.sep` (`safe === dist || safe.startsWith(dist + sep)`) instead of string-prefix replacement.
- **Depends on:** `T3.2`
- **Verify:** `bun run build ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; Test-Path "frontend\dist\index.html" ; Test-Path "ui\index.html"`
- **Done criteria:** Both `frontend/dist/index.html` and `ui/index.html` exist after `bun run build`; `frontend/dist/index.html` points to `/css/app.css?v=...` and `/js/app.js?v=...`; default build omits `ui/js/app.js.map`.

### Task `T3.5` — Pin `laya==0.3.21` and HF revision in `requirements-routing.txt` and fix `scripts/build_offline_bundle.sh`
- **Files:** `orchestrator/requirements-routing.txt`, `scripts/build_offline_bundle.sh`
- **Action:**
  1. In `orchestrator/requirements-routing.txt`: change `laya>=0.1` to `laya==0.3.21` and document `HF_HUB_OFFLINE=1`, `LAYA_REVISION=reviewed`, and pinned commit `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851` (plus clarify that `NandhaKishorM/laya` is the GitHub repo while `convaiinnovations/laya` is the Hugging Face model repo).
  2. In `scripts/build_offline_bundle.sh`:
     - Copy `orchestrator/requirements.txt` and `orchestrator/requirements-routing.txt` directly into `$BUNDLE_DIR/` (fixing the broken `../orchestrator/requirements.txt` relative path inside `install_offline.sh`).
     - Pin `snapshot_download('convaiinnovations/laya', revision='55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851')` (excluding older cached snapshots like `ed6524f5...`).
     - Download `pip download -r orchestrator/requirements-routing.txt -d "$BUNDLE_DIR/pip_packages"` (single source of truth instead of duplicating `laya==0.3.21`).
     - In generated `install_offline.sh`: install from `./requirements.txt` and `./requirements-routing.txt` with `--no-index --find-links=pip_packages`, export `HF_HUB_OFFLINE=1` and `LAYA_REVISION=reviewed`, and print a verification reminder for `docker save` / Ollama weights.
- **Depends on:** `T2.6`
- **Verify:** `Get-Command bash -ErrorAction SilentlyContinue | ForEach-Object { bash -n scripts/build_offline_bundle.sh } ; Select-String -Path "orchestrator\requirements-routing.txt" -Pattern "laya==0.3.21" -Quiet ; Select-String -Path "scripts\build_offline_bundle.sh" -Pattern "55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851" -Quiet`
- **Done criteria:** Both files pin `laya==0.3.21`; `build_offline_bundle.sh` pins HF revision `55cf4c4e...`, sets `HF_HUB_OFFLINE=1`, bundles requirements inside `$BUNDLE_DIR/`, and passes `bash -n`.

### Task `T3.6` — Fix `tests/test_repo_integrity.py` (`.planning` in `SKIP_DIRS`, broaden import & license checks)
- **Files:** `tests/test_repo_integrity.py`
- **Action:**
  1. Add `".planning"` to `SKIP_DIRS` (lines 22-23) with a short comment noting that internal planning history documents reference relative research notes and future venue checklists.
  2. Broaden the third-party import map in `test_no_third_party_import_without_a_declaration` to also cover `openpyxl`, `uvicorn`, `pydantic`, `starlette`, `laya`, and `fitz` (declaring `fitz` as optional/not-required if Pillow is present, and keeping `laya` satisfied by `requirements-routing.txt`).
  3. Tighten `test_registry_parses_and_matches_the_approved_policy` so every entry with `status == "approved"` has `license` in `{"Apache-2.0", "MIT"}` (catching any future demo-appended `Llama-3` entry automatically).
- **Depends on:** `T2.9`
- **Verify:** `python -m pytest tests/test_repo_integrity.py -q --tb=short`
- **Done criteria:** All 5 integrity tests pass with exit code `0` (zero dangling doc references in product/repo files).

### Task `T3.7` — Add `tests/conftest.py` Laya/Judge isolation & repair `test_router.py`, `test_api_security.py`, `test_conversations_and_tokens.py`, `requirements-dev.txt`
- **Files:** `tests/conftest.py` (new), `tests/test_router.py`, `tests/test_api_security.py`, `tests/test_conversations_and_tokens.py`, `orchestrator/requirements-dev.txt`
- **Action:**
  1. Create `tests/conftest.py` with an `autouse=True` fixture that saves and restores `config.LAYA_ENABLED`, `config.LAYA_REQUIRED`, `config.USE_LLM_JUDGE`, `config.VRAM_BUDGET_GB`, `laya_engine._router`, `laya_engine._state`, and `laya_engine._detail`, defaulting `LAYA_ENABLED=False`, `LAYA_REQUIRED=False`, and `USE_LLM_JUDGE=False` for every test (tests explicitly testing Laya override locally via `patch.object`). Also note pytest collection keeps `test_router.py` fast in default env without hanging 380 s on Hugging Face downloads.
  2. In `tests/test_router.py:67`: fix typo `config.VRAM_BUDGET = 8` -> `config.VRAM_BUDGET_GB = 8`, and tighten line 70 assertion from `assert d.model == "qwen3:8b" or "budget" in d.reason` to `assert d.model == "qwen3:8b"`.
  3. In `tests/test_api_security.py`: remove the shadowed duplicate `test_first_run_auth_csrf_and_single_admin` at lines 65-80 (keeping the superset definition at line 193 that also verifies logout + CSRF).
  4. In `tests/test_conversations_and_tokens.py`: move `test_candidate_models_are_deduplicated` (line 372) into `TokenInfoTests` and move `if __name__ == "__main__": unittest.main()` (line 369) to the very bottom of the file so all 6 classes execute under direct script invocation AND pytest collects the rescued test.
  5. In `orchestrator/requirements-dev.txt`: update stale comment referencing `"two of the four suites"` to `"eight Python test files under tests/"`.
- **Depends on:** `T2.11`
- **Verify:** `python -m pytest tests --collect-only -q | Select-String "tests collected" ; python -m pytest tests/test_router.py tests/test_api_security.py tests/test_conversations_and_tokens.py -q --tb=short`
- **Done criteria:** Rescued `test_candidate_models_are_deduplicated` is collected; duplicate method removed; `test_vram_budget_forces_small_model` actually sets `VRAM_BUDGET_GB = 8`; all tests pass in default env without loading `convaiinnovations/laya`.

### Task `T3.8` — Fix remaining small P2 backend reliability defects (`conversations.py`, `llm.py`, `agent/loop.py`, `kb/ingest.py`, `hardware.py`, `system.py`)
- **Files:** `orchestrator/conversations.py`, `orchestrator/llm.py`, `orchestrator/agent/loop.py`, `kb/ingest.py`, `orchestrator/hardware.py`, `orchestrator/system.py`
- **Action:**
  1. `orchestrator/conversations.py`: sort with `float(row.get("updated_at") or 0.0)` (line 100), add per-user lock + unique `NamedTemporaryFile` + `os.replace()` (line 132), and allowlist/cap nested event & attachment dict keys (lines 194-198).
  2. `orchestrator/llm.py`: derive vision MIME type in `chat_vision()` via `mimetypes.guess_type(str(image_path))[0]` with extension-map fallback (`{".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".tif": "image/tiff", ".tiff": "image/tiff", ".bmp": "image/bmp"}`).
  3. `orchestrator/agent/loop.py`: replace greedy `r"\{.*\}"` in `_extract_json()` with `json.JSONDecoder().raw_decode` scanning fenced JSON blocks first; explicitly log parse failures to audit; pass `policy=policy` into `kb_search()` call.
  4. `kb/ingest.py`: store repo/root-relative `source` paths instead of bare `f.name`, validate `folder` is inside `config.REPO_ROOT`, and update stale `bge-m3` TODO comments to `qwen3-embedding:0.6b`.
  5. `orchestrator/hardware.py`: skip header/blank lines when parsing `wmic /format:csv` (`line 365`), remove duplicate `"not in models/registry.yaml"` warning (`line 1436`), and align `context_block` pool note (`line 1143`).
  6. `orchestrator/system.py`: cache SSH probe errors alongside results so `gpu_inference_error()` does not trigger two redundant SSH calls per failure; combine `nvidia-smi` banner + CSV into one command.
- **Depends on:** `T2.7`, `T3.1`
- **Verify:** `python -m pytest tests/test_conversations_and_tokens.py tests/test_agent_loop.py tests/test_inference_host.py -q --tb=short`
- **Done criteria:** Targeted suites pass; `chat_vision()` emits `data:image/jpeg;base64,` for `.jpg`; `conversations.list_conversations()` handles mixed `None`/`float` timestamps without `TypeError`.

### Task `T3.9` — Install frontend dependencies, isolate project `.venv` guidance, and execute full green verification gate
- **Files:** `bun.lock` (if updated by `bun install`), `ui/` (via `bun run build`), `frontend/dist/`
- **Action:**
  1. Run `bun install`, `bun run check`, `bun test`, and `bun run build`.
  2. Run `python -m pytest tests -q --tb=short` under **default env** (verifying `tests/conftest.py` eliminates the 379 s Laya hang) AND under explicit `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; $env:SWB_PROFILE="cpu"`.
  3. Record exact test counts and elapsed runtime for Wave 4 doc reconciliation (`T4.2`). (Note: do **not** modify `AppData\Local\hermes\hermes-agent\venv\`; clean project `.venv` setup steps go into `docs/venue-airgap-proof.md` in `T4.3`.)
- **Depends on:** `T3.1`, `T3.2`, `T3.3`, `T3.4`, `T3.5`, `T3.6`, `T3.7`, `T3.8`
- **Verify:** `bun install ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; bun run check ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; bun test ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; bun run build ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; python -m pytest tests -q --tb=short ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; $env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; $env:SWB_PROFILE="cpu"; python -m pytest tests -q --tb=short`
- **Done criteria:** Every single command exits `0`: `tsc --noEmit` reports 0 errors, `bun test` reports 23 pass / 0 fail, `bun run build` writes `ui/index.html` and `frontend/dist/index.html`, and both `pytest` runs report `0 failed` in under 60 s each.

---

## Wave 4 — Doc Reconciliation, Eval Harness, Venue Runbook & Git Baseline

### Task `T4.1` — Create offline `eval/` harness (`eval/prompts.jsonl`, updated `scripts/routing_eval.py`, `eval/report.md`)
- **Files:** `eval/prompts.jsonl` (new), `scripts/routing_eval.py`, `eval/report.md` (generated)
- **Action:**
  1. Create `eval/prompts.jsonl` with 24 labelled offline prompts (3 per canonical task class: `code`, `doc_summary`, `rag_qa`, `vision_doc`, `data_analysis`, `calculation`, `draft_deliverable`, `conversation`), each carrying `{"id", "prompt", "expected_task_class", "expected_role_hint", "attachments"}`.
  2. Update `scripts/routing_eval.py` to load `eval/prompts.jsonl` (keeping `TASK_TO_ROLE` mapping), force offline keyword mode by default (`--mode keyword|auto|laya`), emit a confusion matrix + per-class precision/recall + overall accuracy + honest mode banner in `eval/report.md`, and print zero silent errors.
  3. Run `python scripts/routing_eval.py --mode keyword` and confirm `eval/report.md` is created cleanly.
- **Depends on:** `T1.7`, `T3.9`
- **Verify:** `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; python scripts/routing_eval.py --mode keyword ; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } ; Test-Path "eval\report.md"`
- **Done criteria:** `eval/prompts.jsonl` has 24 rows spanning all 8 task classes; `eval/report.md` exists with confusion matrix, per-class metrics, and explicit `"Mode: keyword (offline deterministic)"` disclosure.

### Task `T4.2` — Reconcile stale docs with verified Phase 03 facts
- **Files:** `../MASTER_README.md`, `../MEMORY.md`, `../SOURCE_MANIFEST.md`, `.planning/STATE.md`, `.planning/phases/02-readiness-completion/COMPLETION.md`, `.planning/codebase/CONCERNS.md`
- **Action:**
  1. `../MASTER_README.md`: update `31` -> `34` modules, `21` -> `40` routes, `77` -> exact collected pytest count from `T3.9` (plus Bun test count), change Role Compiler from `NOT BUILT` to `BUILT (orchestrator/foundry.py + 4 API routes + tests/test_foundry.py)`, update `SANDBOX_MODE` default documentation to `disabled`, and note `llama3:8b` removal.
  2. `../MEMORY.md`: update `144/144` pytest figure to exact `T3.9` collected/passed count, update workspace path to `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\sovereign-workbench`, and record Phase 03 `tests/conftest.py` isolation note.
  3. `../SOURCE_MANIFEST.md`: record deletion of `workspace/artifacts/browser-smoke-state/auth.sqlite3*` + `audit.jsonl`, note `workspace/state/` empty on clean baseline, and reflect clean git baseline created in `T4.4`.
  4. `.planning/STATE.md`: replace stale RunPod IP (`198.13.252.105:55134`), replace `486` with `500` audit records (`audit.verify()` verified), update folder path to `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\sovereign-workbench`, set status to `Phase 03 COMPLETE (pending Phase 04 Linux Air-Gap Venue Proof)`, and insert actual `git rev-parse --short HEAD` commit hash after `T4.4`.
  5. `.planning/phases/02-readiness-completion/COMPLETION.md`: append a dated `Reconciliation Addendum (2026-12-23)` disclosing the actual 500 audit records, that `final_comprehensive_jury_verification.js` clicked "Skip for now" and force-enabled `plan-approve`, that `demo_driver.js` appended `llama3:8b`, and that Linux Docker/air-gap proofs remain pending Phase 04.
  6. `.planning/codebase/CONCERNS.md`: annotate every resolved P0/P1/P2 item with its Phase 03 Task ID (`T1.x`–`T3.x`) and keep P2-15 monolith refactor + Linux venue proofs clearly marked open.
- **Depends on:** `T3.9`, `T4.1`
- **Verify:** `python -m pytest tests/test_repo_integrity.py -q --tb=short`
- **Done criteria:** All 5 integrity checks pass; grep across `MASTER_README.md`, `STATE.md`, `MEMORY.md` shows zero stale counts (`486`, `0167c34`, `198.13.252.105`, `"NOT BUILT"` for Role Compiler).

### Task `T4.3` — Author Linux air-gapped venue proof runbook (`docs/venue-airgap-proof.md`)
- **Files:** `docs/venue-airgap-proof.md` (new)
- **Action:**
  1. Write concrete, copy-pasteable verification procedures — each explicitly tagged **`status: pending_venue_execution`** (never claimed verified on Windows) — covering:
     - **Clean Python `.venv` setup** (`python -m venv .venv`, `pip install -r orchestrator/requirements.txt -r orchestrator/requirements-dev.txt`, optional `-r orchestrator/requirements-routing.txt` for Laya/GPU lane — replacing `hermes-agent\venv`).
     - **Docker sandbox proof (`swb-sandbox:latest`):** build command for `sandbox/Dockerfile` (noting pinned version checklist), run with `SANDBOX_MODE=docker`, run negative probes verifying (a) `socket.create_connection(("1.1.1.1", 443), 2)` fails (`--network none`), (b) write to `/etc/test` fails (`--read-only`), (c) host `/etc/shadow` & `workspace/state/auth.sqlite3` unreadable, (d) real `pytest` passes inside `outputs/`.
     - **`iptables` + `tcpdump` egress witness proof:** execute fixed `sudo bash monitor/setup-firewall.sh` (dynamic bridge + `-i "$BRIDGE"`), capture `sudo tcpdump -i "$BRIDGE" -nn 'not net 172.16.0.0/12 and not net 10.0.0.0/8 and not net 192.168.0.0/16' -w /tmp/egress_proof.pcap`, watch `sudo dmesg -w | grep SWB_BLOCKED_EGRESS`, trigger `POST /api/sovereignty/drill`, archive SHA-256 of pcap + kernel log snippet; also include single-host/GPU-pod full non-loopback `OUTPUT` drop check from `gpu-host/start-pod.sh`.
     - **Offline Laya staging check:** verify `convaiinnovations/laya` pinned revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851` (exclude stale snapshot `ed6524f5...`), export `HF_HUB_OFFLINE=1` + `LAYA_REVISION=reviewed` (and optional `LAYA_SHA256_DIGESTS`), run `python scripts/test_laya_engine.py` offline confirming `status()["state"] == "active"`, inspect top-level checkpoint `config.json` for `choice:6-10` value inside `[0.5, 5.0]`, and document upstream `choice:11+=0.10058 -> 0.5` clamping in `laya==0.3.21` (`laya/common.py:504-509`).
     - **Symlink & NTFS junction live proof:** POSIX `ln -s` probe on Linux AND Windows `mklink /J` probe verifying `policy.safe_workspace_relative()` rejects escapes on real filesystems.
     - **PS 26117 official PDF re-check:** manual checklist to verify deck wording directly against official `sih.gov.in` PS 26117 PDF.
- **Depends on:** `T2.8`, `T3.5`
- **Verify:** `Test-Path "docs\venue-airgap-proof.md" ; Select-String -Path "docs\venue-airgap-proof.md" -Pattern "pending_venue_execution" | Measure-Object | Select-Object -ExpandProperty Count`
- **Done criteria:** File exists, covers all 6 venue checks with exact commands, and marks every unexecuted control `pending_venue_execution`.

### Task `T4.4` — Initialize clean `git` baseline in `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\` and stamp commit SHA in `STATE.md`
- **Files:** `../.gitignore` (new), `../.git/` (new), `.planning/STATE.md` (stamp real commit SHA)
- **Action:**
  1. Create `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\.gitignore` covering:
     `sovereign-workbench/workspace/state/`, `sovereign-workbench/workspace/uploads/`, `sovereign-workbench/workspace/outputs/`, `sovereign-workbench/workspace/artifacts/`, `sovereign-workbench/logs/`, `sovereign-workbench/kb/store.jsonl`, `sovereign-workbench/frontend/dist/`, `sovereign-workbench/node_modules/`, `sovereign-workbench/.chrome-smoke/`, `sovereign-workbench/workspace/.chrome-smoke/`, `sovereign-workbench/offline_bundle/`, `*.sqlite3`, `*.sqlite3.key`, `*.key`, `*.gguf`, `*.tar.gz`, `*.bak`, `*.log`, `.venv/`, `__pycache__/`, `.pytest_cache/`, `*.pyc`.
  2. Run `git init` in `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\`, inspect `git status --short` to verify zero `.sqlite3`, `.key`, `node_modules`, `workspace/state/`, `browser-smoke-state/`, or `offline_bundle/` files are staged.
  3. Stage and commit the clean hardened Phase 03 baseline (`git commit -m "chore(phase-03): consolidate and harden KARKHANA sovereign workbench"`).
  4. Update `.planning/STATE.md` with the real `git rev-parse HEAD` commit SHA and amend or commit `STATE.md` update (`docs(state): record Phase 03 baseline commit`).
- **Depends on:** `T4.2`, `T4.3`
- **Verify:** `git -C "C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench" status --short ; git -C "C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench" ls-files | Select-String -Pattern "auth\.sqlite3|\.key$|browser-smoke-state|node_modules"`
- **Done criteria:** Clean working tree (empty `git status --short`); `ls-files` returns zero matches for `auth.sqlite3`, `.key`, `browser-smoke-state`, or `node_modules`; `.planning/STATE.md` carries the exact baseline commit hash (verified via `git log -2 --oneline`).

---

## Coverage Matrix (Every `CONCERNS.md` & `03-RESEARCH.md` Item -> Task ID)

| Source ID | Summary | Assigned Task | Status After Phase 03 |
|---|---|---|---|
| **P0-1** | `api_setup_seal` missing `datetime`/`timezone` imports | `T1.1` + `T2.11` | Resolved & tested |
| **P0-2** | `api_tasks_get`/`post` missing `yaml`/`datetime`/`timezone` + `None` list crash | `T1.1` + `T2.11` | Resolved & tested |
| **P0-3** | `GET /api/tasks` wrongly guarded by `require_csrf` | `T1.1` + `T2.11` | Resolved & tested |
| **P0-4** | `frontend/src/main.ts` swallows `api.sealSetup()` errors | `T1.5` | Resolved |
| **P0-5** | Role Foundry overlay wraps dialog and closes on inner click | `T1.5` | Resolved |
| **P0-6** | `output_folder` unwired end-to-end / misleading toast | `T3.1` | Resolved end-to-end |
| **P0-7** | `hardware.py` `_windows_cim()` missing `logical_cores` in `empty` | `T1.4` | Resolved & verified |
| **P0-8** | `tokenize.py` `"qwen3:embedding:0.6b"` typo + blocking 240s HTTP in `api_upload` | `T1.2` | Resolved |
| **Research P0** | `_run_stream()` missing `policy=policy` | `T1.1` | Resolved |
| **Research P0** | `api_chat_plan()` discards edited `steps` & uses `bundle.policy` | `T1.1` + `T2.11` | Resolved & tested |
| **Research P0** | `views.ts:732` `sovereignty_witness` typo | `T1.6` | Resolved |
| **Research P0** | `scripts/routing_eval.py` `decision.role_id` schema crash | `T1.7` + `T4.1` | Resolved + `eval/report.md` |
| **P1-1** | `SANDBOX_MODE` defaults to `"demo"` + inaccurate `system.py` status | `T2.1` + `T2.11` | Resolved (fail-closed) |
| **P1-2** | `exec_sandbox.py` spreads full `os.environ` into agent subprocess | `T2.2` + `T2.11` | Resolved |
| **P1-3** | Missing `.relative_to()` / `Path(rel).name` flatten + NTFS junction check | `T2.2`, `T2.3`, `T2.11` | Resolved (+ live test in `T4.3`) |
| **P1-4** | `gen_docs.py` hardcoded `"verified": True` ×3 + missing SHA-256/UTF-8 | `T2.5` + `T2.11` | Resolved & tested |
| **P1-5** | `foundry.py` `_glob_root("**")` ceiling bypass | `T2.4` + `T2.11` | Resolved & tested |
| **P1-6** | `foundry.py` `approve_bundle()` skips ceiling re-check & overwrites all `status:` | `T2.4` + `T2.11` | Resolved & tested |
| **P1-7** | `system.py` SSH target validation / IPv6 / `--` separator / known-hosts | `T2.7` + `T2.11` | Resolved & tested |
| **P1-8** | Raw `body: dict` on `/api/tasks`, `/api/output-folders` + `task_{len+1}` race | `T2.7` + `T2.11` | Resolved & tested |
| **P1-9** | `ocr_vision.py` unescaped glob + shared tile filename collision | `T2.7` + `T2.11` | Resolved & tested |
| **P1-10** | `kb_search.py` raw lane ignores role `reads`/`denied_paths` | `T2.7`, `T3.8`, `T2.11` | Resolved & tested |
| **P1-11** | Hardcoded `demo_user` / `demo_password` in root helper/JS scripts | `T2.10` | Resolved |
| **P1-12** | Hardcoded RunPod IP `198.13.252.105:55134` & `C:\Users\sansk\...` paths | `T2.10` | Resolved |
| **P1-13** | Leftover `browser-smoke-state/auth.sqlite3*` & `audit.jsonl` on disk | `T2.10` + `T4.4` | Deleted & gitignored |
| **P1-14** | `setup-firewall.sh` `-o` vs `-i` & bridge name + `start-pod.sh` `:443`-only drop | `T2.8` + `T4.3` | Fixed (+ live capture Phase 04) |
| **P1-15** | `security.py` unbounded `_login_failures`, `_HASH_SLOTS`, `COOKIE_SECURE` docs | `T2.1`, `T2.7` | Resolved |
| **P1-16** | `demo_driver.js` / jury script strip `disabled` & mutate `registry.yaml` | `T2.10` | Resolved |
| **P1-17** | `laya_engine.py` `LAYA_REQUIRED` returns `None` instead of failing closed | `T2.6` + `T2.11` | Resolved & tested |
| **P1-18** | `models/registry.yaml` demo-appended `llama3:8b` (`license: Llama-3`) | `T2.9` + `T3.6` | Removed & test-guarded |
| **P1-19** | `docker-compose.yml` unpinned images, idle `qdrant`, `roles` mount | `T2.1` + `T4.3` | Profile-gated & documented; digest pinning in Phase 04 |
| **P2-1** | `gen_docs.py` Excel column/formula/UTF-8/`p.style`/UUID filename | `T2.5` + `T2.11` | Resolved & tested |
| **P2-2** | `ocr_vision.py` `fitz` disables Pillow tiling + 1-model second pass + fallback | `T1.3`, `T2.7` | Resolved & tested |
| **P2-3** | `exec_sandbox.py` uncaught Docker `TimeoutExpired` + dead `verify` param | `T2.2` | Resolved |
| **P2-4** | `conversations.py` sorting `TypeError`, locking, unbounded nested dicts | `T3.8` | Resolved |
| **P2-5** | `artifacts.py` full-file RAM SHA-256 + flat-only scan | `T3.1` | Resolved |
| **P2-6** | `llm.py` hardcoded PNG MIME type in `chat_vision()` | `T3.8` | Resolved |
| **P2-7** | `kb_search.py` duplicate OKF call / `int(top_k)` + `kb/ingest.py` `f.name` & `bge-m3` | `T2.7`, `T3.8` | Resolved |
| **P2-8** | `hardware.py` `wmic` header, duplicate warning, `system.py` double SSH | `T3.8` | Resolved |
| **P2-9** | `agent/loop.py` greedy JSON regex + citation-presence disclosure | `T3.8` | Resolved |
| **P2-10** | `main.ts` `decidePlan` deny, `AbortSignal`, foundry listeners, logout reset | `T3.2` | Resolved |
| **P2-11** | `views.ts` `icon("close")`, null-guard `args`, mojibake, dead vars | `T1.6`, `T3.2` | Resolved |
| **P2-12** | `api.ts` synchronous `URL.revokeObjectURL()` | `T3.2` | Resolved |
| **P2-13** | `tunnel.ps1` `$Host` shadow + `build_offline_bundle.sh` pin/path/`HF_HUB_OFFLINE` | `T2.8`, `T3.5` | Resolved |
| **P2-14** | Duplicate `require_admin`, duplicate test, stale `requirements-dev.txt`, idle `qdrant` | `T2.1`, `T2.7`, `T3.7` | Resolved |
| **P2-15** | Monolith split (`main.ts`, `views.ts`, `hardware.py`, `main.py`) & sourcemap | `T3.4` (sourcemap) / **Deferred** (split) | Sourcemap omitted in release; refactor deferred post-Phase 04 per constraint 1 |
| **Research P2** | `kb/okf/index.md` missing 2 of 6 concepts | `T3.3` | Resolved |
| **Research P2** | `scripts/build.ts` vs `scripts/dev.ts` (`frontend/dist/index.html` missing) | `T3.4` | Resolved |
| **Research P2** | `test_repo_integrity.py` `.planning` in `SKIP_DIRS` + broader checks | `T3.6` | Resolved |
| **Research P2** | `tests/conftest.py` Laya isolation + `test_router.py:67` + `test_conversations_and_tokens.py:369` | `T3.7` | Resolved |
| **P3 Docs** | `MASTER_README.md`, `STATE.md`, `MEMORY.md`, `COMPLETION.md`, `SOURCE_MANIFEST.md`, `DRIVER_PROMPT.md`, `CONCERNS.md` | `T2.10`, `T4.2` | Reconciled |
| **P3 Venue** | Docker sandbox, `iptables`+`tcpdump`, Laya offline `HF_HOME`, symlink/junction, PS PDF, `.venv` | `T4.3` | Runbook ready; marked `pending_venue_execution` for Phase 04 |
| **P3 Eval** | Missing `eval/` harness & report | `T4.1` | Resolved (`eval/prompts.jsonl` + `eval/report.md`) |
| **P3 Git** | No `.git/` repo (false `0167c34` claim) | `T4.4` | Clean baseline repo initialized & committed |

---

## Rollback & Risk Notes

1. **No git safety net until `T4.4`:** Because `sovereign-workbench/` currently has **no** `.git/` directory, create a local timestamped backup copy of `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\sovereign-workbench\` (excluding `node_modules` / `workspace`) **before** starting `T1.1`, or run `T4.4` step 1–2 (`git init` pre-Phase-03 snapshot) as an optional safety branch first if rollback granularity per wave is desired.
2. **Wave-1/Wave-2 test break from `SANDBOX_MODE="disabled"` (`T2.1`):** Switching the default to `"disabled"` will intentionally break any existing test or local operator flow that assumed implicit host Python execution without setting `SANDBOX_MODE=demo`. Verify `tests/test_api_security.py` and `tests/test_workbench_api.py` explicitly set `SANDBOX_MODE` when testing demo execution paths, and verify `scripts/start-local.ps1 -EnableDemoSandbox` opt-in wording is clear.
3. **Frontend rebuild drift (`T1.5`, `T1.6`, `T3.1`, `T3.2`, `T3.4`):** Editing `frontend/src/*` without re-running `bun run build` breaks `test_generated_ui_is_current_with_the_frontend_sources`. Never hand-edit `ui/`. Note `bun run check` (`tsc --noEmit`) cannot run until `bun install` runs in `T3.9` (safe to run `bun install` earlier in Wave 1 if immediate type feedback is preferred).
4. **Upstream `laya==0.3.21` temperature warning (`choice:11+=0.10058 -> 0.5`):** Do **not** patch `site-packages/laya` or silence `RuntimeWarning` globally. KARKHANA's 8-class task routing uses bucket `choice:6-10`; confirm `choice:6-10` on the staged root `config.json` during Phase 04 (`T4.3`).
5. **`tests/conftest.py` isolation masking live Laya regressions:** Because `conftest.py` disables `LAYA_ENABLED` by default so `pytest` finishes hermetically without HF downloads, live Laya smoke verification (`python scripts/test_laya_engine.py` with `HF_HUB_OFFLINE=1` + `LAYA_REVISION=reviewed`) stays mandatory in Phase 04 (`T4.3`).
6. **`output_folder` scoping regression risk (`T3.1`):** Ensure `gen_docs._output_path(..., subfolder=...)` and `fs_ops.write_file(...)` cannot write outside `config.OUTPUTS.resolve()` when a malicious folder name or symlink exists; verify `test_workbench_api.py` tests `../escape` rejection (`400 FOLDER_NAME_REJECTED`).
7. **Windows `os.symlink` privilege limitation & NTFS junction test:** Unit tests mock `FILE_ATTRIBUTE_REPARSE_POINT` in `T2.11`, which verifies logic unconditionally on Windows, but **does not** substitute for the real `ln -s` (Linux) and `mklink /J` (Windows) checks in `T4.3`.
8. **Cookie security behind HTTP-only local nginx (`T2.1`):** If an operator deploys Docker Compose over plain LAN HTTP (`http://<lan-ip>:80`) without TLS termination and leaves `COOKIE_SECURE=1`, browser login fails silently. Document `COOKIE_SECURE=0` ONLY for loopback/SSH-tunnelled HTTP and `COOKIE_SECURE=1` behind TLS.
9. **Monolith file edit conflicts:** `orchestrator/main.py` and `frontend/src/main.ts` are touched in Waves 1, 2, and 3. Execute tasks modifying the same file strictly sequentially in listed order (`T1.1 -> T1.2 -> T2.1 -> T2.4 -> T2.7 -> T3.1`), while independent tasks within a wave (`T1.3`, `T1.4`, `T1.7`, `T2.3`, `T2.5`, `T2.8`, `T2.9`, `T3.3`, `T3.5`, `T3.6`) may run in parallel.
10. **Rollback per wave:** If any wave verification gate fails, revert only the files listed under that failing task (via backup diff or wave commit once git is active), re-run the failing task's `Verify` command, and do **not** advance to the next wave until the exit gate is `0`.
