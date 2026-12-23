# Testing Strategy & Suite Catalog

Verified against the repository state on `2026-12-23`. Workspace root: `sovereign-workbench`.
All counts below were verified by regex scanning, `pytest --collect-only`, and live execution of `pytest` and `bun test`.

---

## 1. Test Frameworks & Entry Points

- **Python**: `pytest>=8.0` declared in `orchestrator/requirements-dev.txt`.
  - **Use `python -m pytest tests -q`, NOT `python -m unittest discover`.** As `orchestrator/requirements-dev.txt` warns, `unittest discover` silently skips bare module-level test functions in `tests/test_router.py`, `tests/test_agent_loop.py`, and `tests/test_repo_integrity.py` and still reports `OK`.
  - Note: `orchestrator/requirements-dev.txt` contains a stale comment referencing "two of the four suites"; there are now **8** Python test files under `tests/`.
  - **Environment trap (`LAYA_ENABLED`)**: When the optional `laya` package is installed in the host venv (it **is** installed in this checkout), default `LAYA_ENABLED=auto` causes unmocked `route()` calls in `tests/test_agent_loop.py` to invoke `LayaRouter()` and hang on model load/download. Run pytest with `LAYA_ENABLED=0` (and `USE_LLM_JUDGE=0` for hermetic speed).
- **Frontend (TypeScript)**: `bun:test` (`bun test`) covering `tests/frontend/domain.test.ts`.
- **Type check**: `bun run check` (`tsc --noEmit`), configured by `tsconfig.json` to include `frontend/src/**/*.ts`, `scripts/**/*.ts`, and `tests/frontend/**/*.ts`.
- **No CI/CD runner config** or coverage configuration (`pytest-cov`, `c8`) exists in this repo.

---

## 2. Full Automated Test Suite Catalog

| File | Framework / Style | Lines | Raw `def test_` / `test(` | Collected / Executed | Breakdown & Notes |
|------|-------------------|-------|---------------------------|----------------------|-------------------|
| `tests/test_agent_loop.py` | Bare functions (`__main__` runner) | 335 | 27 | 27 | NEW-T3 pre-flight validator (12), OKF curated lane (7), NEW-T1/T2 read verifier & OCR confinement (8) |
| `tests/test_api_security.py` | `unittest.TestCase` (`ApiSecurityTests`) | 309 | **9** | **8** | `test_first_run_auth_csrf_and_single_admin` is **duplicated** at L65 and L193; Python shadows L65 with L193 |
| `tests/test_conversations_and_tokens.py` | `unittest.TestCase` (6 classes) | 482 | **39** | **38** | `TokenInfoTests` (5), `ConversationTests` (9), `SessionRecordTests` (10), `SessionApiTests` (4), `StepBudgetResolutionTests` (7), `LoopHonoursTheBudgetTests` (3). **1 unreachable def**: `test_candidate_models_are_deduplicated` (L372) is indented inside `if __name__ == "__main__":` (L369) after `unittest.main()`. Direct script execution also misses the last two classes defined below L369. |
| `tests/test_foundry.py` | `unittest.TestCase` (2 classes) | 286 | 20 | 20 | `CompilerClampTests` (12), `FoundryApiTests` (8) |
| `tests/test_inference_host.py` | `unittest.TestCase` (2 classes) | 266 | 17 | 17 | `AcceleratorTransportTests` (12), `CapacityBudgetTests` (5) |
| `tests/test_repo_integrity.py` | Bare functions | 221 | 5 | 5 | Document links, registry policy, third-party import declarations, YAML syntax, `ui/` build freshness |
| `tests/test_router.py` | Bare functions (`__main__` runner) | 251 | 14 | 14 | L0 rules, routing, VRAM budget, registry reload, Laya strict/auto/fake doubles. Note L67 typo: `config.VRAM_BUDGET = 8` instead of `config.VRAM_BUDGET_GB = 8` (passes only because `or "budget" in d.reason` matches `"<= budget 16 GB"`). |
| `tests/test_workbench_api.py` | `unittest.TestCase` (`WorkbenchApiTests`) | 572 | 32 | 32 | Role discovery/lifecycle, plan gate & pre-flight, operator step budgets, artifacts, registry/system, egress drill, activity, `/api/me`, logout, audit chain/truncation/checkpoint |
| **Python Subtotal** | `pytest` | **2,722** | **163** | **161** | **2 defs excluded** (1 shadowed duplicate + 1 unreachable nested def) |
| `tests/frontend/domain.test.ts` | `bun:test` (4 `describe()` blocks) | 220 | 23 | 23 | `UI domain boundaries` (5), `step budget input` (4), `step budget provenance` (2), `history record integrity (source guards)` (12); **64** `expect()` assertions |
| **Grand Total** | `pytest` + `bun test` | **2,942** | **186** | **184** | All automated checks |

