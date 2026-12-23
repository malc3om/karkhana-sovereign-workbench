# External & Internal Integrations

**Focus:** Verified service boundaries, protocols, remote-GPU SSH integration, model/tool lanes, KB/OKF store, and cryptographic/auth integrations in `sovereign-workbench`.  
**Verified against source:** 2026-12-23.

---

## 1. Integration Summary Matrix

| Integration | Status | Protocol / Mechanism | Primary Files |
|---|---|---|---|
| Ollama Daemon (local or tunneled) | **Active** | HTTP via `httpx` (no `ollama` SDK) | `orchestrator/llm.py`, `orchestrator/hardware.py`, `orchestrator/tokenize.py` |
| RunPod GPU Host (SSH Probe & Tunnels) | **Active (opt-in)** | OpenSSH (`BatchMode=yes`) + SSH port forwarding | `orchestrator/system.py`, `orchestrator/hardware.py`, `scripts/start-local.ps1`, `gpu-host/*.sh`, `gpu-host/tunnel.ps1` |
| Docker Engine (Sandbox Execution) | **Optional** | CLI `subprocess.run(["docker", "run", ...])` | `orchestrator/tools/exec_sandbox.py`, `sandbox/Dockerfile`, `docker/docker-compose.sandbox.yml` |
| Optional Laya L1 Classifier | **Optional / Not Installed** | In-process Python (`from laya import Router`) + HF cache | `orchestrator/router/laya_engine.py`, `orchestrator/requirements-routing.txt`, `scripts/build_offline_bundle.sh` |
| Needle Decision Engine | **Not Integrated** | Flag only (`NEEDLE_ENABLED=0`, `NEEDLE_TELEMETRY=0`) | `orchestrator/config.py:99`, `orchestrator/main.py:376`, `docker/Dockerfile.orchestrator:33-34` |
| Qdrant Vector DB | **Staged in Compose Only** | No Python client or HTTP calls exist | `docker/docker-compose.yml:74-78`, `kb/ingest.py:71-76` (TODO only) |
| LiteLLM Proxy | **Docstring Mention Only** | Not present in Compose or requirements | `orchestrator/llm.py:2` |
| PaddleOCR-VL-1.6 (`paddleocr-vl:0.9b`) | **Pending / Demoted** | Degrades via `CAPABILITY_FALLBACK` to `vision` lane | `models/registry.yaml:139-158`, `orchestrator/registry.py:38`, `gpu-host/README.md:71-76` |
| KB / OKF Store | **Active (file-based)** | Local JSONL + YAML-frontmatter Markdown | `kb/ingest.py`, `orchestrator/kb/okf.py`, `orchestrator/tools/kb_search.py` |
| Office Document Generation | **Active** | Lazy `python-docx`, `openpyxl`, `python-pptx` | `orchestrator/tools/gen_docs.py`, `create_template.py`, `orchestrator/artifacts.py` |
| OCR / VLM Pipeline | **Active** | `chat_vision` (base64 data URI) + `Pillow` tiling | `orchestrator/tools/ocr_vision.py` |
| Host Hardware Probes | **Active** | `nvidia-smi`, `sysctl`, `/proc/*`, `wmic`, PowerShell CIM, `ctypes` | `orchestrator/system.py`, `orchestrator/hardware.py` |
| Egress Sovereignty Drill | **Active** | `httpx.AsyncClient.get("https://api.openai.com/v1/models")` | `orchestrator/main.py:1040-1072` |
| Zeek / Falco Witness | **Documented Only** | No tailer or WebSocket implemented | `monitor/README.md`, `monitor/setup-firewall.sh` |
| Auth / Session / CSRF / Audit Crypto | **Active** | `argon2-cffi`, `sqlite3`, HMAC-SHA256, SHA-256 chain + anchor | `orchestrator/security.py`, `orchestrator/audit.py`, `orchestrator/artifacts.py` |

---

## 2. Ollama Inference Daemon

