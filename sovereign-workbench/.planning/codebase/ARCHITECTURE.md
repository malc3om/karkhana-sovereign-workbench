# Architecture

**Application:** KARKHANA Sovereign On-Prem Agentic AI Workbench (`FastAPI` `0.3.0`, `package.json` `0.2.0`)
**Date:** 2026-12-23
**Status:** Verified current state from source under `sovereign-workbench/` (no speculative claims).

---

## 1. Layer Diagram

```text
+-----------------------------------------------------------------------------+
| Browser (no CDN, CSP default-src 'self', script-src 'self', style-src 'self')|
|   ui/index.html -> ui/js/app.js (built from frontend/src/main.ts via Bun)   |
|   ui/css/style.css (copied from frontend/src/app.css) + ui/assets/fonts/    |
|   State & views: state.ts -> views.ts -> main.ts -> api.ts (NDJSON + JSON)  |
+-------------------------------------+---------------------------------------+
                                      | HTTP / NDJSON (HttpOnly swb_session +
                                      | X-CSRF-Token on mutations)
                                      v
+-----------------------------------------------------------------------------+
| Optional Edge Proxy (Compose): docker/nginx.conf (127.0.0.1:8080 -> :8000)  |
|   client_max_body_size 100m, proxy_buffering off, proxy_read_timeout 600s   |
+-------------------------------------+---------------------------------------+
                                      |
                                      v
+-----------------------------------------------------------------------------+
| HTTP Boundary & Auth: orchestrator/main.py (40 routes, 3 static mounts)     |
|   security_headers middleware (nosniff, DENY, CSP, HSTS when COOKIE_SECURE) |
|   orchestrator/security.py: SQLite AuthStore, Argon2id (semaphore=2),       |
|   HMAC-SHA256 CSRF, loopback-exempt login rate limit                        |
|   orchestrator/runs.py: in-memory PendingRun store (TTL 15m, cap 32)        |
+-------+----------------+----------------+-----------------+-----------------+
        |                |                |                 |
        v                v                v                 v
+---------------+ +--------------+ +--------------+ +-------------------------+
| Role & Policy | | Router &     | | Governed     | | Probes, Files & Ledger  |
| Layer         | | Registry     | | Agent Loop   | |                         |
|               | |              | |              | |                         |
| roles.py      | | router/      | | agent/       | | system.py (probes +     |
| policy.py     | |  rules.py L0 | |  loop.py     | |  SSH nvidia-smi)        |
| foundry.py    | |  laya_engine | |  prompts.py  | | hardware.py (4-axis fit |
| planner.py    | |  classifier  | |              | |  scoring & install plan)|
|  (NEW-T3)     | |  router.py   | | tools/ (11)  | | artifacts.py (SHA-256   |
|               | |   L0->L1->L2 | |  fs_ops.py   | |  flat outputs/)         |
| roles/<id>/   | | registry.py  | |  kb_search   | | conversations.py        |
|  role.yaml    | | models/      | |  ocr_vision  | |  (per-user JSON history)|
|  workstation  | |  registry    | |  gen_docs.py | | tokenize.py (/api/embed)|
|   .yaml       | |   .yaml (11) | |  exec_sandbox| | audit.py (SHA-256 JSONL |
+-------+-------+ +------+-------+ +------+-------+ |  + .head.json + lock)   |
        |                |                |         +-------------------------+
        +----------------+----------------+-----------------+
                         |                                  |
                         v                                  v
+--------------------------------------+  +-----------------------------------+
| Local Inference & Knowledge Storage  |  | Code Sandbox (exec_sandbox.py)    |
|  orchestrator/llm.py -> OLLAMA_BASE  |  |  SANDBOX_MODE=disabled | demo |   |
|  (default http://127.0.0.1:11434;    |  |   docker (--network none, ro root,|
|   127.0.0.1:11435 via SSH tunnel to  |  |   cap-drop ALL, outputs rw,       |
|   RunPod in scripts/start-local.ps1) |  |   uploads ro, sandbox/Dockerfile) |
|  kb/okf/*.md (okf.py) +              |  |                                   |
|  kb/store.jsonl (kb/ingest.py)       |  |                                   |
+--------------------------------------+  +-----------------------------------+
```

**Deployment topologies supported by the same codebase:**
1. **Airlock Docker Compose (`docker/docker-compose.yml`):** Services `ollama`, `orchestrator`, and `qdrant` sit exclusively on the `internal: true` Docker network `airlock`; `edge` (`nginx:alpine`) bridges `edge` (`127.0.0.1:8080:80`) to `airlock`. Compose sets `SANDBOX_MODE=disabled`, `COOKIE_SECURE=1`, and `LAYA_ENABLED=${LAYA_ENABLED:-auto}` (base image `docker/Dockerfile.orchestrator` bakes `LAYA_ENABLED=0` and omits `requirements-routing.txt`). Optional `docker/docker-compose.sandbox.yml` switches `SANDBOX_MODE=docker` and mounts `/var/run/docker.sock:ro`.
2. **Local orchestrator + remote GPU pod (`scripts/start-local.ps1`, `demo/demo_script.md`):** Orchestrator, tools, KB, auth DB, and audit trail run on the laptop (`127.0.0.1:8000`); `OLLAMA_BASE=http://127.0.0.1:11435` tunnels over SSH to the pod's `127.0.0.1:11434`, while `SWB_INFERENCE_SSH` lets `system.py` query `nvidia-smi` on the pod.

