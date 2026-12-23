# Coding Conventions & Quality Standards

Verified against the repository state on `2026-12-23`. Workspace root: `sovereign-workbench`.
There is no `pyproject.toml`, `pytest.ini`, `ruff.toml`, `mypy.ini`, `eslint`, `prettier`, or `biome` configuration in this repository. Conventions below reflect what the code actually enforces and where modules diverge.

---

## 1. Python Conventions (`orchestrator/`, `tests/`, root helpers)

### Language & Typing
- **Runtime**: Python 3.11+ (`tests/__pycache__` bytecode in this checkout was built with CPython 3.11; `orchestrator/requirements.txt` does not pin a Python version).
- **Future annotations**: `from __future__ import annotations` is present in **15 of 34** `.py` files under `orchestrator/` (newer modules: `orchestrator/artifacts.py`, `orchestrator/audit.py`, `orchestrator/conversations.py`, `orchestrator/foundry.py`, `orchestrator/hardware.py`, `orchestrator/kb/okf.py`, `orchestrator/main.py`, `orchestrator/planner.py`, `orchestrator/policy.py`, `orchestrator/roles.py`, `orchestrator/router/laya_engine.py`, `orchestrator/runs.py`, `orchestrator/security.py`, `orchestrator/system.py`, `orchestrator/tokenize.py`). The remaining **19** files (including `orchestrator/config.py`, `orchestrator/llm.py`, `orchestrator/registry.py`, `orchestrator/agent/loop.py`, `orchestrator/router/router.py`, `orchestrator/router/rules.py`, and all `orchestrator/tools/*.py`) omit it.
- **Type annotations**: Newer modules annotate parameters and return types using built-in generics (`list[dict]`, `dict[str, set[str]]`, `X | None`, `Annotated[str | None, Cookie()]`). Older modules use looser annotations (`callable` in `orchestrator/tools/base.py`, untyped `list`/`dict` fields on dataclasses in `orchestrator/registry.py` and `orchestrator/router/router.py`).
- **Dataclasses**: Policy, role, routing, and model records use `@dataclass` / `@dataclass(frozen=True)`. Immutable value objects (`Principal`, `PersonaPolicy`, `Workstation`, `QuickTask`, `RoleBundle`, `Concept`) are frozen; mutable pipeline state (`ModelEntry`, `RoutingDecision`, `Preflight`, `DraftResult`, `Tool`) are non-frozen.
- **Dependency minimalism**: `orchestrator/requirements.txt` declares `fastapi>=0.110`, `uvicorn[standard]>=0.29`, `httpx>=0.27`, `pyyaml>=6.0`, `python-docx>=1.1`, `openpyxl>=3.1`, `python-pptx>=0.6`, `python-multipart>=0.0.9`, `argon2-cffi>=23.1`, and `Pillow>=10.0`. Optional ML dependencies (`laya`) are kept out of base requirements and documented for `orchestrator/requirements-routing.txt`. Pure-logic modules (`orchestrator/router/router.py`, `orchestrator/kb/okf.py`, `orchestrator/planner.py`) use local imports inside functions for optional/heavy subsystems (`system`, `llm`, `yaml`) so core routing and tests stay importable without extra runtimes.

### Naming & Structure
- **Modules/files**: `snake_case.py`.
- **Classes/dataclasses/exceptions**: `PascalCase` (`PersonaPolicy`, `AuthStore`, `DraftResult`, `ApiError`, `AuditIntegrityError`).
- **Env-driven config constants**: `UPPER_SNAKE` in `orchestrator/config.py` (e.g., `OLLAMA_BASE`, `VRAM_BUDGET_GB`, `MAX_STEPS`, `MAX_WALL_CLOCK_S`, `LAYA_MODE`, `LAYA_REQUIRED`, `INFERENCE_SSH`, `COOKIE_SECURE`).
- **Module-private helpers & compiled regexes**: leading underscore (`_PERSONA_RE`, `_CONTROL_RE`, `_FOLDER_RE`, `_HASH_SLOTS`, `_clean_text`, `_extract_json`, `_safe_upload_name`).
- **Section dividers**: Inline ASCII banners `# --- section name ---` separate logical blocks in `orchestrator/main.py`, `orchestrator/audit.py`, `orchestrator/foundry.py`, `orchestrator/config.py`, `orchestrator/system.py`, `frontend/src/views.ts`, and `frontend/src/main.ts`.
- **Imports**: Standard library, third-party, then relative package imports (`. import config`, `from .policy import ...`). Tests prepend repo root to `sys.path` with `# noqa: E402` on subsequent imports when intended to be runnable via `python -m tests.<module>`.