All inference and embedding requests go through `httpx` to `config.OLLAMA_BASE` (default `http://127.0.0.1:11434`, `http://ollama:11434` in Compose, `http://127.0.0.1:11435` in `scripts/start-local.ps1`). No cloud endpoints exist anywhere in `orchestrator/llm.py`.

| Endpoint Called | Method | Timeout | Caller | Payload / Purpose |
|---|---|---|---|---|
| `{OLLAMA_BASE}/v1/chat/completions` | `POST` | `LLM_TIMEOUT_S` (`240s`) | `orchestrator/llm.py:11-20` (`chat`), `orchestrator/llm.py:23-33` (`chat_vision`) | OpenAI-compatible chat & VLM requests. `chat_vision` encodes images inline as `data:image/png;base64,{b64}` (`llm.py:30`, regardless of source suffix). Used by `orchestrator/agent/loop.py:11` and L2 judge `orchestrator/router/router.py:221`. |
| `{OLLAMA_BASE}/api/embed` | `POST` | `60s` (`llm.py`) / `240s` (`tokenize.py`) | `orchestrator/llm.py:36-41` (`embed`), `orchestrator/tokenize.py:98-102` (`count_tokens`) | `embed()` is defined for future Qdrant/embedding classification (no active callers). `count_tokens()` sends `{"model", "input": text[:2_000_000], "truncate": true}` and reads `prompt_eval_count` because Ollama lacks `/api/tokenize`. |
| `{OLLAMA_BASE}/api/tags` | `GET` | `5s` (`llm.py`) / `2.0s` (`hardware.py`) | `orchestrator/llm.py:44-51` (`healthy`), `orchestrator/hardware.py:669` (`_ollama`) | Health check for `/api/registry` and staged-model matching in hardware scan. `_ollama_name()` handles `registry.ollama.ai/library/` prefixes without mis-appending `:latest` to tagged IDs (`hardware.py:620-643`). |

**Verified mismatch in `orchestrator/tokenize.py:63`:** `_embedding_model()` returns `"qwen3:embedding:0.6b"` (colon instead of hyphen) instead of the registry ID `qwen3-embedding:0.6b`, so `count_tokens()` misses that model when called with `preferred=None` and falls through to `nomic-embed-text` then `qwen3:4b-instruct`.

**Operational requirement:** `docs/01-research-and-tech-stack.md:124` notes `qwen3-vl` tags require **Ollama ≥ 0.12.7**.

---

## 3. RunPod SSH Remote-Inference Integration

The repo supports **two distinct remote-GPU topologies**:

### Topology A — Local Orchestrator + Tunneled Ollama (`SWB_INFERENCE_SSH`)
Used by `scripts/start-local.ps1` (hardcodes `OLLAMA_BASE=http://127.0.0.1:11435`, `SWB_INFERENCE_SSH=root@198.13.252.105:55134`, `SWB_SSH_KEY=C:\Users\sansk\.ssh\id_ed25519`, `SWB_PROFILE=gpu`, `VRAM_BUDGET=96`, `COOKIE_SECURE=0`).

Because a loopback SSH tunnel (`127.0.0.1:11435 -> pod:11434`) is indistinguishable from a local Ollama daemon, `SWB_INFERENCE_SSH` lets the operator declare the real GPU host (`orchestrator/config.py:29-31`).

- **Command built (`orchestrator/system.py:166-200`):**
  ```text
  ssh -o BatchMode=yes -o StrictHostKeyChecking=accept-new
      -o ConnectTimeout=<SWB_SSH_TIMEOUT> [-i <SWB_SSH_KEY>] [-p <port>]
      [user@]<host> nvidia-smi --query-gpu=index,name,memory.total,memory.free,driver_version --format=csv,noheader,nounits
  ```