---

## 2. Entrypoints & Runtime Bootstrap

| Entrypoint | Role | Key behavior |
|---|---|---|
| `orchestrator/main.py` | FastAPI backend (`app`, v`0.3.0`) | Disables Swagger/ReDoc (`docs_url=None, redoc_url=None`), mounts `/css`, `/assets`, `/js` from `ui/`, installs `security_headers` HTTP middleware, registers 40 routes, defines `ApiError` handler returning `{"error": {"code", "detail", "next", ...}}`. |
| `orchestrator/config.py` | Central env config | Resolves `REPO_ROOT`, `ROLES_DIR`, `WORKSPACE`, `UPLOADS`, `OUTPUTS`, `DATA_DIR` (`workspace/state`), `AUTH_DB`, `AUDIT_LOG`, `KB_STORE`, `OKF_DIR`, `REGISTRY_PATH`, `OLLAMA_BASE`, `SWB_INFERENCE_SSH`, `SANDBOX_MODE` (default `"demo"`), `VRAM_BUDGET` (default `16`), `MAX_STEPS` (`12`), `MAX_WALL_CLOCK_S` (`900`), `LAYA_ENABLED` (`"auto"`). Auto-creates runtime dirs and verifies `UPLOADS`/`OUTPUTS` resolve inside `WORKSPACE`. |
| `scripts/build.ts` | Bun frontend builder | Removes and recreates `frontend/dist/`, bundles `frontend/src/main.ts` to minified browser ESM `app.js` with linked `app.js.map`, copies `frontend/src/app.css` to `frontend/dist/css/app.css` and `ui/css/style.css`, copies JS+map to `ui/js/`, and writes content-hashed `?v=<sha256[:12]>` asset URLs into `ui/index.html`. |
| `scripts/dev.ts` | Bun dev proxy server | Runs `scripts/build.ts`, then serves `frontend/dist/` on `127.0.0.1:${UI_PORT:-5173}` with path-traversal guard and proxies `/api/*` to `${API_BASE:-http://127.0.0.1:8000}`. |
| `frontend/src/main.ts` | SPA entrypoint | Boots via `GET /api/auth/status`, loads workspace data via `Promise.allSettled`, manages delegated DOM events, resizable rails, hardware scan TUI console, Role Foundry modal, plan gate, and NDJSON streaming into `state`. |

---

## 3. Exact API Route Inventory (`orchestrator/main.py`)

Verified via AST parse of `orchestrator/main.py` (1,219 lines): **40 routes total** (`20 GET`, `18 POST`, `1 PATCH`, `1 DELETE`), **3 static mounts** (`/css`, `/assets`, `/js`), and **1 HTTP middleware** (`security_headers` at line 170).

Auth dependency breakdown: **5** public/cookie-checked routes, **15** `Depends(current_principal)`, **16** `Depends(require_csrf)`, **1** local `Depends(require_admin)` (`main.py:1139`), **3** local `Depends(require_csrf_admin)` (`main.py:1148`). Note that `main.py` defines its own `require_admin` returning `ApiError(403, "ADMIN_REQUIRED", ...)`, shadowing the pattern in `orchestrator/security.py:331`.