### Docstring Style
- **Design-rationale module docstrings**: Security-critical and repair-pass modules open with multi-paragraph reStructuredText-styled docstrings explaining *why* a boundary exists, what it does **not** prove, and design rules (using double-backticks `` ``...`` `` and underline headings like `What the chain proves` in `orchestrator/audit.py`, `What makes it safe here` in `orchestrator/foundry.py`, `Scope / What it is NOT / Storage / Ownership` in `orchestrator/conversations.py`, and `Why this module exists` in `orchestrator/tokenize.py`).
- **Minimal docstrings**: Early helper modules (`orchestrator/tools/base.py`, `orchestrator/router/rules.py`) use one- to two-line docstrings or omit function docstrings entirely.
- **Line-level comments**: Prefer explaining failure modes and invariants over restating code (e.g., explaining why `anchor_path()` is computed per call in `orchestrator/audit.py` rather than cached at import time, or why `BatchMode=yes` is mandatory in `orchestrator/system.py`).

### Exception Handling & `noqa`
- **Custom exception hierarchy**:

| Class | Base | File | Purpose |
|-------|------|------|---------|
| `ApiError` | `fastapi.HTTPException` | `orchestrator/main.py` (L55) | Structured HTTP error with `code`, `detail`, `next_step`, and `extra` |
| `ArtifactError` | `ValueError` | `orchestrator/artifacts.py` (L35) | Invalid/missing opaque artifact ID |
| `ConversationError` | `ValueError` | `orchestrator/conversations.py` (L62) | Malformed username/ID, cross-user access, missing conversation, bad role |
| `DraftError` | `ValueError` | `orchestrator/foundry.py` (L94) | Role Foundry validation/ceiling/lifecycle refusal naming offending field |
| `PolicyError` | `ValueError` | `orchestrator/policy.py` (L30) | Missing, invalid, or schema-violating role bundle |
| `AuditIntegrityError` | `RuntimeError` | `orchestrator/audit.py` (L57) | Broken hash chain, malformed tail, or anchor mismatch |
| `RegistryError` | `RuntimeError` | `orchestrator/registry.py` (L42) | Missing, invalid, or schema-violating `models/registry.yaml` |

- **Broad catches**: Across `orchestrator/*.py` and `orchestrator/**/*.py`, there are **29** `except Exception` blocks, **22** annotated with `# noqa: BLE001` (total **39** `noqa` annotations across `orchestrator/` and `tests/`). Intentional broad catches degrade gracefully and record the failure reason (`orchestrator/router/laya_engine.py`, `orchestrator/router/router.py`, `orchestrator/main.py` `_run_stream()`, `orchestrator/tokenize.py`, `orchestrator/tools/ocr_vision.py`).

---

## 2. HTTP Error Taxonomy & Honest Error Messaging

### Structured `ApiError` Format (`orchestrator/main.py` L55-L68)
Endpoints in `orchestrator/main.py` raise `ApiError(status_code, code, detail, next_step=None, **extra)`, serialized by `_api_error_handler` as:

```json
{
  "error": {
    "code": "PLAN_PREFLIGHT_BLOCKED",
    "detail": "Human-readable explanation of what failed and why.",
    "next": "Actionable operator recovery step or null."
  }
}
```

Stable `UPPER_SNAKE` error codes let the browser branch without parsing prose, `detail` explains the refusal, and `next` tells the operator how to recover. Extra kwargs (such as `audit_record`) are merged directly into `body["error"]`.

### Complete `ApiError` Code Registry (`orchestrator/main.py`)