- **Second SSH call:** `_cuda_banner()` invokes `nvidia-smi` with no query flags to regex-extract `CUDA Version: ([0-9.]+)` (`orchestrator/system.py:155-163,225`).
- **Timeouts & hygiene:** Non-interactive `BatchMode=yes` prevents hanging on passphrases; `CREATE_NO_WINDOW` set on Windows; subprocess timeout is `SWB_SSH_TIMEOUT + 4s`; key path is never emitted in `source` strings (`system.py:184-185`).
- **Fallback:** Any parse/SSH/driver failure yields `[]` and records diagnostics via `gpu_inference_error()` (`system.py:231-249`). `detected_profile()` compares `remote_vram > local_vram` with a 60 s TTL cache (`system.py:282-320`).
- **Evidence provenance:** `hardware._ollama()` and `hardware._network_access()` explicitly state when `OLLAMA_BASE` is tunneled to `SWB_INFERENCE_SSH` (`orchestrator/hardware.py:685-692,708-721`).

### Topology B — Plan B: Full Stack on GPU Pod (`gpu-host/`)
- `gpu-host/scan-pod.sh` — read-only preflight (disk, `nvidia-smi`, RAM, 7 approved Ollama tags, egress check, `.venv`, UI freshness).
- `gpu-host/stage-models.sh` — pulls tiers `t1` (~8 GB), `t2` (~20 GB, default), `t3` (~37 GB), or `all` (+ `phi4-mini-instruct:3.8b`). Excludes `paddleocr-vl:0.9b`.
- `gpu-host/start-pod.sh` — starts `uvicorn orchestrator.main:app --host 127.0.0.1 --port 8000` inside `.venv` with `COOKIE_SECURE=0`, `OLLAMA_BASE=http://127.0.0.1:11434`, `VRAM_BUDGET=16`, `SANDBOX_MODE=disabled`, `LAYA_ENABLED=auto`.
- `gpu-host/tunnel.ps1` — runs `ssh -N -L 8000:127.0.0.1:8000 -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -o ServerAliveCountMax=3`, polls `/api/health`, opens local browser.
- `gpu-host/bootstrap-desktop.sh` — dev-only XFCE + `xrdp` (`0.0.0.0:3389`) + Google Chrome installer (explicitly excluded from sovereign deploys).

---

## 4. Optional Laya Classifier & Rejected Needle Engine

### Laya (`orchestrator/router/laya_engine.py`)
- **Role:** Optional L1 stage inside `orchestrator/router/router.py:57-68`, returning `(task_class, confidence_or_None, why)` across the 8 task classes (`code`, `doc_summary`, `rag_qa`, `vision_doc`, `data_analysis`, `calculation`, `draft_deliverable`, `conversation`). Never holds policy authority.
- **Tri-state config (`orchestrator/config.py:85-92`):**
  - `LAYA_ENABLED=auto` (default): uses `laya` if importable, else reports `not-installed` and falls back to `KeywordClassifier` (`keyword-v1`).
  - `LAYA_ENABLED=1|true|yes`: strict mode — sets `state="required-but-missing"` if `laya` is absent.
  - `LAYA_ENABLED=0`: disabled (baked into `docker/Dockerfile.orchestrator:32`).
- **One-strike degradation:** First runtime error or unknown choice label transitions process state to `degraded` permanently (`laya_engine.py:103-113`), avoiding repeated HF fetches on air-gapped hosts. If `confidence` is `None`, the router treats it as `0.0` so the L2 LLM judge runs (`router.py:93-97`).
- **Offline staging:** Requires `HF_HOME` + `HF_HUB_OFFLINE=1`. Note drift between `laya_engine.py:3` (`NandhaKishorM/laya`) and `scripts/build_offline_bundle.sh:16,23` (`laya==0.3.21`, `convaiinnovations/laya`).
- **Telemetry exposed verbatim** at `GET /api/registry` under `decision_engines.laya` and `decision_engines.laya_detail` (`orchestrator/main.py:373-378`).

### Needle
- Explicitly **not integrated**. `orchestrator/config.py:99` defines `NEEDLE_ENABLED = os.getenv("NEEDLE_ENABLED", "0") == "1"` (unused anywhere else). `GET /api/registry` hardcodes `"needle": "not-integrated"` (`orchestrator/main.py:376`), and `docker/Dockerfile.orchestrator:33-34` sets `NEEDLE_ENABLED=0`, `NEEDLE_TELEMETRY=0`, `DO_NOT_TRACK=1`.

