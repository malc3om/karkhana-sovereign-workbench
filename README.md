<p align="center">
  <img src="./assets/readme/banner.svg" alt="KARKHANA -- Sovereign On-Premise Agentic AI Workbench" width="100%">
</p>

<p align="center">
  <strong>Self-hosted, role-governed agentic AI workbench for confidential industrial work inside air-gapped or private environments.</strong>
</p>

<p align="center">
  <a href="#interface-preview">Preview</a> &nbsp;|&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;|&nbsp;
  <a href="#capabilities">Capabilities</a> &nbsp;|&nbsp;
  <a href="#quickstart">Quickstart</a> &nbsp;|&nbsp;
  <a href="#air-gapped-deployment">Air-Gap Topology</a> &nbsp;|&nbsp;
  <a href="#verification-status">Status</a> &nbsp;|&nbsp;
  <a href="#documentation">Docs</a>
</p>

---

> **Operating rule:** No cloud LLM fallback exists in the application. Whenever a guarantee cannot be proven on the current host -- such as internet egress on a developer laptop or an unavailable Docker sandbox -- KARKHANA reports that condition explicitly instead of simulating a pass.

---

## Interface Preview

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./assets/readme/workstation.png" alt="KARKHANA active workstation view" width="100%">
      <br>
      <sub><strong>Active Workstation</strong> -- Persona-scoped workspace (<code>Internal Tools &amp; Data</code>) with L1 policy counters, allowed/denied tool totals, budget caps, and Run Inspector.</sub>
    </td>
    <td width="50%" valign="top">
      <img src="./assets/readme/hardware-telemetry.png" alt="KARKHANA hardware telemetry console" width="100%">
      <br>
      <sub><strong>Hardware Telemetry</strong> -- Local <code>SYS_PROBE_V2</code> scan matching host CPU, RAM, and GPU capacity against <code>models/registry.yaml</code> before recommending checkpoints.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="./assets/readme/governance-egress.png" alt="KARKHANA governance and egress drill" width="100%">
      <br>
      <sub><strong>Governance &amp; Egress Drill</strong> -- Live placement readout (<code>GPU only, 95.6 GB</code>) and an honest server-owned egress verdict (<code>EGRESS REACHABLE</code> on an internet-connected host).</sub>
    </td>
    <td width="50%" valign="top">
      <img src="./assets/readme/guardrails-contract.png" alt="KARKHANA guardrails contract screen" width="100%">
      <br>
      <sub><strong>Guardrails Contract</strong> -- Explicit boundary check prior to first run: cloud fallback <code>FORBIDDEN</code>, telemetry <code>DISABLED</code>, sandbox network <code>NONE</code>, human sign-off <code>REQUIRED</code>.</sub>
    </td>
  </tr>
</table>

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Browser Client (Zero CDN)"]
        UI["TypeScript / Bun UI<br/>built to ui/ (strict CSP)"]
    end

    subgraph Core["FastAPI Orchestrator (sovereign-workbench/orchestrator/)"]
        AUTH["Auth &amp; Security<br/>Argon2id + HMAC CSRF<br/>rate limit + sessions"]
        ROLES["Role Bundles<br/>role.yaml (policy)<br/>workstation.yaml (UI)"]
        FOUNDRY["Role Foundry<br/>draft -> install -> approve"]
        ROUTER["Cascade Router<br/>L0 rules -> L1 Laya -> L2 judge"]
        GATE["Pre-Flight &amp; Plan Gate<br/>step budget clamping"]
        LOOP["ReAct Agent Loop<br/>NDJSON trace"]
        TOOLS["Role-Gated Tools<br/>fs | kb | ocr | docs | sandbox"]
        AUDIT["SHA-256 Audit Chain<br/>fsync + head anchor"]
    end

    subgraph Local["Local / Dedicated Host"]
        OLLAMA["Ollama Daemon<br/>127.0.0.1:11434 or SSH tunnel"]
        REG["models/registry.yaml<br/>11 entries (gpu / cpu)"]
        OKF["kb/okf/<br/>6 curated SOP concepts"]
        SBX["Docker Sandbox<br/>--network none"]
        SSH["Opt-in SSH Probe<br/>nvidia-smi"]
    end

    UI -->|"HttpOnly cookie + CSRF"| AUTH
    AUTH --> ROLES
    AUTH --> FOUNDRY
    AUTH --> ROUTER
    REG --> ROUTER
    ROUTER --> GATE
    ROLES --> GATE
    GATE --> LOOP
    LOOP --> TOOLS
    LOOP --> OLLAMA
    TOOLS --> OKF
    TOOLS --> SBX
    LOOP --> AUDIT
    TOOLS --> AUDIT
    SSH -.->|"SWB_INFERENCE_SSH"| Core