| # | Line | Method | Path | Handler | Auth Dependency | Response / Notes |
|---:|---:|---|---|---|---|---|
| 1 | 187 | `GET` | `/` | `index` | none | `FileResponse(ui/index.html)` with `Cache-Control: no-cache` |
| 2 | 192 | `GET` | `/api/health` | `api_health` | none | Status, version `0.3.0`, no network probe performed |
| 3 | 199 | `GET` | `/api/auth/status` | `auth_status` | none (`swb_session` cookie) | Returns `setup_required`, `authenticated`, `user`, `csrf_token` |
| 4 | 212 | `POST` | `/api/auth/setup` | `auth_setup` | none (`enforce_login_rate_limit`) | One-shot admin seal; 409 `ADMIN_ALREADY_EXISTS` / `NO_ROLES_AVAILABLE` |
| 5 | 249 | `POST` | `/api/auth/login` | `auth_login` | none (`enforce_login_rate_limit`) | Argon2id login, sets HttpOnly SameSite=Strict `swb_session` cookie |
| 6 | 264 | `POST` | `/api/auth/logout` | `auth_logout` | `require_csrf` | Deletes session row, clears cookie, audits `auth_logout` |
| 7 | 273 | `GET` | `/api/me` | `api_me` | `current_principal` | User payload + assigned `roles` + `unavailable_personas` |
| 8 | 336 | `GET` | `/api/roles` | `api_roles` | `current_principal` | `scope=assigned|all`; `all` adds `role_diagnostics()` |
| 9 | 351 | `GET` | `/api/roles/diagnostics` | `api_role_diagnostics` | `current_principal` | Every folder under `roles/` with load status, warnings, or error |
| 10 | 358 | `GET` | `/api/registry` | `api_registry` | `current_principal`, `healthy` | Full registry, eligible ids, advice, Laya/Needle status, `knowledge_lanes()`, `vision_models` |
| 11 | 388 | `GET` | `/api/system` | `api_system` | `current_principal` | `system_status()` snapshot (CPU/RAM/disk/local GPU/profile/checks) |
| 12 | 405 | `POST` | `/api/hardware/scan` | `api_hardware_scan` (async) | `require_csrf` | Streams `application/x-ndjson`: `step`×6, `detected`, `recommendation`, `install_plan`, `done` |
| 13 | 445 | `POST` | `/api/setup/seal` | `api_setup_seal` | `require_csrf` | Writes `workspace/state/onboarding.sealed`. **Defect:** uses undefined `datetime`/`timezone` (`main.py:451`). |
| 14 | 457 | `POST` | `/api/upload` | `api_upload` (async) | `require_csrf` | Validates suffix/filename, enforces `MAX_UPLOAD_BYTES`, saves `<uuid32>_<name>`, runs `tokenize.count_tokens` |
| 15 | 520 | `GET` | `/api/artifacts` | `api_artifacts` | `current_principal` | Lists flat files in `workspace/outputs/` with opaque SHA-256 `artifact_id` |
| 16 | 528 | `GET` | `/api/artifacts/{artifact_id}/download` | `api_artifact_download` | `current_principal` | Resolves digest id, streams file with `X-Artifact-SHA256`, audits download |
| 17 | 579 | `GET` | `/api/conversations` | `api_conversations` | `current_principal` | Lists per-user conversation summaries (no message bodies) |
| 18 | 586 | `POST` | `/api/conversations` | `api_new_conversation` | `require_csrf` | Creates new record in `workspace/state/conversations/<user>.json` |
| 19 | 596 | `GET` | `/api/conversations/{conversation_id}` | `api_conversation` | `current_principal` | Returns full conversation + optional `run` snapshot |
| 20 | 605 | `POST` | `/api/conversations/{conversation_id}/run` | `api_conversation_run` | `require_csrf` | Persists bounded run event snapshot (`_MAX_EVENTS=500`, `_OBSERVATION_CHARS=800`) |
| 21 | 623 | `PATCH` | `/api/conversations/{conversation_id}` | `api_rename_conversation` | `require_csrf` | Renames conversation title (max 120 chars) |
| 22 | 636 | `POST` | `/api/conversations/{conversation_id}/messages` | `api_conversation_message` | `require_csrf` | Appends `user`/`assistant`/`system` turn (capped at 500 messages) |
| 23 | 649 | `DELETE` | `/api/conversations/{conversation_id}` | `api_delete_conversation` | `require_csrf` | Deletes conversation owned by caller |
| 24 | 685 | `GET` | `/api/output-folders` | `api_output_folders` | `current_principal` | Lists existing subdirectories under `workspace/outputs/` |
| 25 | 699 | `POST` | `/api/output-folders` | `api_create_output_folder` | `require_csrf` | Validates `_FOLDER_RE` and creates subfolder under `workspace/outputs/` |
| 26 | 716 | `GET` | `/api/activity` | `api_activity` | `current_principal` | Filters `tool_call` records from last 500 lines of audit log |
| 27 | 794 | `POST` | `/api/chat` | `api_chat` | `require_csrf` | Routes, clamps step budget, preflights; either streams run (`!gated`) or parks plan and streams `router`/`plan`/`awaiting_approval` |
| 28 | 891 | `POST` | `/api/chat/plan` | `api_chat_plan` | `require_csrf` | Claims parked run by owner; returns JSON on `deny`, re-clamps budget + re-runs preflight + streams NDJSON on `approve` |
| 29 | 999 | `GET` | `/api/runs/pending` | `api_pending_runs` | `current_principal` | Count of active (non-expired) in-memory parked plans |
| 30 | 1005 | `GET` | `/api/audit` | `api_audit` | `current_principal` | Last `n` records (`1..1000`, default `100`) from `audit.tail()` |
| 31 | 1011 | `GET` | `/api/audit/verify` | `api_audit_verify` | `current_principal` | Full SHA-256 chain + `.head.json` anchor verification |
| 32 | 1016 | `GET` | `/api/audit/checkpoint` | `api_audit_checkpoint` | `current_principal` | Verification payload + timestamp + explicit local-only limitation |
| 33 | 1021 | `POST` | `/api/audit/provision` | `api_audit_provision` | `require_csrf` | Records `accepted`/`override` model staging decision (downloads nothing) |
| 34 | 1041 | `POST` | `/api/sovereignty/drill` | `sovereignty_drill` (async) | `require_csrf` | Fixed `GET https://api.openai.com/v1/models` (3s timeout); reports `egress_reachable` or `blocked_unverified` |
| 35 | 1077 | `GET` | `/api/tasks` | `api_tasks_get` | `require_csrf` | Reads `DATA_DIR/tasks.yaml`. **Defects:** `yaml` not imported; `require_csrf` placed on `GET`. |
| 36 | 1085 | `POST` | `/api/tasks` | `api_tasks_post` | `require_csrf` | Appends task to `DATA_DIR/tasks.yaml`. **Defect:** `yaml`/`datetime`/`timezone` not imported. |
| 37 | 1158 | `GET` | `/api/roles/catalogue` | `api_roles_catalogue` | `require_admin` (local) | Returns `TOOL_CATALOGUE`, `PATH_ROOTS`, `DEFAULT_DENIED`, and org ceiling |
| 38 | 1170 | `POST` | `/api/roles/draft` | `api_roles_draft` | `require_csrf_admin` (local) | Compiles & validates role bundle in memory; writes nothing |
| 39 | 1185 | `POST` | `/api/roles/install` | `api_roles_install` | `require_csrf_admin` (local) | Compiles and atomically writes `role.yaml` (`status: draft`) + `workstation.yaml` |
| 40 | 1205 | `POST` | `/api/roles/approve` | `api_roles_approve` | `require_csrf_admin` (local) | Promotes an installed `draft` bundle's `status` to `approved` |