---

## 5. Knowledge Base (KB) & Open Knowledge Format (OKF) Store

Implemented as two zero-dependency local lanes behind the single `kb_search` tool (`orchestrator/tools/kb_search.py`):

| Lane | Backing Store | Retrieval Algorithm | Citation Unit | Current Contents |
|---|---|---|---|---|
| `kb` (raw evidence) | `kb/store.jsonl` | Token-overlap ratio `len(q & toks) / max(1, len(q))` with stopword list (`kb_search.py:25-65`) | `[source, page]` | 9 chunks (8,330 bytes) |
| `okf` (curated concepts) | `kb/okf/*.md` | Weighted deterministic score: `exact*2.0 + title*1.5 + tag*1.2 + body*0.6`; skips `retired`/`superseded`; halves `unverified` (`okf.py:229-250`) | `[source, Lstart-Lend]` (line span, never page number) | 6 concepts (`approval-note`, `corrosion-rate-limits`, `evidence-citation`, `pid-review-checklist`, `sandbox-rules`, `vibration-thresholds`) + `index.md` |
| `auto` (default) | Both | Routes to `okf` if `okf.is_curated_question()` or score ≥ `OKF_STRONG_MATCH` (`1.0`, excluding `unverified`), else `kb` (`kb_search.py:104-116`) | Matches winning lane | Filters `okf` hits below `OKF_MIN_SCORE` (`0.5`) |

- **OKF parser (`orchestrator/kb/okf.py:92-119`):** Custom dependency-free YAML frontmatter subset reader (scalars, inline lists, block lists) — works even without PyYAML. Supports `id`, `title`, `tags`, `owner`, `revision`, `updated`, `status`, `supersedes`, `see_also`.
- **Ingestion (`kb/ingest.py`):** Chunks `.txt`, `.md`, `.csv`, `.pdf` (optional `pypdf`), `.docx` (optional `python-docx`) at `CHUNK=900` chars, `OVERLAP=120` chars into `kb/store.jsonl`. Contains commented `# TODO` for Qdrant + `bge-m3` hybrid upgrade (`kb/ingest.py:71-76`).

---

## 6. Document Generation & Artifact Pipeline

Implemented in `orchestrator/tools/gen_docs.py` (all heavy imports lazy inside each function) and served by `orchestrator/artifacts.py`:

| Tool Name | Library | Output Format | Key Behavior |
|---|---|---|---|
| `gen_approval_note` | `python-docx` | `approval_note_YYYYMMDD_HHMMSS.docx` | Loads `workspace/templates/mrpl_approval_template.docx` (built by `create_template.py`) if present, else creates blank MRPL header; writes Calibri 11 pt PSU note (Background, Findings, Recommendation, Action Requested, Signature). |
| `gen_excel` | `openpyxl` | `<filename>.xlsx` | Sheet `"Data"`, appends headers + rows, adds live `=SUM(<col>2:<col><n>)` on last column when `formula_demo=True`. |
| `gen_ppt` | `python-pptx` | `<filename>.pptx` | Title slide (`slide_layouts[0]`) + continuation slides (`slide_layouts[1]`), 8 bullets per slide. |

- **Provenance sidecar:** Every generator writes `<output_name>.provenance.json` alongside the artifact containing UTC `timestamp`, metadata, `source: "Sovereign AI Workbench"`, and hardcoded `"verified": true` (`gen_docs.py:84-93,120-129,151-160`).
- **Path confinement:** `_output_path()` enforces regex `^[^\\/\x00-\x1f\x7f]{1,180}$`, exact suffix match, and `relative_to(config.OUTPUTS.resolve())`.
- **Download API (`orchestrator/artifacts.py`, `orchestrator/main.py:519-538`):** Artifacts are addressed by opaque `artifact_id = sha256(filename)[:32]`. Downloads log `artifact_download` to audit trail and set `X-Artifact-SHA256` and `Cache-Control: no-store`.