```

### Request & Governance Flow

```mermaid
sequenceDiagram
    participant Op as Operator
    participant API as FastAPI Orchestrator
    participant R as Cascade Router
    participant G as Policy & Plan Gate
    participant L as ReAct Loop + Tools
    participant A as SHA-256 Audit Ledger

    Op->>API: POST /api/chat (CSRF + session cookie)
    API->>R: Classify task + match registry.yaml
    R-->>API: Model choice, lane, rationale
    API->>G: Validate plan against role.yaml & budget ceiling
    alt Write-gated or policy violation
        G-->>Op: Parked plan approval card or explicit refusal
        G->>A: Record gate / refusal event
    else Approved to run
        Op->>API: POST /api/chat/plan (operator sign-off)
        API->>L: Execute role-allowed tools locally
        L->>A: Append hash-chained event + atomic head anchor
        L-->>Op: NDJSON trace + grounded artifact (.docx / .xlsx / .pptx)
    end
```

---

## Capabilities

| Subsystem | Implementation | Key Guarantee |
|---|---|---|
| **Dynamic Model Registry** | `models/registry.yaml` | 11 open-weight entries across `fast`, `general`, `reasoning`, `code`, `vision`, `ocr`, and `embedding` lanes with device tags (`gpu`, `cpu`) and lifecycle gating (`approved`, `pending`, `retired`). Add a model in YAML without redesigning the app. |
| **Role-Based Governance** | `roles/<id>/{role,workstation}.yaml` | 3 seeded roles (`maintenance-approval-drafter`, `inspection-drawing-reviewer`, `internal-tools-engineer`). Policy lives strictly in `role.yaml`; `workstation.yaml` controls presentation only and cannot widen permissions. |
| **Role Foundry** | `orchestrator/foundry.py` | Admin- and CSRF-gated workflow (`GET /api/roles/catalogue`, `POST /api/roles/{draft,install,approve}`) compiling new roles inside an org permission ceiling as non-runnable `draft` bundles until separately approved. |
| **Multimodal Honesty** | `orchestrator/tools/ocr_vision.py` | Local vision/OCR lane designed for tiled reading and cross-checking, marking unreadable values `ILLEGIBLE` instead of guessing. |
| **Grounded Deliverables** | `orchestrator/tools/gen_docs.py` | Outputs real `.docx`, `.xlsx`, and `.pptx` deliverables alongside `.provenance.json` sidecars under `workspace/outputs/`. |
| **Tamper-Evident Audit** | `orchestrator/audit.py` | Chains each record to the prior SHA-256 hash under advisory locking (`msvcrt` / `fcntl`), calls `os.fsync()`, and writes an atomic head anchor (`logs/audit.head.json`) to detect both interior edits and suffix truncation. |
| **Hardened Auth Boundary** | `orchestrator/security.py` | Single-admin first-run setup (no public registration), Argon2id (`64 MiB`, `t=3`, `p=2`), SHA-256-digested opaque session tokens in SQLite, session-bound HMAC CSRF, login rate limiting, strict CSP (`default-src 'self'`), and path-traversal checks. |
| **Dual-Topology Telemetry** | `orchestrator/system.py`, `hardware.py` | Probes local host capabilities or, when `SWB_INFERENCE_SSH` is set, runs remote `nvidia-smi` over SSH to match weights to the machine actually holding the GPU. |

<details>
<summary><strong>Model Registry Summary (<code>models/registry.yaml</code>)</strong></summary>

<br>

| Capability Lane | Catalogued Checkpoints | Devices | Notes |
|---|---|---|---|
| `fast` / Judge | `qwen3:4b-instruct`, `qwen3:4b` (retired) | `gpu, cpu` | Primary CPU-safe lane and L2 judge |
| `general` / `reasoning` | `qwen3:8b`, `qwen3:14b`, `llama3:8b`* | `gpu` (`gpu, cpu`*) | Workhorse and heavy lanes (*demo-appended entry flagged in Phase 03) |
| `code` | `qwen2.5-coder:7b` | `gpu` | Coding and data analysis lane |
| `vision` | `qwen3-vl:4b-instruct`, `qwen3-vl:8b` | `gpu` | Multimodal document & drawing analysis |
| `ocr` | `paddleocr-vl:0.9b` | `gpu` / `cpu` | Specialist OCR lane (`pending` validation) |
| `embedding` | `qwen3-embedding:0.6b` | `cpu` | Local embeddings, never competes for VRAM |

*Run `python -m pytest tests/test_repo_integrity.py` after any registry edit to validate schema, device tags, and license fields.*

</details>

---

## Quickstart

### Prerequisites

- **Python** 3.11+
- **Bun** 1.4+ (TypeScript build & frontend test runner)
- **Ollama** running locally on `127.0.0.1:11434` (or an SSH tunnel to a dedicated GPU host)

### Install, Build, and Run

```bash
cd sovereign-workbench