| Status | Code | Line(s) | Trigger |
|--------|------|---------|---------|
| 400 | `UNSAFE_FILENAME` | L328 | Empty, overlong, control-char, traversal, colon, or disallowed upload suffix |
| 400 | `UPLOAD_PATH_REJECTED` | L465 | Resolved upload path escapes `config.UPLOADS` |
| 400 | `ATTACHMENT_PATH_REJECTED` | L499 | `safe_workspace_relative()` rejects attachment path |
| 400 | `ATTACHMENT_OUTSIDE_UPLOADS` | L504 | Attachment resolves outside `config.UPLOADS` |
| 400 | `ATTACHMENT_MISSING` | L507 | Referenced upload file no longer exists |
| 400 | `ATTACHMENT_ID_MISMATCH` | L510 | Stored filename does not start with `<id>_` |
| 400 | `CONVERSATION_RENAME_REFUSED` | L629 | Empty or invalid title/conversation on `PATCH /api/conversations/{id}` |
| 400 | `FOLDER_NAME_REJECTED` | L679 | Output folder fails `_FOLDER_RE` |
| 400 | `FOLDER_NAME_REQUIRED` | L703 | Blank output folder name on `POST /api/output-folders` |
| 400 | `FOLDER_PATH_REJECTED` | L708 | Resolved output folder escapes `config.OUTPUTS` |
| 401 | `INVALID_CREDENTIALS` | L255 | Failed username/password check on `POST /api/auth/login` |
| 403 | `PERSONA_NOT_ASSIGNED` | L286 | Requested role not in `principal.personas` |
| 403 | `ADMIN_REQUIRED` | L1140 | Non-admin hitting Role Foundry endpoints (local `require_admin` in `main.py`) |
| 404 | `ARTIFACT_NOT_FOUND` | L532 | Unknown or invalid opaque artifact ID |
| 404 | `CONVERSATION_NOT_FOUND` | L601, L615, L642, L654 | Missing, malformed, or other user's conversation |
| 404 | `PLAN_NOT_FOUND` | L895 | Unknown, expired (15 min), already-consumed, or other user's parked plan |
| 409 | `NO_ROLES_AVAILABLE` | L216 | No selectable role bundles found during setup |
| 409 | `ADMIN_ALREADY_EXISTS` | L223, L233 | Setup called when an active admin already exists (pre-check and race catch) |
| 409 | `ROLE_NOT_SELECTABLE` | L299 | Bundle `status` not in `SELECTABLE_STATUSES` (`seed`, `active`, `approved`) |
| 413 | `UPLOAD_TOO_LARGE` | L472 | Streamed upload exceeds `config.MAX_UPLOAD_BYTES` (default 100 MB) |
| 422 | `ROLE_BUNDLE_INVALID` | L296 | `PolicyError` loading `role.yaml` or `workstation.yaml` |
| 422 | `PLAN_PREFLIGHT_BLOCKED` | L842, L946 | `planner.validate()` returned verdict `blocked` |
| 422 | `DRAFT_REJECTED` | L1176 | `DraftError` during `POST /api/roles/draft` |
| 422 | `INSTALL_REJECTED` | L1197 | `DraftError` during `POST /api/roles/install` |
| 422 | `APPROVE_REJECTED` | L1216 | `DraftError` during `POST /api/roles/approve` |
| 500 | `SESSION_CREATE_FAILED` | L239 | Admin created but immediate session creation returned `None` |
| 500 | `REGISTRY_UNREADABLE` | L363 | `RegistryError` loading `models/registry.yaml` |
| 503 | `ROUTER_UNAVAILABLE` | L809 | Unexpected failure computing initial preview route in `POST /api/chat` |

### Streaming (NDJSON) & Client Error Codes
Emitted as `{"type": "error", "code": "...", "error": "...", "next": "..."}`:
- `RUN_FAILED` — `orchestrator/main.py` L774, L989 (includes `audit_record`)
- `NO_ELIGIBLE_MODEL` — `orchestrator/agent/loop.py` L95
- `WALL_CLOCK_EXHAUSTED` — `orchestrator/agent/loop.py` L110
- `MODEL_UNAVAILABLE` — `orchestrator/agent/loop.py` L132
- `BUDGET_EXHAUSTED` — `orchestrator/agent/loop.py` L194
- `STREAM_INCOMPLETE` — `frontend/src/api.ts` L112 (malformed NDJSON lines detected on client)