---

## 4. Core Subsystems

### 4.1 Model Router Cascade (`orchestrator/router/` + `orchestrator/registry.py`)

`route()` in `orchestrator/router/router.py` produces a `RoutingDecision` containing `task_class`, `model`, `reason`, `plan`, `fallbacks`, `confidence`, `stages`, placement metadata (`lane`, `device`, `profile`, `profile_source`, `placement_note`), override metadata, and `preflight`.

```text
Request (text, attachments, persona_preferences, requested_model, forbidden_capabilities, policy)
   |
   +-- L0: rules.classify_l0()            [orchestrator/router/rules.py]
   |       Deterministic attachment check: audio/image/pdf -> vision_doc;
   |       sheet (xlsx/xls/csv) -> data_analysis; explicit code phrases -> code.
   |       If matched -> skip L1 & L2.
   |
   +-- L1: _semantic_classify()           [router.py -> laya_engine.py | classifier.py]
   |       1. laya_engine.classify() if LAYA_ENABLED and `laya` installed and not degraded.
   |          Failure-first: any predict error or unknown label flips state to `degraded`
   |          for the process lifetime ("one strike, then stand down").
   |          If LAYA_ENABLED=1 and missing -> state is `required-but-missing`.
   |       2. Fallback: KeywordClassifier (`keyword-v1`) scoring 8 task classes;
   |          zero hits -> ("conversation", 0.3). (EmbeddingClassifier is an unimplemented stub.)
   |
   +-- L2: _llm_judge()                   [orchestrator/router/router.py:209]
   |       Triggered iff USE_LLM_JUDGE=1 AND (conf is None OR conf < 0.5).
   |       Calls llm.chat(config.JUDGE_MODEL="qwen3:4b-instruct", temperature=0.0)
   |       expecting strict JSON {"class": "..."}. Best-effort: failure keeps L1.
   |
   +-- Placement: system.detected_profile()
   |       lane = "cpu" | "hybrid" | "gpu"; device = "cpu" if lane == "cpu" else "gpu".
   |
   +-- Registry lookup: Registry.select() [orchestrator/registry.py:141]
   |       Maps task_class -> TASK_CAPABILITY (with CAPABILITY_FALLBACK: ocr -> vision -> general).
   |       Filters `approved` (`enabled and status == "approved"`), `devices`, and
   |       persona `forbidden_capabilities`. Prefers persona `preferred_capabilities`,
   |       sorts by `(rank, vram_gb)`, chooses lowest-rank fitting `VRAM_BUDGET_GB`
   |       (or smallest candidate with explicit "runtime swap" reason).
   |       If device=="cpu" yields no model, retries without device filter and records
   |       `placement-degraded` stage.
   |
   +-- Manual override (requested_model != "auto")
   |       Validated against enabled registry, required capability, forbidden tags,
   |       and VRAM_BUDGET_GB; invalid overrides emit `override_warning` without switching.
   |
   +-- Pre-flight: planner.validate(plan, policy) if `policy is not None`,
           else `verdict: "unchecked"`.
```

`models/registry.yaml` currently holds **11 entries** (8 `approved` + `enabled`, 2 `pending`, 1 `retired` + `disabled`):
- `approved` (`8`): `qwen3:4b-instruct` (`fast`, `[gpu, cpu]`), `qwen3:8b` (`general`/`reasoning`, `[gpu]`), `qwen3:14b` (`reasoning`/`general`, `[gpu]`), `qwen2.5-coder:7b` (`code`, `[gpu]`), `qwen3-vl:4b-instruct` (`vision`, `[gpu]`), `qwen3-vl:8b` (`vision`, `[gpu]`), `qwen3-embedding:0.6b` (`embedding`, `[cpu]`, `vram_gb: 0`), plus demo-appended `llama3:8b` (`general`, `[gpu, cpu]`, `license: Llama-3`).
- `pending` (`2`): `paddleocr-vl:0.9b` (`ocr`, `[gpu]`), `phi4-mini-instruct:3.8b` (`fast`/`general`/`reasoning`, `[cpu]`).
- `retired` (`1`): `qwen3:4b` (`enabled: false`).

### 4.2 Plan Gate, Step-Budget Clamping & Preflight Validator