---

## 3. Auxiliary E2E, Evaluation & Manual Verification Scripts

These files live outside `tests/` and are **not** collected by `pytest` or `bun test`:

| File | Lines | Type | Verified Behavior & Risks |
|------|-------|------|---------------------------|
| `demo_driver.js` | 198 | Playwright E2E demo driver | Targets `http://127.0.0.1:8000`; hardcoded `demo_user` / `demo_password`; force-removes `disabled`/`aria-disabled` on `button[data-action="plan-approve"]` and clicks with `{ force: true }`; runs 6 beats saving screenshots to `scratch/`; **mutates `models/registry.yaml` in-place without rollback** via `fs.appendFileSync('models/registry.yaml', yamlAppend)` (which left `llama3:8b` in `models/registry.yaml` L202-L214). |
| `final_comprehensive_jury_verification.js` | 270 | Playwright verification script | Targets `http://127.0.0.1:8000` (1440x900); hardcoded personal `ARTIFACT_DIR = 'C:/Users/sansk/.gemini/antigravity-ide/brain/9a1580d0-0d6e-4e19-b7d8-34834d791220'`; hardcoded `demo_user` / `demo_password`; force-enables `button[data-action="plan-approve"]`; walks Models, Govern (egress drill), Audit (`verify-audit`), Files, Code Sandbox, Handwritten OCR, and Approval Note beats. |
| `scripts/routing_eval.py` | 90 | Routing eval harness (**broken**) | Evaluates 20 prompts across 4 labels and writes `eval/report.md` (listed in `PLANNED_ARTIFACTS`). **Bug at L50**: accesses `decision.role_id`, which does not exist on `RoutingDecision` (`orchestrator/router/router.py`), so every prompt hits `except Exception` and logs `"error: 'RoutingDecision' object has no attribute 'role_id'"`. |
| `scripts/test_laya.py` | 8 | Manual import smoke check | Tries `import laya` and prints traceback on failure. |
| `scripts/test_laya_engine.py` | 20 | Manual adapter smoke check | Calls `laya_engine.status()` and `laya_engine.classify()` on 4 sample prompts. |
| `scripts/test_vision_live.py` | 11 | Live VLM smoke check | Calls `extract_findings("test_scan.png", verify=False)` against the live SSH-tunneled Ollama vision endpoint. |
| `scripts/create_test_img.py` | 8 | Fixture generator | Creates `demo/seed/test_scan.png` (`400x200` RGB PNG with "PUMP 042: VIBRATION 4.5 mm/s") via Pillow. |

---

## 4. Security Invariants Guarded by Tests