### Honest-Error & Honest-Reporting Rules
Code across backend and frontend consistently refuses to fabricate metrics, certainty, or capabilities:
- **Unmeasurable inputs**: `orchestrator/tokenize.py` returns `state: "pending", tokens: None` for images/PDFs and `state: "unavailable", tokens: None` when Ollama fails (never byte-length estimates or `0`). Empty whitespace-only text returns `state: "counted", tokens: 0`.
- **Missing hardware probes**: `orchestrator/system.py` uses `UNAVAILABLE = "unavailable"` instead of zeroing fields, names SSH failures explicitly (`gpu_inference_error()`), and labels `SWB_PROFILE` overrides as `"operator override"` instead of probe output.
- **Unchecked plans & degraded engines**: `orchestrator/router/router.py` emits `preflight.verdict = "unchecked"` when no policy is supplied. `orchestrator/router/laya_engine.py` reports exact states (`not-installed`, `required-but-missing`, `ready`, `active`, `degraded`, `disabled`).
- **Egress drill**: `POST /api/sovereignty/drill` returns `egress_reachable` or `blocked_unverified` — explicitly stating that a failed outbound request does **not** prove an air gap.
- **Audit checkpoints**: `audit.checkpoint()` embeds a `limitation` field explaining that the anchor resides on the same disk as the JSONL log.
- **Step budget provenance**: `policy.resolve_step_budget()` returns `(effective_steps, source)` where `source` distinguishes `role_default`, `operator`, `clamped_to_role_ceiling`, and `clamped_to_minimum`.
- **OCR tiling mode**: `orchestrator/tools/ocr_vision.py` returns `(text, mode)` so outputs disclose `"section-scoped fallback (...; page not tiled)"` instead of claiming tiling occurred.
- **In-band tool errors**: Tool functions in `orchestrator/tools/exec_sandbox.py` and `orchestrator/tools/ocr_vision.py` return `"error: ..."` strings rather than raising unhandled exceptions into the agent loop.

### Error-Handling Inconsistency (Verified)
- `orchestrator/security.py` dependencies (`enforce_login_rate_limit` L287, `current_principal` L323, `require_admin` L331, `require_csrf` L337) raise bare FastAPI `HTTPException` (`{"detail": "..."}`) rather than `ApiError` (`{"error": {"code", "detail", "next"}}`).
- The frontend `readError()` helper in `frontend/src/api.ts` (L28-L32) works around both shapes: `body.error?.detail ?? body.detail ?? ...`.
- `require_admin` is **duplicated**: `orchestrator/security.py` L331 raises `HTTPException(403, "Administrator role required")`, while `orchestrator/main.py` L1136 redefines `require_admin` locally to raise `ApiError(403, "ADMIN_REQUIRED", ...)`.

---

## 3. FastAPI Auth, CSRF & Middleware Conventions

### Route Protection Matrix (40 routes in `orchestrator/main.py`)
- **Unauthenticated (5 routes)**: `GET /` (L186), `GET /api/health` (L191), `GET /api/auth/status` (L198), `POST /api/auth/setup` (L211, rate-limited), `POST /api/auth/login` (L248, rate-limited).
- **Authenticated read (`Depends(current_principal)`, 15 routes)**: `GET /api/me`, `GET /api/roles`, `GET /api/roles/diagnostics`, `GET /api/registry`, `GET /api/system`, `GET /api/artifacts`, `GET /api/artifacts/{artifact_id}/download`, `GET /api/conversations`, `GET /api/conversations/{conversation_id}`, `GET /api/output-folders`, `GET /api/activity`, `GET /api/runs/pending`, `GET /api/audit`, `GET /api/audit/verify`, `GET /api/audit/checkpoint`.
- **Authenticated + CSRF (`Depends(require_csrf)`, 16 routes)**: `POST /api/auth/logout`, `POST /api/hardware/scan`, `POST /api/setup/seal`, `POST /api/upload`, `POST /api/conversations`, `POST /api/conversations/{conversation_id}/run`, `PATCH /api/conversations/{conversation_id}`, `POST /api/conversations/{conversation_id}/messages`, `DELETE /api/conversations/{conversation_id}`, `POST /api/output-folders`, `POST /api/chat`, `POST /api/chat/plan`, `POST /api/audit/provision`, `POST /api/sovereignty/drill`, `POST /api/tasks`, and **anomalously** `GET /api/tasks` (L1076, read endpoint guarded by CSRF).
- **Admin read (`Depends(require_admin)`, 1 route)**: `GET /api/roles/catalogue` (L1157).
- **CSRF + Admin write (`Depends(require_csrf_admin)`, 3 routes)**: `POST /api/roles/draft` (L1169), `POST /api/roles/install` (L1184), `POST /api/roles/approve` (L1204). Ordering is deliberate: `require_csrf` resolves the session and checks CSRF before `require_admin` verifies `system_role == "admin"`.