1. **Plan gate (`orchestrator/main.py:782`, `orchestrator/runs.py`):**
   - `_needs_plan_approval(bundle, task_class)` honors `workstation.yaml`'s `plan_gate.require_plan_approval`: `never` (no gate), `writes_only` (gates `draft_deliverable`, `code`, `data_analysis`), or `always` (all three seed roles use `always` with `allow_step_editing: true`).
   - Gated runs park a `PendingRun` in the in-memory `runs.RUNS` store (`secrets.token_hex(8)` run id, `PENDING_TTL_SECONDS = 900`, `MAX_PENDING = 32`), emit `router` + `plan` + `awaiting_approval` NDJSON events, and stop before invoking the agent loop.
   - `POST /api/chat/plan` atomically pops the run only for the owning `actor` (`RUNS.take(run_id, principal.username)`). On `deny`, audits `plan_denied` and returns JSON. On `approve`, re-loads the role bundle from disk so revoked roles or lowered ceilings cannot be bypassed by a stale parked plan.
   - **Notable wiring gaps:** (a) `_run_stream()` for `!gated` runs calls `route()` without `policy=policy` (`main.py:750`), though `api_chat()` pre-validates before calling it; (b) `api_chat_plan()` validates operator-edited `steps` and emits them in `plan_approved`, but then re-runs `route()` and passes `decision` (whose `.plan` is `TASK_PLANS[task_class]`, not the edited `steps`) to `agent_run()` (`main.py:967-976`).

2. **Step-budget clamping (`orchestrator/policy.py:106`):**
   - `resolve_step_budget(policy, requested)` enforces the role bundle's `loop_budget.steps` (already capped by `config.MAX_STEPS`) as a hard ceiling:
     - `None` -> `(ceiling, "role_default")`
     - `requested > ceiling` -> `(ceiling, "clamped_to_role_ceiling")` (logged as `step_budget_clamped`)
     - `requested < 1` -> `(1, "clamped_to_minimum")`
     - otherwise -> `(requested, "operator")`
   - `main.py` applies `replace(policy, max_steps=step_budget)` to build `effective_policy` (preserving the original `policy_hash` of the bundle on disk) and passes that same `effective_policy` + `step_budget` + `step_budget_source` to `planner.validate()` and `agent_run()`.

3. **Preflight validator (`orchestrator/planner.py`, NEW-T3):**
   - Deterministic, dependency-free check returning `Preflight` (`verdict`: `ok` | `warn` | `blocked`) across 7 rules:
     1. Unregistered snake_case tool names starting with `_TOOL_VERBS` (`warn`, `unknown_tool`).
     2. Registered tools denied by `policy.tool_decision(name, {})` (`block`, `tool_denied`).
     3. Step count > `policy.max_steps` (`block`, `step_budget`).
     4. Estimated tool steps > `policy.max_tool_calls` (`block`, `tool_budget`).
     5. Multiple steps with `_WRITE_HINT` writing the same artefact filename (`warn`, `write_conflict`).
     6. `after=<text>` dependency cycles via DFS (`block`, `dependency_cycle`).
     7. Longest dependency critical path + `est_s = len(steps) * 12` > `wall_clock_s` (`warn`, `wall_clock_risk`).
   - Blocking verdicts return HTTP `422 PLAN_PREFLIGHT_BLOCKED` for `!gated` runs and edited plan approvals.

### 4.3 Governed Agent ReAct Loop (`orchestrator/agent/loop.py` + `prompts.py`)

- `loop.run()` returns a list of structured decision events (`step`, `policy_gate`, `blocked`, `tool`, `observation`, `grounding`, `final`, `error`); hidden chain-of-thought is never emitted. `prompts.SYSTEM_TEMPLATE` mandates one strict JSON object per turn: `{"tool": ..., "args": {...}}` or `{"final": ..., "decision_summary": ...}`.
- Note: `agent_run()` returns a `list[dict]` (not a generator), so `main.py`'s `for event in agent_run(...)` streams the completed run's events after `agent_run()` finishes rather than mid-step.
- **Per-step guards:**
  - Checks `decision.model` non-empty (else `NO_ELIGIBLE_MODEL`).
  - Checks monotonic `deadline = time.monotonic() + policy.wall_clock_s` (else `WALL_CLOCK_EXHAUSTED`).
  - Calls `llm.chat(decision.model, messages, temperature=0.2)` (error -> `MODEL_UNAVAILABLE`).
  - Extracts first `{...}` JSON block (`_extract_json`). If missing or no `"tool"` key, treats text as final answer and runs `_grounded_final()`.
- **Grounding gate (`_grounded_final`):** When `policy.citations == "required"`, every `[source, page]` match (including OKF line spans like `[kb/okf/approval-note.md, L14-L52]`) must appear in the `evidence` dict collected from tool JSON `"evidence"` arrays during this run. Empty evidence, missing citations, unknown sources, or unknown pages return `grounding` (`status: "refused"`) and `final` (`grounded: false`).
- **Tool execution gate:** Checks `isinstance(args, dict)` and `policy.tool_decision(tool_name, args)` before every call (denials win, `web_*` and control chars rejected, `path`/`test_path` confined via `safe_workspace_relative` checking no absolute/UNC/drive/parent traversal/symlinks, sandbox restricted to `outputs/`). Increments `tool_calls` against `policy.max_tool_calls`, executes `tool.run(args)` from `ALL_TOOLS` (11 tools), records truncated observation (`[:4000]` in event, `[:1000]` in audit), and appends `OBSERVATION:` back to `messages`. Exhausting `max_steps` emits `BUDGET_EXHAUSTED`.

