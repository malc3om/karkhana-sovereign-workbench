# Technology Stack

**Focus:** Verified runtime, dependency, model-registry, container, and build stack for `sovereign-workbench` (KARKHANA).  
**Verified against source:** 2026-12-23 (app version `0.3.0` in `orchestrator/main.py:45`, npm package version `0.2.0` in `package.json:3`).

---

## 1. Languages & Runtimes

| Layer | Language / Runtime | Declared / Pinned Version | Source | Notes |
|---|---|---|---|---|
| Backend API & Orchestrator | Python | `python:3.11-slim` (Docker) | `docker/Dockerfile.orchestrator:3` | No `pyproject.toml`, `.python-version`, or `uv.lock` present in repo. Dev host verified at `Python 3.11.9`. |
| Sandbox Runtime | Python | `python:3.11-slim` (Docker) | `sandbox/Dockerfile:3` | Non-root user `sandbox_user`; `ENTRYPOINT ["python"]`. |
| Frontend Language | TypeScript | `^7.0.2` (resolved `7.0.2`) | `package.json:19`, `bun.lock:65` | `tsconfig.json` targets `ES2022`, `module: ESNext`, `moduleResolution: Bundler`, `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `types: ["bun"]`. |
| JS Runtime / Bundler / Test Runner | Bun | `bun@1.4.2` (`@types/bun: ^1.4.2`) | `package.json:6,18`, `bun.lock:25` | Dev host verified at `1.4.2`. `Bun.build` bundles `frontend/src/main.ts` to `ui/js/app.js`. |
| Styling | Vanilla CSS | — | `frontend/src/app.css` (103,824 bytes) | Custom dark design system; copied verbatim to `ui/css/style.css` by `scripts/build.ts:34`. No Tailwind/PostCSS/Sass. |
| Edge Proxy | Nginx | `nginx:alpine` (unpinned) | `docker/docker-compose.yml:81` | Configured via `docker/nginx.conf`. |
| Local Inference Daemon | Ollama | `ollama/ollama:latest` (unpinned) | `docker/docker-compose.yml:17` | `docs/01-research-and-tech-stack.md:124` requires **Ollama ≥ 0.12.7** for `qwen3-vl` tags; not pinned in Compose or checked at runtime. |
| Vector DB Container (Unused) | Qdrant | `qdrant/qdrant:latest` (unpinned) | `docker/docker-compose.yml:75` | Declared in Compose and `docker/offline-bundle.md:9`, but not imported or called by any Python module. |
| Browser Automation / Scripts | Node/Bun + Playwright | `playwright@^1.63.0` (resolved `1.63.0`) | `package.json:14`, `bun.lock:61` | Used by standalone root verification scripts `demo_driver.js` and `final_comprehensive_jury_verification.js`. |
| Shell / Ops Scripts | Bash & PowerShell | — | `gpu-host/*.sh`, `gpu-host/tunnel.ps1`, `monitor/setup-firewall.sh`, `scripts/build_offline_bundle.sh`, `scripts/start-local.ps1` | Linux/Ubuntu 22.04 target for GPU pod (`gpu-host/README.md:49`), Windows OpenSSH for tunnels. |

---

## 2. Python Dependencies by Category

There is no `pyproject.toml` or lockfile for Python; dependencies are split across three `requirements*.txt` files plus `sandbox/Dockerfile`.

### 2.1 Core Orchestrator (`orchestrator/requirements.txt`)

| Category | Package | Constraint | Where Used | Purpose |
|---|---|---|---|---|
| Web Framework | `fastapi` | `>=0.110` | `orchestrator/main.py:21-23`, `orchestrator/security.py:24` | REST API, cookie/header deps, `StreamingResponse` (NDJSON), `StaticFiles`, `FileResponse`, Pydantic validation (`pydantic` transitive). |
| ASGI Server | `uvicorn[standard]` | `>=0.29` | `docker/Dockerfile.orchestrator:37`, `gpu-host/start-pod.sh:76`, `scripts/start-local.ps1:14`, `package.json:10` | Serves `orchestrator.main:app` on port `8000`. |
| HTTP Client | `httpx` | `>=0.27` | `orchestrator/llm.py:6`, `orchestrator/hardware.py:664`, `orchestrator/tokenize.py:36`, `orchestrator/main.py:1051` | Sole client for Ollama HTTP endpoints, sovereignty egress drill, and `fastapi.testclient.TestClient` in tests. |
| Config / YAML | `pyyaml` | `>=6.0` | `orchestrator/registry.py:104`, `orchestrator/roles.py:21`, `orchestrator/policy.py:16`, `orchestrator/foundry.py:41` | Parses `models/registry.yaml`, `roles/*/role.yaml`, `roles/*/workstation.yaml`; emits Foundry-compiled YAML. |
| Multipart Uploads | `python-multipart` | `>=0.0.9` | `orchestrator/main.py:457` | Required by FastAPI for `UploadFile = File(...)` on `POST /api/upload`. |
| Password Hashing | `argon2-cffi` | `>=23.1` | `orchestrator/security.py:22-23` | Argon2id password hashing and verification (`PasswordHasher`). |
| Deliverable: Word | `python-docx` | `>=1.1` | `orchestrator/tools/gen_docs.py:35-36` (lazy), `kb/ingest.py:33`, `create_template.py:1-3` | Generates `.docx` approval notes from optional `workspace/templates/mrpl_approval_template.docx`; ingests `.docx` into KB. |
| Deliverable: Excel | `openpyxl` | `>=3.1` | `orchestrator/tools/gen_docs.py:101` (lazy) | Generates `.xlsx` workbooks with live `=SUM(...)` formula. |
| Deliverable: PowerPoint | `python-pptx` | `>=0.6` | `orchestrator/tools/gen_docs.py:135` (lazy) | Generates `.pptx` decks paginated at 8 bullets/slide. |
| Rasterisation / Tiling | `Pillow` | `>=10.0` | `orchestrator/tools/ocr_vision.py:149` (lazy), `tests/test_agent_loop.py:266` | Crops images into 3 overlapping horizontal bands (`overlap=0.08`) for NEW-T1 tiled VLM reads. |

### 2.2 Optional Routing Lane (`orchestrator/requirements-routing.txt`)

| Category | Package | Constraint | Notes |
|---|---|---|---|
| Semantic L1 Classifier | `laya` | `>=0.1` (`orchestrator/requirements-routing.txt:11`) | Excluded from `orchestrator/requirements.txt` and `docker/Dockerfile.orchestrator` because it pulls `torch`. **Version drift:** `scripts/build_offline_bundle.sh:16,42` pins `laya==0.3.21` and downloads `convaiinnovations/laya`, while `orchestrator/requirements.txt:18` and `orchestrator/router/laya_engine.py:3` cite `github.com/NandhaKishorM/laya`. |

### 2.3 Dev / Test (`orchestrator/requirements-dev.txt`)

| Package | Constraint | Notes |
|---|---|---|
| `pytest` | `>=8.0` | Single supported Python test runner (`python -m pytest tests -q`). `unittest discover` misses bare test functions in `tests/test_router.py` and `tests/test_agent_loop.py` (`orchestrator/requirements-dev.txt:2-8`). |

### 2.4 Undeclared / Optional Imports Observed in Code

| Package | Imported In | Status |
|---|---|---|
| `pypdf` | `kb/ingest.py:26` | Optional `try/except ImportError`; PDFs skipped if absent. |
| `fitz` (PyMuPDF) | `orchestrator/tools/ocr_vision.py:124` | Checked in `_rasteriser()` before `PIL.Image`, but **never used** in `_tiled_read()` (which checks `!= "PIL.Image"` and falls back if `fitz` wins!). |
| `huggingface_hub` | `scripts/build_offline_bundle.sh:22` | Used only in offline bundle builder script to snapshot Laya model weights. |

### 2.5 Sandbox Container Packages (`sandbox/Dockerfile`)

- System packages: `gcc`, `libgomp1` (`sandbox/Dockerfile:5-6`).
- Python packages (unpinned): `pytest`, `numpy`, `pandas`, `sympy`, `matplotlib` (`sandbox/Dockerfile:8`).

### 2.6 Notable Absences (Previously Misstated / Rejected)

- **No `ollama` Python SDK** — all Ollama calls use `httpx` directly against REST/OpenAI-compat routes.
- **No `qdrant-client`, `litellm`, `langchain`, `langgraph`, `crewai`, `smolagents`, `needle`, `torch`, or `transformers`** in core requirements or `orchestrator/` imports.
- **No `sqlite` third-party ORM** — auth store uses stdlib `sqlite3` (`orchestrator/security.py:14`).
- **No external cryptography library beyond `argon2-cffi`** — HMAC, SHA-256, and CSPRNG use stdlib `hashlib`, `hmac`, and `secrets`.

---

## 3. Frontend & JS/TS Dependencies (`package.json`, `bun.lock`)

| Dependency | Type | Semver | Locked Version | Usage |
|---|---|---|---|---|
| `gsap` | runtime | `^3.15.0` | `3.15.0` | Bundled into `ui/js/app.js`; imported only in `frontend/src/main.ts:1` (`gsap.fromTo`, `gsap.timeline`). No GSAP plugins registered. |
| `playwright` | runtime | `^1.63.0` | `1.63.0` (`playwright-core@1.63.0`) | Used only by root scripts `demo_driver.js` and `final_comprehensive_jury_verification.js` — not imported by `frontend/src/`. |
| `@types/bun` | dev | `^1.4.2` | `1.4.2` (`bun-types@1.4.2`, `@types/node@26.6.2`) | Type definitions for Bun build/dev/test scripts. |
| `typescript` | dev | `^7.0.2` | `7.0.2` (platform-specific `@typescript/typescript-*`) | Type-checking via `bun run check` (`tsc --noEmit`). |

**Zero `marked` dependency:** Earlier docs claimed a vendored `marked` markdown parser; no reference to `marked` exists in `package.json`, `bun.lock`, `frontend/`, or `ui/`.

### Build & Serving Pipeline

1. `scripts/build.ts` clears `frontend/dist/`, runs `Bun.build` on `frontend/src/main.ts` (`target: "browser"`, `minify: true`, `sourcemap: "linked"`) → `frontend/dist/js/app.js` + `app.js.map`.
2. Copies `frontend/src/app.css` → `ui/css/style.css`, `app.js` → `ui/js/app.js`, `app.js.map` → `ui/js/app.js.map`.
3. Computes 12-char SHA-256 content fingerprints and rewrites `/css/style.css?v=<hash>` and `/js/app.js?v=<hash>` in `frontend/index.html` → `ui/index.html`.
4. `orchestrator/main.py:46-49,186-188` serves `ui/index.html` at `/` (`Cache-Control: no-cache`) and mounts `/css`, `/assets`, `/js` via FastAPI `StaticFiles`.
5. `scripts/dev.ts` runs a local `Bun.serve` static server on `127.0.0.1:${UI_PORT:-5173}` serving `frontend/dist/` and proxying `/api/*` to `${API_BASE:-http://127.0.0.1:8000}`.

### Vendored Static Assets (`ui/`)

- **Fonts:** 20 `.woff2` files of `PixelCode` in `ui/assets/fonts/` (`frontend/src/app.css:1-2` loads `PixelCode.woff2` weight 400 and `PixelCode-Medium.woff2` weight 600).
- **Legacy vendor files (unused by `frontend/src/`):** `ui/js/vendor/gsap.min.js`, `ui/js/vendor/ScrollTrigger.min.js`, `ui/js/data.js`, `ui/_archive_v2/`, `ui/_legacy_index.html.bak`. Ignored by `.dockerignore:17-20`.

### Local Persistence (No External DB)

| Store | Format / Engine | Default Path | Owner Module |
|---|---|---|---|
| Auth & sessions | SQLite (`sqlite3`, `PRAGMA foreign_keys=ON`) + 32-byte raw secret `.key` | `workspace/state/auth.sqlite3` (+ `.key`) | `orchestrator/security.py` |
| Audit trail | Append-only JSONL + head anchor JSON + `.lock` file | `logs/audit.jsonl` (+ `logs/audit.head.json`, currently seq `500`) | `orchestrator/audit.py` |
| Conversations | Per-user JSON files (max 200 convos, 500 msgs, 500 events) | `workspace/state/conversations/<user>.json` | `orchestrator/conversations.py` |
| Raw KB | JSONL chunks (`CHUNK=900`, `OVERLAP=120`; currently 9 lines) | `kb/store.jsonl` | `kb/ingest.py`, `orchestrator/tools/kb_search.py` |
| Curated KB (OKF) | Markdown files with YAML frontmatter (6 concepts + `index.md`) | `kb/okf/*.md` | `orchestrator/kb/okf.py` |
| Uploads & Outputs | Filesystem dirs (jailed under `WORKSPACE`) + `.provenance.json` sidecars | `workspace/uploads/`, `workspace/outputs/`, `workspace/templates/` | `orchestrator/main.py`, `orchestrator/artifacts.py`, `orchestrator/tools/gen_docs.py` |
| Pending Plans | In-memory dict (process-local) | — | `orchestrator/runs.py` |
| Onboarding Seal | JSON marker file | `workspace/state/onboarding.sealed` | `orchestrator/main.py:444-452` |

---

## 4. Model Registry (`models/registry.yaml`)

Loaded dynamically by `orchestrator/registry.py` (`Registry.load`). Schema validates `status` ∈ `{approved, pending, retired}` and `devices` ⊆ `{gpu, cpu}`. **Only `enabled: true` AND `status: approved` entries are eligible for routing** (`ModelEntry.approved`, `orchestrator/registry.py:67-68`).

Currently **11 entries** exist in `models/registry.yaml` (**8 approved**, **2 pending**, **1 retired / disabled**):

| Model ID | Family | Capabilities | Rank | VRAM (GB) | Quant | Devices | Enabled | Status | License | Notes |
|---|---|---|---|---:|---|---|---:|---|---|---|
| `qwen3:4b-instruct` | Qwen3 | `fast` | 1 | 3 | `Q4_K_M` | `gpu, cpu` | `true` | `approved` | `Apache-2.0` | Fast lane, L2 router judge (`JUDGE_MODEL`), and T0 CPU fallback. |
| `qwen3:4b` | Qwen3 | `fast` | 2 | 3 | `Q4_K_M` | `gpu, cpu` | `false` | `retired` | `Apache-2.0` | Duplicate of `4b-instruct`; not staged to save SSD space. |
| `qwen3:8b` | Qwen3 | `general, reasoning` | 2 | 6 | `Q4_K_M` | `gpu` | `true` | `approved` | `Apache-2.0` | General workhorse for 8 GB / 16 GB profiles. |
| `qwen3:14b` | Qwen3 | `reasoning, general` | 1 | 10 | `Q4_K_M` | `gpu` | `true` | `approved` | `Apache-2.0` | Heavy lane for 16 GB / 24 GB profiles. |
| `qwen2.5-coder:7b` | Qwen2.5-Coder | `code` | 1 | 6 | `Q4_K_M` | `gpu` | `true` | `approved` | `Apache-2.0` | Coding & data-analysis lane. |
| `qwen3-vl:4b-instruct` | Qwen3-VL | `vision` | 1 | 4 | `Q4_K_M` | `gpu` | `true` | `approved` | `Apache-2.0` | Primary VLM (3.3 GB disk) and fallback for `ocr` lane. |
| `qwen3-vl:8b` | Qwen3-VL | `vision` | 2 | 7 | `Q4_K_M` | `gpu` | `true` | `approved` | `Apache-2.0` | Larger VLM for 8 GB+ profiles (6.1 GB disk); second model for NEW-T2 cross-model agreement. |
| `paddleocr-vl:0.9b` | PaddleOCR-VL | `ocr` | 1 | 1 | `Q4_K_M` | `gpu` | `true` | `pending` | `Apache-2.0` | Unverified GGUF/Modelfile path; no official Ollama tag. Router falls back to `vision` lane (`CAPABILITY_FALLBACK`). |
| `qwen3-embedding:0.6b` | Qwen3-Embedding | `embedding` | 1 | 0 | `Q4_K_M` | `cpu` | `true` | `approved` | `Apache-2.0` | CPU-resident multilingual embedder (Hindi/Kannada). `vram_gb: 0` excludes it from GPU budget. |
| `phi4-mini-instruct:3.8b` | Phi-4 | `fast, general, reasoning` | 3 | 0 | `Q4_K_M` | `cpu` | `true` | `pending` | `MIT` | Designated T0 CPU-only workhorse; pending CPU tok/s validation. |
| `llama3:8b` | Llama3 | `general` | 3 | 5 | `Q4_K_M` | `gpu, cpu` | `true` | `approved` | `Llama-3` | **Demo-appended entry** (`models/registry.yaml:202-214`). Contradicts `orchestrator/main.py:381` API note claiming *"Every approved checkpoint is open-weight and Apache-2.0 or MIT."* |

### Task Class → Capability Mapping (`orchestrator/registry.py:20-38`)

- `conversation`, `doc_summary` → `fast`
- `rag_qa` → `general`
- `code`, `data_analysis` → `code`
- `calculation`, `draft_deliverable` → `reasoning`
- `vision_doc` → `vision`
- `ocr_transcribe` → `ocr` → fallback chain `("vision", "general")`

---

## 5. Container & Airlock Topology (`docker/`, `sandbox/`, `monitor/`)

```text
Host / Operator Browser
   │  http://127.0.0.1:8080 (loopback publish only)
   ▼
[edge] nginx:alpine  (networks: edge, airlock)  ── client_max_body_size 100m; proxy_buffering off; proxy_read_timeout 600s
   │  http://orchestrator:8000
   ▼
┌──────────────────── airlock (Docker internal: true — zero egress) ────────────────────┐
│  [orchestrator] python:3.11-slim (swb-orchestrator)                                   │
│    mounts: ../workspace, ../models/registry.yaml:ro, ../kb, ../logs                   │
│    (optional docker/docker-compose.sandbox.yml mounts /var/run/docker.sock:ro)        │
│    │                                                                                  │
│    ├──▶ [ollama] ollama/ollama:latest (:11434)  vol: ollama_models:/root/.ollama      │
│    └──  [qdrant] qdrant/qdrant:latest (unused)  vol: qdrant_data:/qdrant/storage      │
│                                                                                       │
│  [swb-sandbox:latest] (per-task ephemeral container via `docker run` when enabled)    │
│    --network none --read-only --cap-drop ALL --security-opt no-new-privileges         │
│    --memory 1g --cpus 1 --pids-limit 128 --tmpfs /tmp:rw,noexec,nosuid,size=64m       │
│    mounts: OUTPUTS:/work/outputs:rw, UPLOADS:/work/uploads:ro                         │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

### Three-Layer Sovereignty Controls (`monitor/README.md`, `monitor/setup-firewall.sh`)

1. **Layer 1 — Network topology:** `airlock` Docker network with `internal: true` (`docker/docker-compose.yml:11-12`). Only `edge` bridges `edge` and `airlock`.
2. **Layer 2 — Host firewall:** `monitor/setup-firewall.sh` installs iptables chain `SWB_EGRESS` on `br-sovereign_workbench-airlock`, allowing `ESTABLISHED,RELATED` and RFC1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), logging with prefix `SWB_BLOCKED_EGRESS `, and dropping everything else.
3. **Layer 3 — Witness (documented, not wired in code):** `monitor/README.md` prescribes `dmesg -w`, Zeek `conn.log`, or Falco eBPF rules; no WebSocket or `logs/egress.log` tailer exists in `orchestrator/main.py`.

### Config Default Drift Across Deployment Layers

| Variable | `orchestrator/config.py` default | `docker/Dockerfile.orchestrator` ENV | `docker/docker-compose.yml` | `gpu-host/start-pod.sh` | `scripts/start-local.ps1` |
|---|---|---|---|---|---|
| `COOKIE_SECURE` | `0` | `0` | `1` | `0` | `0` |
| `SANDBOX_MODE` | `demo` (subprocess!) | `disabled` | `disabled` (`docker` with override compose) | `disabled` | *(inherits `demo`)* |
| `LAYA_ENABLED` | `auto` | `0` | `${LAYA_ENABLED:-auto}` | `auto` | *(inherits `auto`)* |
| `OLLAMA_BASE` | `http://127.0.0.1:11434` | *(default)* | `http://ollama:11434` | `http://127.0.0.1:11434` | `http://127.0.0.1:11435` |
| `VRAM_BUDGET` | `16` | *(default)* | `${VRAM_BUDGET:-16}` | `16` | `96` |
| `SWB_PROFILE` | `auto` (`system.py:278`) | *(default)* | *(default)* | *(default)* | `gpu` |
| `SWB_INFERENCE_SSH` | `""` | *(default)* | *(default)* | *(default)* | `root@198.13.252.105:55134` |

**Note on `SANDBOX_MODE=demo`:** `orchestrator/config.py:56` defaults to `"demo"`, which executes agent Python scripts/pytest directly via `subprocess.run([sys.executable, ...], timeout=30)` with no container isolation (`orchestrator/tools/exec_sandbox.py:43-64,86-104`). Meanwhile `orchestrator/system.py:390` still prints *"agent code is disabled unless Docker sandbox mode is active"*.

---

## 6. Key Environment Variables

| Variable | Default | File | Purpose |
|---|---|---|---|
| `OLLAMA_BASE` | `http://127.0.0.1:11434` | `orchestrator/config.py:15` | Ollama HTTP base URL (loopback or SSH tunnel). |
| `LLM_TIMEOUT_S` | `240` | `orchestrator/config.py:16` | Timeout (s) for `/v1/chat/completions` and `/api/embed` token counting. |
| `SWB_INFERENCE_SSH` | `""` | `orchestrator/config.py:29` | `[user@]host[:port]` for remote `nvidia-smi` probe over SSH. |
| `SWB_SSH_KEY` | `""` | `orchestrator/config.py:30` | SSH identity file (`-i`) for remote `nvidia-smi` probe. |
| `SWB_SSH_TIMEOUT` | `8` | `orchestrator/config.py:31` | SSH `ConnectTimeout` (seconds); subprocess timeout adds `+4s`. |
| `SWB_OFFLINE` / `SWB_AIRGAPPED` | unset (`"unavailable"`) | `orchestrator/hardware.py:184,1327` | Operator assertion controlling `install_plan()` `stageable_offline`. |
| `SWB_PROFILE` | `auto` | `orchestrator/system.py:278` | Override lane (`cpu` \| `hybrid` \| `gpu`). |
| `SWB_TRUST_PROXY` | `0` | `orchestrator/security.py:274` | Trust `X-Forwarded-For` from loopback peer for login rate limiter. |
| `VRAM_BUDGET` | `16` | `orchestrator/config.py:34` | Hard selection filter (GB) in `Registry.select()`, not a reservation. |
| `USE_LLM_JUDGE` / `JUDGE_MODEL` | `1` / `qwen3:4b-instruct` | `orchestrator/config.py:36-37` | L2 cascade judge toggle and model id. |
| `MAX_STEPS` / `MAX_WALL_CLOCK_S` | `12` / `900` | `orchestrator/config.py:40,43` | Global ceilings for agent loop steps and role `wall_clock_s`. |
| `OKF_DIR` / `KB_STORE` | `kb/okf` / `kb/store.jsonl` | `orchestrator/config.py:60,64` | Curated OKF directory and raw JSONL chunk store. |
| `OKF_STRONG_MATCH` / `OKF_MIN_SCORE` | `1.0` / `0.5` | `orchestrator/config.py:66,70` | Thresholds for OKF-first routing and result filtering. |
| `LAYA_ENABLED` | `auto` | `orchestrator/config.py:85` | `auto` (use if installed), `1`/`true`/`yes` (strict), `0` (disabled). |
| `NEEDLE_ENABLED` | `0` | `orchestrator/config.py:99` | Feature flag only; Needle is not integrated. |
| `ARGON2_MEMORY_KIB` | `65536` | `orchestrator/security.py:28` | Argon2id memory parameter (64 MiB). |
| `AUTH_HASH_CONCURRENCY` | `2` | `orchestrator/security.py:50` | Semaphore limiting concurrent Argon2id hashes to prevent RAM DoS. |
| `SESSION_TTL_SECONDS` | `43200` (12 h) | `orchestrator/security.py:31` | Session cookie and DB row lifetime. |
| `COOKIE_SECURE` | `0` | `orchestrator/config.py:77` | Sets cookie `Secure` flag and HSTS `max-age=31536000`. |
| `MAX_UPLOAD_BYTES` | `104857600` (100 MiB) | `orchestrator/config.py:78` | Upload cap aligned with `nginx.conf:4` (`client_max_body_size 100m`). |