| Invariant | Guarding Test(s) |
|-----------|------------------|
| Unauthenticated API calls rejected (`401`); setup single-admin enforced (`409`); `HttpOnly` + `SameSite=strict` session cookie; logout requires CSRF and destroys session | `tests/test_api_security.py::ApiSecurityTests::test_first_run_auth_csrf_and_single_admin`, `tests/test_workbench_api.py::WorkbenchApiTests::test_logout_clears_the_session`, `tests/test_foundry.py::FoundryApiTests::test_anonymous_cannot_reach_the_compiler` |
| Mutations enforce `X-CSRF-Token` (`403`) | `test_role_scope_upload_and_attachment_confinement`, `test_provisioning_choice_is_recorded_and_never_downloads`, `test_recording_a_run_requires_csrf`, `test_rename_requires_csrf_and_rejects_an_empty_title`, `test_draft_requires_csrf` |
| Admin-only Role Foundry endpoints block `member` accounts (`403 ADMIN_REQUIRED`) | `tests/test_foundry.py::FoundryApiTests::test_catalogue_is_admin_only` |
| Loopback login failures never lock out local operator; remote peers throttled (`429`); `X-Forwarded-For` untrusted unless `SWB_TRUST_PROXY=1` | `tests/test_api_security.py::ApiSecurityTests::test_login_lockout_does_not_trap_a_local_operator`, `test_forwarded_for_is_not_trusted_by_default` |
| Argon2id concurrent hashing bounded (`_HASH_SLOTS._value <= 4`) + timing parity on unknown users | `tests/test_api_security.py::ApiSecurityTests::test_password_hash_concurrency_is_bounded` |
| Persona scoping enforced (`403`); unknown personas rejected (`422`); non-selectable `draft` roles cannot start | `test_role_scope_upload_and_attachment_confinement`, `test_unknown_persona_is_rejected_before_any_work`, `test_non_selectable_role_cannot_be_started` |
| Upload filename traversal rejected (`400`); attachment path escape rejected (`400`); OCR path escape rejected; artifact traversal rejected (`404`/`422`); unsafe artifact filenames hidden | `test_role_scope_upload_and_attachment_confinement`, `test_ocr_tool_refuses_a_path_outside_the_workspace`, `test_artifact_ids_reject_path_traversal_and_unknown_ids`, `test_artifact_listing_ignores_unsafe_filenames` |
| Conversation ownership isolation & ID/username/role validation | `tests/test_conversations_and_tokens.py::ConversationTests::test_users_cannot_read_each_other`, `test_users_cannot_write_to_each_other`, `test_malformed_id_is_refused`, `test_malformed_username_is_refused`, `test_bad_role_is_refused`, `SessionRecordTests::test_recording_a_run_for_someone_elses_session_is_refused`, `test_rename_cannot_cross_users` |
| Role Foundry 3-clamp privilege boundary (`draft`/`L1` forced, `web_*` & unknown tools refused, traversal/absolute scopes rejected, org ceiling blocks tool & denied-subtree escalation, install never overwrites, approve not repeatable, audited) | `tests/test_foundry.py::CompilerClampTests` (all 12 tests), `FoundryApiTests::test_escalation_is_refused_at_the_boundary`, `test_install_then_approve_lifecycle_is_audited` |
| Browser cannot widen step budget or role wall-clock ceiling; clamps are audited | `tests/test_conversations_and_tokens.py::StepBudgetResolutionTests` (7 tests), `LoopHonoursTheBudgetTests` (3 tests), `tests/test_workbench_api.py::WorkbenchApiTests::test_operator_cannot_widen_the_role_by_asking`, `test_budget_can_also_be_set_at_the_plan_gate`, `test_wall_clock_ceiling_cannot_be_raised_by_a_bundle` |
| Plan gate parks execution, re-validates edits/lowered budgets before running (`422 PLAN_PREFLIGHT_BLOCKED`), single-use owner-scoped decision (`404 PLAN_NOT_FOUND`), deny executes nothing | `tests/test_workbench_api.py::WorkbenchApiTests::test_chat_parks_at_plan_gate_and_does_not_execute`, `test_edited_plan_that_still_cannot_run_is_refused`, `test_a_lowered_budget_revalidates_the_plan_at_the_gate`, `test_plan_deny_executes_nothing`, `test_plan_decision_is_single_use_and_owner_scoped` |
| Docker sandbox flags (`--network none`, `--read-only`, `no-new-privileges`) and `outputs/` confinement | `tests/test_api_security.py::ApiSecurityTests::test_policy_grounding_sandbox_and_audit_boundaries` |
| Grounded citation verification refuses hallucinated pages | `tests/test_api_security.py::ApiSecurityTests::test_policy_grounding_sandbox_and_audit_boundaries`, `tests/test_agent_loop.py::test_kb_search_cites_the_okf_lane_with_a_line_range` |
| Audit SHA-256 chain, tamper refusal, malformed-line detection, suffix truncation detection via `.head.json` anchor, checkpoint limitation disclosure | `test_policy_grounding_sandbox_and_audit_boundaries`, `test_audit_detects_suffix_truncation_via_the_anchor`, `test_audit_records_are_sequential_and_chained`, `test_checkpoint_states_its_own_limitation` |
| Provisioning endpoint records overrides and never downloads weights; egress drill & system checks never overclaim air-gap proof | `test_provisioning_choice_is_recorded_and_never_downloads`, `test_egress_drill_does_not_claim_a_proof_it_lacks`, `test_system_reports_lanes_and_model_advice` |
| XSS escaping & non-hideable audit/refusal timeline events | `tests/frontend/domain.test.ts` (`escapes untrusted display values`, `a refusal or a failure can never be toggled off`) |

---

## 5. `tests/test_repo_integrity.py` Invariants (5 Tests)

Constants:
- `SCANNED_SUFFIXES = {".md", ".py", ".yaml", ".yml", ".ts"}`
- `SKIP_DIRS = {"node_modules", "__pycache__", ".git", ".chrome-smoke", "ui", "workspace", "dist", "bundle", ".pytest_cache"}` — **Note**: `.planning/` is **not** skipped, so `.planning/codebase/*.md` documents are validated by this test.
- `KNOWN_EXTERNAL = {"test_repo_integrity.py"}` (excludes itself from link checks).
- `PLANNED_ARTIFACTS = {"eval/report.md", "STATE.md"}`.