### HTTP Security Headers Middleware (`orchestrator/main.py` L169-L183)
Applied to every response:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`
- `Strict-Transport-Security`: `max-age=31536000; includeSubDomains` if `config.COOKIE_SECURE`, else `max-age=0`
- `Cache-Control: no-store` on all `/api/*` paths (`no-cache` on `GET /`)
- FastAPI OpenAPI docs disabled (`docs_url=None, redoc_url=None` at L46).

---

## 4. TypeScript & Frontend Conventions (`frontend/src/`, `package.json`, `tsconfig.json`)

### Package & Compiler Configuration
- **`package.json`**: `"type": "module"`, `"packageManager": "bun@1.4.2"`, runtime deps `gsap@^3.15.0` and `playwright@^1.63.0`, devDeps `@types/bun@^1.4.2` and `typescript@^7.0.2`.
  - Scripts: `build` (`bun run scripts/build.ts`), `check` (`tsc --noEmit`), `test` (`bun test`), `dev:ui`, `dev` (`bun run scripts/dev.ts`).
- **`tsconfig.json`**: Targets `ES2022`, `module: "ESNext"`, `moduleResolution: "Bundler"`, `lib: ["ES2022", "DOM", "DOM.Iterable"]`, `types: ["bun"]`, includes `frontend/src/**/*.ts`, `scripts/**/*.ts`, `tests/frontend/**/*.ts`.
- **Maximum strictness enabled**: `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `skipLibCheck: true`.
- **Zero `any` escapes**: Verified zero `: any` or `as any` annotations across all `frontend/src/*.ts` files.

### Module Responsibilities & Line Counts
- `frontend/src/types.ts` (530 lines): Type aliases (`export type ... = { ... }`, never `interface`) mirroring backend payloads.
- `frontend/src/api.ts` (267 lines): Single `fetch` wrapper (`request<T>`) + NDJSON `AsyncGenerator` (`stream()`), custom `ApiError` class, `X-CSRF-Token` injection on non-GET requests (and `GET /api/auth/status`), `credentials: "same-origin"`, and `setUnauthorizedHandler()` callback for mid-session 401 expiry.
- `frontend/src/domain.ts` (104 lines): Pure presentation helpers (`escapeHtml`, `formatBytes`, `relativeTime`, `verdictLabel`, `verdictClass`, `stepBudgetSourceLabel`, `requestedStepBudget`). Never re-derives model fit.
- `frontend/src/state.ts` (303 lines): Central mutable `state: UiState` singleton, `TAB_META`, `currentRole()`, `selectableRoles()`, `resetRun()`, `emptyFoundry()`, `emptyScan()`. Note: `emptyFoundry` is a function declaration (not arrow `const`) to avoid TDZ initialization errors.
- `frontend/src/views.ts` (1520 lines): Pure string-template HTML builders (`icon`, `historyRail`, `historyView`, `timelineView`, etc.). Uses **296** `escapeHtml()` calls and **0** `innerHTML` assignments.
- `frontend/src/main.ts` (2188 lines): Shell rendering, event delegation (`data-action`, `data-tab`, `data-resize`, `data-open-conversation`), GSAP transitions respecting `prefers-reduced-motion: reduce`, live aria regions (`#sr-status`, `#sr-alert`), resizable rail drag handling (mutates CSS custom properties directly during drag to avoid tearing down pointer-captured DOM), **8** `innerHTML` assignments, and **79** `escapeHtml()` calls.
- `frontend/src/app.css` (966 lines): Single stylesheet copied verbatim to `ui/css/style.css`.

### Browser Storage Keys
- `sessionStorage`: `karkhana_csrf`, `karkhana_rail_l`, `karkhana_rail_r`.
- `localStorage`: `karkhana_w_l`, `karkhana_w_r`, `karkhana_onboarding_v3` (referenced in `frontend/src/main.ts`).