---

## 7. OCR / VLM Vision Lane (`orchestrator/tools/ocr_vision.py`)

Exposes two tools: `ocr_vision` (`analyze_image`) and `extract_findings` (defaults to `verify=True`).

- **Supported image extensions:** `.png`, `.jpg`, `.jpeg`, `.tif`, `.tiff`, `.bmp`, `.webp` (`ocr_vision.py:39`), jailed under `workspace/` via `safe_workspace_relative()`. Bare filenames resolve uniquely against `uploads/*_<name>` (`ocr_vision.py:78-84`).
- **Model selection:** Reads enabled `vision` entries from `models/registry.yaml` (`qwen3-vl:4b-instruct`, `qwen3-vl:8b`; falls back to literal `["qwen3-vl:4b-instruct"]` if registry fails to load).
- **PaddleOCR degradation:** Because `paddleocr-vl:0.9b` is `status: pending`, `Registry.select()` routes `ocr_transcribe` through `CAPABILITY_FALLBACK["ocr"] = ("vision", "general")` and records the degradation reason.
- **NEW-T1 double-read & band tiling (`_tiled_read`, `verify_page`):** Pass 1 splits images with height ≥ 200 px into **3 overlapping horizontal bands** (`overlap=0.08`) using `Pillow`, saving temporary PNGs to `workspace/state/tiles/` (deleted in `finally`) and sending each band at `temperature=0.3`. Pass 2 runs a full-page independent confirmation prompt at `temperature=0.4` using the second vision model when available.
  - **Bug note:** `_rasteriser()` probes `"fitz"` before `"PIL.Image"`, but `_tiled_read()` checks `if _rasteriser() != "PIL.Image"`, so installing PyMuPDF (`fitz`) would actually disable Pillow tiling and force fallback.
- **NEW-T2 cross-model value agreement (`agreement()`):** Normalizes extracted numeric/unit tokens (regex covers `%`, `mm/s`, `mm`, `rpm`, `bar`, `kg`, `MPa`, `kPa`, `°C`, `C`, `mA`, `A`, `V`, `s`, `mm2/s`; ignores markdown table rows) and computes Jaccard overlap `len(agreed) / len(union)`. Any contested value or score `< threshold` (default `0.8`) reports `DISAGREEMENT — treat contested values as ILLEGIBLE`.

---

## 8. Security, Auth, CSRF & Audit Cryptography

### 8.1 Identity & Password Hashing (`orchestrator/security.py`)
- **Password hashing:** `argon2-cffi` `PasswordHasher(time_cost=3, memory_cost=65536, parallelism=2)` (64 MiB default via `ARGON2_MEMORY_KIB`).
- **DoS protection:** Global `_HASH_SLOTS = threading.Semaphore(AUTH_HASH_CONCURRENCY)` (default `2`) caps concurrent Argon2id hashes; unknown usernames still hash the supplied password for timing parity (`security.py:50,175-184`).
- **Storage:** SQLite `workspace/state/auth.sqlite3` (`users`, `sessions` tables with `ON DELETE CASCADE`, `chmod 0o600`). Session cookies (`swb_session`) store 32-byte URL-safe opaque tokens; DB stores **only SHA-256 hex digests** of session and CSRF tokens (`security.py:135-136,198-200`).
- **Cookies:** `HttpOnly`, `SameSite=strict`, `Secure=config.COOKIE_SECURE`, `path=/`, `max_age=SESSION_TTL_SECONDS` (`43200s`).
- **Rate limiting:** 5 failures / 300 s window per `client_key`. Loopback (`127.0.0.1`, `::1`, `localhost`) is exempted from lockout; `X-Forwarded-For` is honored only when direct peer is loopback AND `SWB_TRUST_PROXY=1` (`security.py:252-316`).