Checks:
1. `test_no_references_to_documents_that_do_not_exist`: Regex `((?:\.{1,2}/)*[A-Za-z0-9_][A-Za-z0-9._/-]*\.md)` scans all non-skipped files:
   - Tokens containing `*` or `/.` (after relative check) are ignored as globs.
   - `./` and `../` references resolve **strictly** against `path.parent` (no fallback).
   - Other path-shaped refs (containing `/`) check `PLANNED_ARTIFACTS`, then `path.parent`, `ROOT`, and `ROOT / "kb"`.
   - Bare filenames check `ROOT/*.md`, `ROOT.parent/*.md`, `ROOT.rglob("*.md")`, and `PLANNED_ARTIFACTS`.
2. `test_registry_parses_and_matches_the_approved_policy`: Loads `models/registry.yaml` via `Registry.load()`, asserts non-empty, valid `status` in `LIFECYCLE`, non-empty `license` string (does **not** restrict license values to Apache-2.0/MIT), valid `devices` in `DEVICES`, and at least one eligible model.
3. `test_no_third_party_import_without_a_declaration`: Parses `orchestrator/requirements.txt`, `orchestrator/requirements-dev.txt`, and `orchestrator/requirements-routing.txt` (ignoring comments), then checks `.py` files against explicit mapping `{yaml: pyyaml, docx: python-docx, pptx: python-pptx, multipart: python-multipart, argon2: argon2-cffi, pil: pillow, fastapi: fastapi, httpx: httpx}`.
4. `test_registry_yaml_is_valid_yaml`: `yaml.safe_load()` yields a dict with non-empty `registry` list.
5. `test_generated_ui_is_current_with_the_frontend_sources`: Asserts `ui/index.html` exists and its `st_mtime` is `>=` the newest file in `frontend/src/`.

---

## 6. Fixtures, Isolation & Mocking Patterns

No shared `tests/conftest.py` exists. Each `unittest.TestCase` class sets up and tears down isolated state manually:

- **On-disk state redirection** (`test_api_security.py`, `test_conversations_and_tokens.py::SessionApiTests`, `test_foundry.py::FoundryApiTests`, `test_workbench_api.py`): Creates a `tempfile.TemporaryDirectory()`, saves and replaces `config.WORKSPACE`, `config.UPLOADS`, `config.OUTPUTS`, `config.AUTH_DB`, `config.AUDIT_LOG`, `config.KB_STORE` (and `config.ROLES_DIR` where copied), creates subdirectories, instantiates a fresh `AuthStore(config.AUTH_DB)`, swaps both `security.STORE` and `orchestrator.main.STORE`, clears `security._login_failures`, creates `TestClient(app)`, and restores everything in `tearDown()` (unlinking `auth.sqlite3` and `auth.sqlite3.key`).
- **Parked plan isolation** (`test_workbench_api.py`): Saves and replaces `runs.RUNS = runs.RunStore()`.
- **Role bundle isolation** (`test_foundry.py`): Copies the real `roles/` tree into tempdir via `shutil.copytree()` so draft/install/approve tests mutate only the copy. `FoundryApiTests.test_catalogue_is_admin_only` inserts a `member` user directly via SQLite because `/api/auth/setup` only creates admins.
- **Hardware probe cache clearing** (`test_inference_host.py`): Clears `system._profile_cache` and `hardware._probe_cache` in `setUp()` and `tearDown()`.
- **Hand-written fakes/doubles**:
  - `_FakeLayaRouter` + `_with_fake_laya()` context helper in `tests/test_router.py`.
  - `_SshTransport` matching `--query-gpu` prefix in `tests/test_inference_host.py`.
  - `fake_chat_vision` monkeypatching `ocr_vision.chat_vision` and `ocr_vision._rasteriser` with `try/finally` restoration in `tests/test_agent_loop.py`.
  - `unittest.mock.patch` / `patch.object` for `httpx.post`, `httpx.get`, `os.environ`, `orchestrator.agent.loop.chat`, `orchestrator.agent.loop.audit`, `config.MAX_WALL_CLOCK_S`, and `router_module.config`.