### Server-Is-Authority Rule
- The browser never computes model fit (`domain.ts` contains no `modelFit` logic; `views.ts` renders server-provided `ModelAdvice`).
- The browser never enforces role step-budget ceilings (`requestedStepBudget()` is a UX clamp only; `views.ts` renders `state.stepBudgetApplied` returned by the server).
- Reopening a conversation sets `state.replayId` and `state.sessionOpen = true` (read-only), never `state.conversationId`, so subsequent runs cannot append into historical transcripts.
- Audit-spine event types (`preflight`, `plan_approved`, `grounding`, `final`, `error`) are unconditionally rendered and cannot be toggled off by trace chips.

### `ui/` Build-Artifact Rule
- **`ui/` is generated output — never hand-edit it.** Source lives in `frontend/index.html` and `frontend/src/*`.
- `scripts/build.ts` deletes and recreates `frontend/dist/`, bundles `frontend/src/main.ts` with `Bun.build` (`minify: true`, `sourcemap: "linked"`, `target: "browser"`), copies `frontend/src/app.css` to `frontend/dist/css/app.css` and `ui/css/style.css`, copies `app.js` and `app.js.map` to `ui/js/`, and writes `ui/index.html` with 12-char SHA-256 cache-busting query strings (`/css/style.css?v=<hash>`, `/js/app.js?v=<hash>`).
- **Guardrail**: `tests/test_repo_integrity.py::test_generated_ui_is_current_with_the_frontend_sources` fails if `ui/index.html` is missing or older than any file in `frontend/src/`. Current mtime check passes (`ui/index.html` `2026-11-07T05:11:25.299Z` vs newest source `views.ts` `2026-11-07T05:11:24.765Z`).
- **Build caveat**: `scripts/build.ts` does **not** copy `frontend/index.html` to `frontend/dist/index.html`, although `scripts/dev.ts` serves files out of `frontend/dist/`.
- `.gitignore` explicitly ignores `frontend/dist/` and `*.bak` (added after a stale `.bak` was previously committed inside `ui/`).

---

## 5. Security Patterns

- **Password hashing & DoS cap (`orchestrator/security.py`)**: Argon2id (`time_cost=3`, `memory_cost=65536` KiB default via `ARGON2_MEMORY_KIB`, `parallelism=2`). Global `_HASH_SLOTS = threading.Semaphore(int(os.getenv("AUTH_HASH_CONCURRENCY", "2")))` bounds concurrent hashes. Non-existent usernames still execute `PASSWORD_HASHER.hash(password)` for timing parity.
- **Sessions & CSRF (`orchestrator/security.py`)**: Random opaque tokens (`secrets.token_urlsafe(32)`), only SHA-256 digests stored in SQLite (`auth.sqlite3`, `chmod 0o600`, `PRAGMA foreign_keys=ON`). CSRF tokens derived via HMAC-SHA256 using a 32-byte `.key` sidecar and compared with `hmac.compare_digest`. Cookies are `HttpOnly`, `SameSite=strict`, `path=/`, and `Secure` when `COOKIE_SECURE=1`.
- **Login lockout (`orchestrator/security.py`)**: 5 failures in 300s per client key. Loopback peers (`127.0.0.1`, `::1`, `localhost`) are exempt from both check and recording so a local operator cannot lock themselves out. `X-Forwarded-For` is ignored unless direct peer is loopback AND `SWB_TRUST_PROXY=1`.
- **Workspace path confinement (`orchestrator/policy.py`, `orchestrator/tools/exec_sandbox.py`, `orchestrator/tools/ocr_vision.py`)**: `safe_workspace_relative()` rejects empty/overlong/control-char paths, drive/UNC prefixes, `..` traversal, symlinks along every prefix component, and escapes past `config.WORKSPACE.resolve()`. Uploads are prefixed with `<uuid4.hex>_` and validated via `ATTACHMENT_ID_MISMATCH`. Artifacts are listed/downloaded only by opaque 32-hex SHA-256-derived IDs. Sandbox execution and tests are restricted to `outputs/`.
- **Role Foundry 3-clamp compiler (`orchestrator/foundry.py`)**: (1) Tool grants come strictly from `TOOL_CATALOGUE` (`web_*` prefixes rejected outright); (2) new roles cannot exceed the union of installed roles' `tools_allowed` or read paths covering any installed role's `denied_paths` (glob-prefix check); (3) `status` is forced to `"draft"` (non-selectable) and `autonomy` to `"L1"` until an admin calls `POST /api/roles/approve`.
- **Hash-chained audit ledger (`orchestrator/audit.py`)**: Append-only JSONL with `prev_hash`, monotonic `sequence`, SHA-256 over canonical sorted JSON, `fsync()`, cross-platform `_FileLock` (`msvcrt.locking` on Windows, `fcntl.flock` on POSIX), and sidecar `.head.json` anchor resolved dynamically via `anchor_path()` to detect suffix truncation. Refuses to append on corrupted tail or anchor mismatch.
- **Docker sandbox (`orchestrator/tools/exec_sandbox.py`)**: `_docker_command()` emits `--rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges --memory 1g --cpus 1 --pids-limit 128 --tmpfs /tmp:rw,noexec,nosuid,size=64m` with `outputs:rw` and `uploads:ro`. Note: default `config.SANDBOX_MODE` is `"demo"` (local subprocess restricted to `outputs/` with 30s timeout — explicitly marked not production-safe).
- **Non-interactive SSH probe (`orchestrator/system.py`)**: `_ssh_prefix()` uses `BatchMode=yes`, `StrictHostKeyChecking=accept-new`, and `ConnectTimeout`; key path passed via `-i` and never included in `source` strings.
- **Grounding enforcement (`orchestrator/agent/loop.py`)**: When `policy.citations == "required"`, `_grounded_final()` refuses final answers missing `[source, page]` citations or citing sources/pages/line-ranges absent from retrieved tool observations.