# 1. Python dependencies
pip install -r orchestrator/requirements.txt
pip install -r orchestrator/requirements-dev.txt
# Optional semantic router lane:
# pip install -r orchestrator/requirements-routing.txt

# 2. Frontend dependencies, strict type-check, tests, and bundle build
bun install
bun run check
bun test
bun run build

# 3. Start orchestrator (loopback only)
python -m uvicorn orchestrator.main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/` to complete single-admin first-run setup and the 5-step onboarding wizard.

### Verify

```bash
cd sovereign-workbench

# Backend & integrity tests (isolated from optional Laya checkpoint)
LAYA_ENABLED=0 USE_LLM_JUDGE=0 SWB_PROFILE=cpu python -m pytest tests -q

# Frontend domain tests
bun test
```

<details>
<summary><strong>Environment Variables</strong></summary>

<br>

| Variable | Default / Example | Purpose |
|---|---|---|
| `OLLAMA_BASE` | `http://127.0.0.1:11434` | Local or SSH-tunneled Ollama endpoint |
| `SANDBOX_MODE` | `disabled` (recommended) | `disabled`, `docker`, or `demo` |
| `SWB_INFERENCE_SSH` | *(unset)* | Opt-in `[user@]host[:port]` for remote `nvidia-smi` probing |
| `SWB_SSH_KEY` | `$HOME/.ssh/id_ed25519` | SSH key path when `SWB_INFERENCE_SSH` is set |
| `LAYA_ENABLED` | `auto` | `auto`, `1`, or `0` for optional Laya L1 classifier |
| `USE_LLM_JUDGE` | `1` | Enable or disable L2 judge classification |
| `SWB_PROFILE` | *(auto-detected)* | Override execution lane (`cpu`, `gpu`) |
| `COOKIE_SECURE` | `1` in Compose / `0` local HTTP | Enforce `Secure` attribute on session cookies |
| `SWB_DEMO_PASSWORD` | *(required by helper script)* | Password input for `provision_user.py` and Playwright drivers |

</details>

---

## Air-Gapped Deployment

All deployment manifests are self-contained inside `sovereign-workbench/`:

| Path | Role |
|---|---|
| `docker/docker-compose.yml` | Internal airlock network pairing nginx edge proxy, orchestrator, and Ollama |
| `docker/docker-compose.sandbox.yml` | Isolated execution container (`--network none`, read-only root, dropped caps) |
| `sandbox/Dockerfile` | Minimal sandbox image definition for untrusted generated scripts |
| `monitor/setup-firewall.sh` | Host default-deny egress firewall script and witness logging design |
| `docker/offline-bundle.md` | Air-gapped image, wheel, and model tarball packaging guide |
| `scripts/build_offline_bundle.sh` | Automated offline bundle staging helper |
| `gpu-host/*.sh`, `gpu-host/tunnel.ps1` | Dedicated GPU host scan, model staging, start, and Windows SSH tunnel helpers |

---

## Verification Status

Current honest baseline verified on Windows (`2026-12-23`):

| Check | Result | Notes |
|---|---|---|
| Backend `pytest` (default env) | **158 passed / 3 failed** | `161` collected; failures pinpoint `ocr_vision.py` tiling order, installed `laya`, and `.planning/` link scanning |
| Backend `pytest` (isolated env) | **159 passed / 2 failed** | `LAYA_ENABLED=0 USE_LLM_JUDGE=0 SWB_PROFILE=cpu` |
| Frontend `bun test` | **23 passed / 0 failed** | `64` expectations in `tests/frontend/domain.test.ts` |
| Frontend `tsc --noEmit` | **Pending `bun install`** | `node_modules/` excluded from repository |
| Audit chain snapshot | **500 records verified** | `valid: true`, `truncated: false` (runtime logs gitignored) |
| Secret scan | **0 API keys / tokens** | Hardcoded demo host IP, password, and local paths scrubbed before commit |
| Linux air-gap & Docker proof | **Pending Phase 04** | Requires Linux host with Docker + iptables witness verification |

<details>
<summary><strong>Known Open Items (Tracked in Phase 03 Plan)</strong></summary>

<br>

All items below are mapped to executable tasks in `sovereign-workbench/.planning/phases/03-consolidation-and-hardening/03-PLAN.md`:

- **P0 runtime:** missing `datetime`, `timezone`, and `yaml` imports plus `require_csrf` on `GET /api/tasks` in `orchestrator/main.py`; `_run_stream()` missing `policy=policy`; `api_chat_plan()` dropping operator-edited steps; `ocr_vision.py` disabling Pillow tiling when PyMuPDF (`fitz`) is installed; `tokenize.py` model-id typo (`qwen3:embedding:0.6b`) and sync HTTP in async upload; `hardware.py` `logical_cores` `KeyError`; `views.ts` `sovereignity_witness` typo, Foundry overlay click handler, and missing `icon("close")`; `main.ts` swallowing `sealSetup()` errors; `scripts/routing_eval.py` referencing `decision.role_id`.
- **P1 security & hygiene:** change `SANDBOX_MODE` default from `"demo"` to fail-closed `"disabled"`; tighten subprocess env & `.relative_to()` confinement in `exec_sandbox.py`; add NTFS junction check in `policy.py`; fix `foundry.py` `_glob_root("**")` bypass; remove hardcoded `"verified": True` in `gen_docs.py`; fix `-o "$BRIDGE"` -> `-i "$BRIDGE"` in `monitor/setup-firewall.sh`; resolve demo-appended `llama3:8b` (`Llama-3`) against Apache-2.0/MIT policy.
- **P2/P3 alignment:** wire `output_folder` end-to-end; list all 6 concepts in `kb/okf/index.md`; align `scripts/build.ts` and `scripts/dev.ts`; pin Laya `0.3.21` + `HF_HUB_OFFLINE=1` in offline bundle; add `.planning` to `SKIP_DIRS` in `test_repo_integrity.py`; add `eval/` harness (`prompts.jsonl` + `report.md`); reconcile stale counts in `MASTER_README.md`.

</details>

---

## Repository Structure

> Note: the 11 core specification files sit intentionally **one level above** `sovereign-workbench/`. `sovereign-workbench/tests/test_repo_integrity.py` validates cross-document links at that exact depth.

<details>
<summary><strong>Expand Full Directory Tree</strong></summary>

<br>