- **Static source-text guards** (`tests/frontend/domain.test.ts`): Reads `frontend/src/domain.ts`, `frontend/src/main.ts`, `frontend/src/views.ts`, `frontend/src/state.ts`, and `frontend/src/app.css` via `Bun.file(...).text()` to assert UI invariants (no `modelFit` in `domain.ts`, `openConversation()` sets `state.replayId` not `state.conversationId`, `:focus-within` on popover, trace chips wired to `state.show*`, refusal events never gated behind chips) without launching a browser.
- **Optional-dependency skips**: `test_agent_loop.py::test_verifier_tiles_a_page_and_reports_that_it_did` and `test_router.py::test_shipped_registry_parses_and_fits_demo_tier` print `SKIP ...` and `return` early (reporting as `PASS` in pytest rather than `pytest.skip`).

---

## 7. Exact Validation Commands & Observed Results (`2026-12-23`)

| Command | Exit | Observed Output / Notes |
|---------|------|-------------------------|
| `python -m pytest tests --collect-only -q` | `0` | `161 tests collected in 1.08s`; 1 `StarletteDeprecationWarning` (`httpx` with `starlette.testclient`) |
| `python -m pytest tests -q` (default env) | hung (>60s) | Cancelled after stalling at dot 8 of `tests/test_agent_loop.py` because `laya` is installed in this venv and `LAYA_ENABLED=auto` invokes `LayaRouter()` on unmocked `route()` calls |
| `$env:LAYA_ENABLED="0"; $env:USE_LLM_JUDGE="0"; $env:SWB_PROFILE="cpu"; python -m pytest tests -q --tb=short` | `1` | **`2 failed, 159 passed, 1 warning in 45.63s`** (details below) |
| `bun test` | `0` | **`23 pass, 0 fail, 64 expect() calls`** across 1 file (`tests/frontend/domain.test.ts`) in `162.00ms` |
| `bun run check` (`tsc --noEmit`) | `1` | **`bun: command not found: tsc`** (`node_modules` is absent in this checkout; run `bun install` before typechecking) |
| `bun run build` (`bun run scripts/build.ts`) | not run | Rebuilds `frontend/dist/` and `ui/` (skipped during read-only mapping) |

### Observed Pytest Failures (2 of 161)
1. `tests/test_agent_loop.py::test_verifier_tiles_a_page_and_reports_that_it_did` — `AssertionError: assert '3 overlapping bands' in 'section-scoped fallback (no rasteriser installed; page not tiled)'`. PyMuPDF (`fitz`) is installed in this environment (stderr printed the `fitz` deprecation warning), so `ocr_vision._rasteriser()` returned `"fitz"`, causing `if _rasteriser() != "PIL.Image":` in `orchestrator/tools/ocr_vision.py` L143 to take the fallback branch.
2. `tests/test_repo_integrity.py::test_no_references_to_documents_that_do_not_exist` — `./ARCHITECTURE.md` references a missing parent-relative manifest document (`SOURCE_MANIFEST` with a `.md` extension, resolved relative to `.planning/codebase/`). `.planning/` is not in `SKIP_DIRS`, and the regex strips leading dots from hidden-dir paths like dot-`planning/codebase/*.md`.

---

## 8. Test Gaps & Reliability Risks

- **No unit tests** for `orchestrator/tools/fs_ops.py`, `orchestrator/tools/gen_docs.py`, `orchestrator/llm.py`, `orchestrator/artifacts.py` error paths, `orchestrator/main.py` `/api/setup/seal` and `/api/tasks` (which currently have missing imports), or runtime DOM behavior of `frontend/src/api.ts`, `frontend/src/views.ts`, and `frontend/src/main.ts`.
- **Silent non-execution bugs in existing tests**:
  - `tests/test_api_security.py`: duplicate `test_first_run_auth_csrf_and_single_admin` shadows L65.
  - `tests/test_conversations_and_tokens.py`: `test_candidate_models_are_deduplicated` (L372) is unreachable inside `if __name__ == "__main__":`; mid-file `unittest.main()` (L369) hides `StepBudgetResolutionTests` and `LoopHonoursTheBudgetTests` from direct script execution.
  - `tests/test_router.py`: `config.VRAM_BUDGET = 8` typo (L67) never actually alters `config.VRAM_BUDGET_GB`.
  - `tests/test_agent_loop.py`: unmocked `route()` calls do not isolate `LAYA_ENABLED` or `USE_LLM_JUDGE`.
- **False-green skips**: Early `return` with `print("SKIP ...")` registers as passing in pytest rather than skipped.
- **Third-party import check gap**: `test_no_third_party_import_without_a_declaration` hardcodes only 8 modules (omits `openpyxl`, `fitz`/`pymupdf`, `laya`, `uvicorn`, `pydantic`, `starlette`), and does not verify `models/registry.yaml` licenses match the Apache-2.0/MIT claim.