---

## 6. Observed Convention Drift & Defects

Verified directly from repository files during this audit:
1. **Unimported symbols in `orchestrator/main.py`**: `api_setup_seal` (L451) and `api_tasks_post` (L1091) call `datetime.now(timezone.utc)` without importing `datetime`/`timezone`; `api_tasks_get` (L1082) and `api_tasks_post` (L1088, L1093) call `yaml.safe_load` / `yaml.dump` without importing `yaml`. Calling these routes raises `NameError`.
2. **CSRF on a `GET` route**: `GET /api/tasks` (`orchestrator/main.py` L1076) uses `Depends(require_csrf)` instead of `Depends(current_principal)`, breaking the read-vs-write CSRF convention.
3. **Duplicate `require_admin`**: Defined in both `orchestrator/security.py` (L331, `HTTPException`) and `orchestrator/main.py` (L1136, `ApiError`).
4. **License/registry drift in `models/registry.yaml`**: Lines 202-214 contain an appended `llama3:8b` entry (`license: Llama-3`, `notes: Demo appended model.`), left behind by `demo_driver.js`. This contradicts `models/registry.yaml` L30 and `orchestrator/main.py` L381, which claim every entry is Apache-2.0 or MIT.
5. **Broken rasteriser guard in `orchestrator/tools/ocr_vision.py`**: `_rasteriser()` (L123-L130) checks `("fitz", "PIL.Image")` and returns `"fitz"` when PyMuPDF is installed, but `_tiled_read()` (L143) checks `if _rasteriser() != "PIL.Image":`, forcing the `"no rasteriser installed; page not tiled"` fallback even when Pillow is installed. Also, the module docstring (L25-L26) still claims Pillow is not a declared dependency even though `orchestrator/requirements.txt` L33 declares `Pillow>=10.0`.
6. **Hardcoded demo credentials in helper scripts**: `provision_user.py` (L10-L11), `update_user.py`, `demo_driver.js` (L106-L107), and `final_comprehensive_jury_verification.js` (L74-L75) contain literal `demo_user` / `demo_password` (and `provision_user.py` sets `system_role='admin'`).
7. **Stale comment in `orchestrator/requirements-dev.txt`**: Mentions "two of the four suites" when `tests/` now contains 8 Python test files.
8. **Hardcoded personal path in `final_comprehensive_jury_verification.js`**: `ARTIFACT_DIR` (L5) points to `C:/Users/sansk/.gemini/antigravity-ide/brain/9a1580d0-0d6e-4e19-b7d8-34834d791220`.