```text
.
|-- assets/readme/                                      # Banner SVG and curated README screenshots
|-- MASTER_README.md                                    # Consolidated dossier
|-- ARCHITECTURE.md                                     # System architecture specification
|-- PRODUCT.md                                          # Product scope and invariants
|-- REQUIREMENTS.md                                     # Functional and security requirements
|-- IMPLEMENTATION_PLAN.md                              # Build plan
|-- ONBOARDING_AND_WORKSTATIONS.md                      # Role and workstation design
|-- USER_GUIDE.md                                       # Operator guide
|-- PS26117-sovereign-agentic-ai-workbench-dossier.md   # Problem dossier
|-- PS26117_AUDIT_REPORT.md                             # Independent audit report
|-- REVIEW_PROMPT.md                                    # Adversarial review protocol
|-- SKILL.md                                            # Project skill notes
|-- MEMORY.md                                           # Maintainer working notes
|-- SOURCE_MANIFEST.md                                  # Consolidation provenance log
|
|-- sovereign-workbench/                                # Application root
|   |-- orchestrator/                                   # FastAPI v0.3.0 (34 modules, 40 routes)
|   |   |-- agent/                                      # ReAct loop and prompts
|   |   |-- kb/                                         # OKF concept loader
|   |   |-- router/                                     # L0/L1/L2 cascade + optional Laya engine
|   |   `-- tools/                                      # fs_ops, kb_search, ocr_vision, gen_docs, exec_sandbox
|   |-- frontend/                                       # TypeScript source (built to ui/ via Bun)
|   |-- ui/                                             # Self-hosted, content-hashed served bundle
|   |-- roles/                                          # 3 seeded governed role bundles
|   |-- models/registry.yaml                            # Dynamic open-weight model registry
|   |-- kb/                                             # Ingest script + 6 curated OKF SOP concepts
|   |-- demo/                                           # 7-minute demo script and seed assets
|   |-- docker/                                         # Airlock Compose, nginx, Dockerfile, offline guide
|   |-- gpu-host/                                       # Remote GPU host scan/stage/start/tunnel scripts
|   |-- monitor/                                        # Firewall and egress witness scripts
|   |-- sandbox/                                        # Isolated execution container Dockerfile
|   |-- scripts/                                        # Build, dev, routing eval, offline bundle, probes
|   |-- tests/                                          # Python pytest suites + Bun domain tests
|   |-- docs/                                           # Locked specs (00-LOCK through 03)
|   `-- .planning/                                      # Codebase map, roadmap, Phase 01-03 plans
|
|-- research-package/domination/                        # PS 26117 research, teardowns, 16 diagrams
`-- reference/                                          # PDFs, DOCXs, pod scripts, UI review, captures
```

</details>

---

## Documentation

| Document | Contents |
|---|---|
| [`MASTER_README.md`](MASTER_README.md) | Consolidated project dossier and honest position summary |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | High-level system architecture and component boundaries |
| [`REQUIREMENTS.md`](REQUIREMENTS.md) | Detailed functional, security, and verification requirements |
| [`PS26117_AUDIT_REPORT.md`](PS26117_AUDIT_REPORT.md) | Adversarial audit findings |
| [`ONBOARDING_AND_WORKSTATIONS.md`](ONBOARDING_AND_WORKSTATIONS.md) | Workstation persona and onboarding design |
| [`sovereign-workbench/docs/00-LOCK.md`](sovereign-workbench/docs/00-LOCK.md) | Locked baseline decisions and specs (`00` through `03`) |
| [`sovereign-workbench/.planning/ROADMAP.md`](sovereign-workbench/.planning/ROADMAP.md) | Phase 01-04 roadmap |
| [`sovereign-workbench/.planning/phases/03-consolidation-and-hardening/03-PLAN.md`](sovereign-workbench/.planning/phases/03-consolidation-and-hardening/03-PLAN.md) | 31-task, 4-wave hardening plan |
| [`SOURCE_MANIFEST.md`](SOURCE_MANIFEST.md) | Downloads consolidation log, canonical selection, and exclusions |