### 4.4 Tool Registry (`orchestrator/tools/`)

`orchestrator/tools/__init__.py` combines **11 tools** into `ALL_TOOLS`:
- `fs_ops.py` (3): `read_file`, `write_file`, `list_files` (jailed by `safe_workspace_relative`).
- `exec_sandbox.py` (2): `exec_sandbox`, `run_tests` (confined to `outputs/`; supports `disabled`, `demo` subprocess fallback, and `docker` `--network none --read-only --cap-drop ALL --security-opt no-new-privileges --memory 1g --cpus 1 --pids-limit 128`).
- `kb_search.py` (1): `kb_search` with `lane="auto"|"okf"|"kb"`. Uses `orchestrator/kb/okf.py` for curated concepts (scored `exact*2.0 + title*1.5 + tag*1.2 + body*0.6`, cited as `[source, Lstart-Lend]`) and `kb/store.jsonl` for raw lexical overlap chunks (cited as `[source, page]`).
- `ocr_vision.py` (2): `ocr_vision`, `extract_findings` (default `verify=True`). Implements **NEW-T1** tiled/double-read verifier (`_tiled_read` + confirmation pass) and **NEW-T2** value-based cross-model `agreement()` (contested values fail verification and are flagged `ILLEGIBLE`). **Note:** `_tiled_read()` checks `if _rasteriser() != "PIL.Image":`, so installing PyMuPDF (`fitz`) causes `_rasteriser()` to return `"fitz"` and skip Pillow tiling (`ocr_vision.py:161`).
- `gen_docs.py` (3): `gen_approval_note` (`.docx`, uses `workspace/templates/mrpl_approval_template.docx` if present), `gen_excel` (`.xlsx` with live `SUM` formula), `gen_ppt` (`.pptx`). Writes flat into `config.OUTPUTS` alongside `.provenance.json` sidecars.

### 4.5 Role Foundry (`orchestrator/foundry.py`)

Admin-only 3-step compiler (`draft` -> `install` -> `approve`) turning form answers into `roles/<role_id>/role.yaml` + `workstation.yaml` with three server-side clamps:
1. **Catalogue, not free text:** Tools must exist in `TOOL_CATALOGUE` (exact 11 names matching `ALL_TOOLS`); `web_*` prefixes rejected outright; paths validated via `_clean_scope()` against absolute paths and `..` traversal; `DEFAULT_DENIED = ("corr/**", "finance/**")` always appended.
2. **Organisation ceiling (`organisation_ceiling()`):** New bundles cannot claim any tool absent from the union of installed bundles' `tools_allowed` (except during bootstrap when zero bundles exist), nor declare a `reads` prefix that covers a subtree any installed bundle denies (`_glob_root()` prefix containment).
3. **Server-fixed privilege fields:** `status: draft` and `autonomy: L1` are hard-coded regardless of request payload (`draft` is not in `policy.SELECTABLE_STATUSES = {"seed", "active", "approved"}`). `install_draft()` uses atomic `.foundry-tmp` + `os.replace()` and immediately reloads via `roles.load_bundle()`, removing the folder on failure. `approve_bundle()` is a separate audited act promoting only `status: draft` -> `status: approved`.

YAML is emitted via hand-written `dump_policy()` / `dump_workstation()` (not `yaml.dump`) for deterministic PSU-reviewable `git diff` output.

### 4.6 Remote / Local Hardware Probe (`orchestrator/system.py` + `orchestrator/hardware.py`)