### 8.2 HMAC-SHA256 CSRF Protection (`orchestrator/security.py:72-95,219-236`)
- A 32-byte random secret is generated via `secrets.token_bytes(32)` and stored at `auth.sqlite3.key` (`chmod 0o600`).
- CSRF tokens are derived deterministically per session: `HMAC-SHA256(csrf_secret, sha256(session_token))` (hex).
- Verified on mutating routes via `require_csrf` reading `X-CSRF-Token`, comparing `sha256(supplied)` against DB `csrf_hash` with `hmac.compare_digest()`.
- Frontend keeps the CSRF token in `sessionStorage` under key `karkhana_csrf` (`frontend/src/api.ts:9,54-64`).

### 8.3 HTTP Boundary Security Headers (`orchestrator/main.py:169-183`)
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`
- `Strict-Transport-Security`: `max-age=31536000; includeSubDomains` when `COOKIE_SECURE=1`, else `max-age=0`.
- `Cache-Control: no-store` on all `/api/*` responses.
- Swagger/ReDoc disabled (`docs_url=None, redoc_url=None` at `main.py:45`).

### 8.4 Hash-Chained Audit Trail & Head Anchor (`orchestrator/audit.py`)
- **Chain:** Schema `audit-record.v1`, `chain_version: 1`, `GENESIS = "0" * 64`. Canonical JSON (`sort_keys=True`, `separators=(",", ":")`, excluding `hash`) hashed via **SHA-256** (`audit.py:103-110`). Every append verifies the tail record and anchor before writing; broken tails raise `AuditIntegrityError` (`audit.py:194-207`).
- **Durability & locking:** Cross-process advisory file lock on `<audit_stem>.lock` using `msvcrt.locking` on Windows and `fcntl.flock` on POSIX (`audit.py:67-98`), plus `handle.flush()` + `os.fsync()` per record (`audit.py:224-227`).
- **Head anchor:** Atomic write-and-replace (`os.replace`) to `<audit_stem>.head.json` (`logs/audit.head.json`, currently `sequence: 500`, `updated_at: 2026-09-28T18:56:59.546+00:00`, `scope: "local-jsonl"`). Detects truncation/rewrites unless attacker controls both files; `checkpoint()` explicitly reports this limitation (`audit.py:322-336`).
- **Integrity checks:** Uses `hmac.compare_digest()` during both append-time tail checks and full-chain `verify()`.

---

## 9. Registered Agent Tools & Frontend API Protocol

- **Streaming protocol:** NDJSON (`application/x-ndjson`) over `POST /api/hardware/scan`, `POST /api/chat`, and `POST /api/chat/plan` (`orchestrator/main.py:441,851,886,994`). Parsed line-by-line via `ReadableStream.getReader()` + `TextDecoder` in `frontend/src/api.ts:77-105`. No WebSockets are used.
- **Registered agent tools (`orchestrator/tools/__init__.py` — 11 tools total):** `read_file`, `write_file`, `list_files`, `exec_sandbox`, `run_tests`, `kb_search`, `ocr_vision`, `extract_findings`, `gen_approval_note`, `gen_excel`, `gen_ppt`.
- **Sandboxed execution (`orchestrator/tools/exec_sandbox.py`):** In `docker` mode invokes `swb-sandbox:latest` with `--network none --read-only --cap-drop ALL --security-opt no-new-privileges --memory 1g --cpus 1 --pids-limit 128 --tmpfs /tmp:rw,noexec,nosuid,size=64m`, binding only `OUTPUTS:/work/outputs:rw` and `UPLOADS:/work/uploads:ro` (120 s script timeout, 180 s pytest timeout). In `demo` mode (current `config.py:56` default) runs `sys.executable` directly on the host with a 30 s timeout and no isolation.
- **Role bundles (`roles/`):** Three seed YAML bundles (`inspection-drawing-reviewer`, `internal-tools-engineer`, `maintenance-approval-drafter`), each split into `role.yaml` (policy/permissions) and `workstation.yaml` (UI presentation only).