Split into two modules to avoid circular imports (`hardware.py` imports transports and helpers from `system.py`):
- **`orchestrator/system.py` (416 lines):** Owns `_run()`, `_memory_gb()`, local `_gpu()`, `parse_nvidia_csv()`, `_cuda_banner()`, SSH transport (`_ssh_prefix()`, `_gpu_inference()`, `gpu_inference_error()`, `inference_vram_gb()`), `detected_profile(ttl_s=60)` (single source of truth for the router's lane; compares `remote_vram` vs `local_vram`, honors `SWB_PROFILE` override and marks `probe_disagrees`), `model_advice()`, and `system_status()`. SSH runs non-interactively (`BatchMode=yes`, `StrictHostKeyChecking=accept-new`) executing only `nvidia-smi` on `SWB_INFERENCE_SSH`.
- **`orchestrator/hardware.py` (1,454 lines):** Implements explainable `llmfit`-style probing with a 60s `_probe_cache` and `UNAVAILABLE = "unavailable"` sentinel (never coerces probe misses to `0`).
  - `detect(registry, probe_engine=True)`: OS-aware CPU probe (`/proc/cpuinfo` on Linux; `wmic` -> batched PowerShell `_windows_cim()` + `IsProcessorFeaturePresent` ANDed with OS XSTATE ZMM check for AVX-512 on Windows), RAM (`_memory_gb` + `MemAvailable` / `FreePhysicalMemory` / `vm_stat`), remote-first `_gpus()` (NVIDIA + Apple Silicon unified-memory marker), disk (`config.REPO_ROOT`), and loopback/tunnel Ollama `/api/tags` (2s timeout, strict `_ollama_name()` matching). **Defect:** `_windows_cim()` references `result["logical_cores"]` (`hardware.py:231`) when `parts[3]` is non-numeric, though `empty` omits that key (`KeyError`).
  - `score(entry, hw)`: Scores on 4 weighted axes (`memory 0.40`, `speed 0.25`, `quality 0.25`, `context 0.10`), returning verbatim `basis` strings. Budgets GPU capacity against **total** VRAM (treating `memory.free` as observation only because Ollama evicts idle cached models), derives KV cache (`0.12` per 4k tokens), matches GPU bandwidth by device-name regex table `_GPU_BANDWIDTH_GB_S` (no guess on miss), and zeroes `overall` for `not_approved` / `wrong_device` / `will_not_fit`.
  - `recommend(hw, entries, task_classes)`: Picks `primary` + `fallback` for `PS_TASK_CLASSES = ("code", "vision_doc", "rag_qa", "data_analysis", "conversation", "reasoning")` honoring `TASK_CAPABILITY` and `CAPABILITY_FALLBACK`.
  - `install_plan(model_ids, hw, registry)`: Reads `SWB_OFFLINE`/`SWB_AIRGAPPED` operator assertion (never probes egress); marks `stageable_offline` true only when already pulled or declared air-gapped.

### 4.7 Hash-Chained Audit Ledger (`orchestrator/audit.py`)

- Append-only JSONL at `config.AUDIT_LOG` (`logs/audit.jsonl`, currently **500 lines**, anchor `sequence: 500`) paired with a separate head anchor derived dynamically via `anchor_path()` (`<stem>.head.json`).
- **Concurrency & durability:** Thread lock `_lock` + cross-platform advisory file lock `_FileLock` (`msvcrt.locking` on Windows, `fcntl.flock` on POSIX) on `<stem>.lock`. Writes call `flush()` + `os.fsync()`; anchor updates use atomic `.json.tmp` + `os.replace()`.
- **Chain format (`audit-record.v1`, `chain_version: 1`):** Each record hashes canonical JSON (`sort_keys=True, separators=(",", ":")`, excluding `"hash"`) with SHA-256 over `prev_hash` (`GENESIS = "0"*64` for record 1), `sequence`, `record_id`, `ts`, `event`, and payload.
- **Fail-closed append:** `log()` reads the last 256 KB (`_TAIL_BYTES`), refuses to append (`AuditIntegrityError`) if the last raw line is malformed JSON, if the last chained record fails self-hash, or if the anchor disagrees with the tail hash.
- **Verification (`verify()` / `checkpoint()`):** Walks the entire file skipping pre-chain legacy records, checks every `prev_hash` + constant-time `hmac.compare_digest` hash, detects suffix truncation via anchor hash/sequence mismatch (`truncated: true`), and explicitly states in `checkpoint().limitation` that a local same-disk anchor is not external notarization.

---

## 5. Frontend State & Render Architecture (`frontend/src/`)

Zero-framework TypeScript compiled to a single minified browser bundle (`ui/js/app.js`) by Bun with strict `tsconfig.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`).

| Module | Lines | Responsibility |
|---|---:|---|
| `frontend/src/types.ts` | 530 | Wire-contract types mirroring FastAPI responses, NDJSON `RunEvent`/`ScanEvent`, `Preflight`, `Role`, `ModelEntry`, `Foundry*`, `Audit*`, `SessionRun`. |
| `frontend/src/domain.ts` | 104 | Pure, unit-tested helpers (`escapeHtml`, `formatBytes`, `relativeTime`, `shortHash`, `verdictLabel`/`Class`, `checkLabel`, `stepBudgetSourceLabel`, `requestedStepBudget`). Never re-derives model fit in the browser. |
| `frontend/src/api.ts` | 267 | Single fetch + NDJSON `stream()` transport layer. Keeps CSRF token in memory + `sessionStorage["karkhana_csrf"]`, attaches `X-CSRF-Token` on mutations and `/api/auth/status`, invokes `onUnauthorized` on 401 outside `/api/auth/*`, exposes typed `api.*` methods covering 35 backend endpoints (omits `/api/tasks`, `/api/runs/pending`, `/api/roles/diagnostics`, `/api/me`, `/api/health`). |
| `frontend/src/state.ts` | 303 | Single mutable `state: UiState` store + `TAB_META` (9 tabs: `work`, `history`, `files`, `tasks`, `roles`, `models`, `onboard`, `govern`, `audit`), `FoundryState`, `ScanState`, `currentRole()`, `selectableRoles()`, `resetRun()`. Persists rail open flags in `sessionStorage` and rail widths in `localStorage`. |
| `frontend/src/views.ts` | 1,520 | Pure string-template HTML renderers for every tab, `composerView()`, `planCard()` + `preflightBlock()`, `timelineView()`, `explorerView()`, `inspectorView()`, and `foundryDialog()`. Escapes all interpolated data with `escapeHtml()`. |
| `frontend/src/main.ts` | 2,188 | Application controller: full-tree `render()` via `app.innerHTML`, partial `updateStage()` during streaming (preserves composer text and `#model-select` focus), live-input DOM swaps for `#scan-search` and `#history-search`, delegated `click`/`change`/`submit`/`input`/`keydown`/`pointer*` handlers, resizable/collapsible rails (`RAIL_MIN=200`, `RAIL_MAX=480`, `RAIL_SNAP=12`), `llmfit`-style hardware scan TUI console + GSAP animations (respecting `prefers-reduced-motion` and `style-src 'self'` via CSSOM widths), onboarding wizard (5 steps), and Role Foundry modal flows. |

**Verified frontend/backend mismatches:**
- `frontend/src/views.ts:732` checks `panel === "sovereignity_witness"` (typo with extra `i`), while `orchestrator/roles.py:32` and all three `workstation.yaml` files declare `"sovereignty_witness"`, so that panel always renders the fallback `"This panel has no renderer in this build."`.
- `frontend/src/views.ts:1388` calls `icon("close")`, which is absent from `ICON_PATHS` (`views.ts:10-41`), falling back to the `work` icon.
- `frontend/src/main.ts:1986` guards the `#fr-persona, #fr-role_id, #fr-title, #fr-owner, #fr-description` change listener with `instanceof HTMLTextAreaElement`, skipping `<input>` fields until `collectFoundryForm()` runs on Compile.
- The output folder picker (`GET/POST /api/output-folders`) stores `state.outputFolder` in conversation snapshots only; `POST /api/chat` and `tools/gen_docs.py` do not accept a subfolder and always write flat into `workspace/outputs/` (matching `artifacts.py`).

---

## 6. Sibling-Doc Contract (`tests/test_repo_integrity.py`)

`sovereign-workbench/` is **not** standalone for integrity testing: `tests/test_repo_integrity.py` resolves markdown citations across both `ROOT` (`sovereign-workbench/`) and `ROOT.parent` (`KARKHANA-Sovereign-Workbench/`).

- `_document_targets()` indexes all `*.md` filenames directly under `ROOT` and `ROOT.parent`, plus all `*.md` files recursively inside `ROOT`.
- The 11 core sibling docs verified in `ROOT.parent` (per `SOURCE_MANIFEST.md`) are `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `MASTER_README.md`, `ONBOARDING_AND_WORKSTATIONS.md`, `PRODUCT.md`, `PS26117-sovereign-agentic-ai-workbench-dossier.md`, `PS26117_AUDIT_REPORT.md`, `REQUIREMENTS.md`, `REVIEW_PROMPT.md`, `SKILL.md`, and `USER_GUIDE.md` (alongside `MEMORY.md` and `SOURCE_MANIFEST.md`).
- Citations starting with `./` or `../` are resolved strictly against the citing file's parent directory (no name fallback). Repo-relative paths containing `/` resolve against the citing file's parent, `ROOT`, or `ROOT / "kb"`. Bare `*.md` tokens must appear in `_document_targets() | PLANNED_ARTIFACTS`.
- `PLANNED_ARTIFACTS` allowlists exactly 2 unbuilt deliverables: `eval/report.md` and `STATE.md`.
- Four additional integrity gates live in the same file: `models/registry.yaml` parses and matches `LIFECYCLE`/`DEVICES`, every mapped third-party Python import (`yaml`, `docx`, `pptx`, `multipart`, `argon2`, `pil`, `fastapi`, `httpx`) is declared in `orchestrator/requirements*.txt`, `models/registry.yaml` is valid YAML with non-empty `registry` list, and `ui/index.html` mtime is at least as new as every file under `frontend/src/`.

---

## 7. Security & Concurrency Invariants

- **Server-authoritative policy:** Browser chooses only assigned, selectable roles and proposes optional downward-clamped `step_budget`; `policy.py` always re-checks tool name, glob patterns (`denied` beats `allowed`), `safe_workspace_relative` (blocks absolute/UNC/drive/`..`/symlinks), and `outputs/` sandbox confinement.
- **Opaque file handles:** Browser never supplies acting filesystem paths. Uploads are addressed by 32-hex `id` verified against `<id>_<name>` under `workspace/uploads/`; artifacts are addressed by `sha256(name)[:32]`.
- **Identity & CSRF:** `orchestrator/security.py` stores only SHA-256 digests of session and CSRF tokens, hashes passwords with Argon2id (64 MiB default, bounded to `_HASH_SLOTS=2` concurrent hashes to prevent OOM DoS, dummy-hashed on unknown username to avoid timing oracles), and exempts loopback from login failure lockout (`SWB_TRUST_PROXY=1` opts into `X-Forwarded-For` behind nginx).
- **Content Security Policy:** `main.py:176-178` sets `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`. No inline styles or CDN scripts; dynamic widths in the scan console are written via CSSOM (`main.ts:288`).
