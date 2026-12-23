# KARKHANA -- Sovereign On-Premise Agentic AI Workbench

Smart India Hackathon 2026 | Problem Statement **PS 26117** (Mangalore Refinery and Petrochemicals Ltd, ONGC Group) | Theme: Smart Automation.

KARKHANA is a self-hosted, role-governed agentic AI workbench designed for confidential industrial work inside air-gapped or private environments. The application enforces role policy before every tool call, routes tasks across local open-weight models via a registry-driven cascade, executes verification flows with explicit refusal and illegibility markers, and records every action to a SHA-256 hash-chained audit ledger with an independent head anchor.

---

## Core Architecture

```text
Browser UI (TypeScript / Bun, built to ui/)
        |
        v  (strict CSP, HttpOnly session cookie, HMAC CSRF)
FastAPI Orchestrator (sovereign-workbench/orchestrator/)
  |-- Auth & Sessions     Argon2id + SHA-256 session digests + rate limit
  |-- Role Bundles        roles/<id>/{role.yaml, workstation.yaml}
  |-- Role Foundry        Compile, install (draft), and admin-approve roles
  |-- Cascade Router      L0 rules -> L1 Laya/fallback -> L2 judge -> registry.yaml
  |-- Pre-flight Gate     Validates plan steps & role ceiling before execution
  |-- ReAct Agent Loop    NDJSON trace, tool gating, step/wall-clock budgets
  |-- Tools               fs_ops, kb_search (OKF), ocr_vision, gen_docs, exec_sandbox
  |-- Hardware Probe      Local + opt-in SSH nvidia-smi telemetry (SWB_INFERENCE_SSH)
  |-- Audit Chain         SHA-256 hash-chained JSONL + atomic head anchor
        |
        v
Ollama Daemon (loopback 127.0.0.1:11434, or SSH-tunneled GPU host)
```

No cloud LLM fallback is built into the application. Where a guarantee cannot be proven on the current host (for example, internet egress on a developer laptop or Docker sandbox absence), the workbench reports that condition explicitly instead of simulating a pass.

---

## Repository Layout

The 11 core specification markdown files intentionally sit **one level above** `sovereign-workbench/`. `sovereign-workbench/tests/test_repo_integrity.py` checks cross-document citations at that exact depth.

```text
.
|-- MASTER_README.md                                    # Consolidated dossier
|-- ARCHITECTURE.md                                     # System architecture spec
|-- PRODUCT.md                                          # Product scope and invariants
|-- REQUIREMENTS.md                                     # Functional & security requirements
|-- IMPLEMENTATION_PLAN.md                              # Build plan
|-- ONBOARDING_AND_WORKSTATIONS.md                      # Role & workstation design
|-- USER_GUIDE.md                                       # Operator guide
|-- PS26117-sovereign-agentic-ai-workbench-dossier.md   # Problem dossier
|-- PS26117_AUDIT_REPORT.md                             # Independent audit report
|-- REVIEW_PROMPT.md                                    # Adversarial review protocol
|-- SKILL.md                                            # Project skill notes
|-- MEMORY.md                                           # Maintainer working notes
|-- SOURCE_MANIFEST.md                                  # Consolidation provenance log
|
|-- sovereign-workbench/                                # Application root
|   |-- orchestrator/                                   # FastAPI v0.3.0 backend (34 modules, 40 routes)
|   |   |-- agent/                                      # ReAct loop and prompts
|   |   |-- kb/                                         # OKF concept loader
|   |   |-- router/                                     # L0/L1/L2 cascade + optional Laya engine
|   |   `-- tools/                                      # fs_ops, kb_search, ocr_vision, gen_docs, exec_sandbox
|   |-- frontend/                                       # TypeScript source (built with Bun to ui/)
|   |-- ui/                                             # Self-hosted, content-hashed served assets
|   |-- roles/                                          # 3 seeded governed role bundles
|   |-- models/registry.yaml                            # Dynamic open-weight model registry
|   |-- kb/                                             # Ingest script + 6 curated OKF SOP concepts
|   |-- demo/                                           # Honest 7-minute demo script and seed assets
|   |-- docker/                                         # Airlock Compose, nginx, Dockerfile, offline guide
|   |-- gpu-host/                                       # Remote GPU pod scan/stage/start/tunnel scripts
|   |-- monitor/                                        # Host firewall & egress witness scripts
|   |-- sandbox/                                        # Isolated execution container Dockerfile
|   |-- scripts/                                        # Build, dev, routing eval, offline bundle, probes
|   |-- tests/                                          # Python pytest suites + Bun domain tests
|   |-- docs/                                           # Locked design specs (00-LOCK to 03)
|   `-- .planning/                                      # Codebase map, roadmap, Phase 01-03 plans
|
|-- research-package/domination/                        # PS 26117 research, teardowns, 16 diagrams
`-- reference/                                          # PDFs, DOCXs, pod probe scripts, UI review, captures
```

---

## Key Capabilities

- **Dynamic Model Registry (`models/registry.yaml`):** 11 catalogued open-weight entries across `fast`, `general`, `reasoning`, `code`, `vision`, `ocr`, and `embedding` lanes with device placement (`gpu`, `cpu`) and lifecycle gating (`approved`, `pending`, `retired`). Adding a model requires a YAML entry and pulling the weights -- no application redesign.
- **Role-Based Policy Enforcement:** Three seeded roles (`maintenance-approval-drafter`, `inspection-drawing-reviewer`, `internal-tools-engineer`) define allowed/denied tools, readable/denied paths, model preferences, citation rules, honesty markers, and loop budgets in `role.yaml`. `workstation.yaml` controls layout only and cannot widen permissions.
- **Role Foundry (`orchestrator/foundry.py`):** Admin- and CSRF-gated workflow (`GET /api/roles/catalogue`, `POST /api/roles/{draft,install,approve}`) that compiles new roles within an organization permission ceiling and installs them as non-runnable `draft` bundles until separately approved.
- **Multimodal Honesty & Grounded Deliverables:** Vision/OCR lane supports tiled band reading and cross-checking with explicit `ILLEGIBLE` markers rather than guessed values. Deliverables generate real `.docx`, `.xlsx`, and `.pptx` artifacts with `.provenance.json` sidecars.
- **Tamper-Evident Audit Chain (`orchestrator/audit.py`):** Every append chains the prior record's SHA-256 hash under file locking (`msvcrt` / `fcntl`), calls `os.fsync()`, and writes an atomic head anchor to `logs/audit.head.json` so both interior tampering and suffix truncation are detectable.
- **Security Boundary:** Single-admin first-run setup (no public registration), Argon2id password hashing (64 MiB, `t=3`, `p=2`), SHA-256-hashed opaque session tokens in SQLite, HMAC-SHA256 CSRF tokens bound to sessions, login rate limiting, strict CSP (`default-src 'self'`, zero CDN dependencies), and path-traversal confinement.

---

## Quickstart (Local Development)

### Prerequisites

- Python 3.11+
- [Bun](https://bun.sh/) 1.4+ (for frontend build and `bun test`)
- Local [Ollama](https://ollama.com/) daemon (or an SSH tunnel to a dedicated GPU host)

### Setup

```bash
cd sovereign-workbench

# Install Python dependencies
pip install -r orchestrator/requirements.txt
pip install -r orchestrator/requirements-dev.txt
# Optional semantic router lane:
# pip install -r orchestrator/requirements-routing.txt

# Install frontend dependencies, type-check, test, and build ui/
bun install
bun run check
bun test
bun run build
```

### Run

```bash
cd sovereign-workbench
python -m uvicorn orchestrator.main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/` to complete single-admin first-run setup and the onboarding wizard.

### Optional Environment Variables

| Variable | Purpose |
|---|---|
| `OLLAMA_BASE` | Ollama endpoint (default `http://127.0.0.1:11434`) |
| `SANDBOX_MODE` | Code execution mode: `disabled` (recommended), `docker`, or `demo` |
| `SWB_INFERENCE_SSH` | Opt-in `[user@]host[:port]` for remote `nvidia-smi` hardware probing |
| `SWB_SSH_KEY` | SSH private key path when using `SWB_INFERENCE_SSH` |
| `LAYA_ENABLED` | `auto` (default), `1`, or `0` to control the optional Laya L1 classifier |
| `USE_LLM_JUDGE` | Enable or disable L2 judge classification |
| `SWB_PROFILE` | Hardware lane override (`cpu`, `gpu`, etc.) |
| `COOKIE_SECURE` | Set to `1` behind HTTPS in production Compose deployments |

---

## Air-Gapped Deployment Topology

Deployment manifests live under `sovereign-workbench/docker/`, `sovereign-workbench/sandbox/`, `sovereign-workbench/monitor/`, and `sovereign-workbench/gpu-host/`:

- `docker/docker-compose.yml`: Internal airlock network with nginx edge proxy, orchestrator, and Ollama.
- `docker/docker-compose.sandbox.yml` & `sandbox/Dockerfile`: Isolated task container configuration (`--network none`, read-only root, dropped capabilities).
- `monitor/setup-firewall.sh` & `monitor/README.md`: Host firewall default-deny rules and egress witness design.
- `docker/offline-bundle.md` & `scripts/build_offline_bundle.sh`: Offline image, wheel, and model packaging notes.
- `gpu-host/*.sh` & `gpu-host/tunnel.ps1`: Preflight scan, model staging, pod start, and Windows SSH tunnel helpers.

---

## Testing

```bash
cd sovereign-workbench

# Backend and integrity tests (isolated from optional Laya checkpoint)
LAYA_ENABLED=0 USE_LLM_JUDGE=0 SWB_PROFILE=cpu python -m pytest tests -q

# Frontend domain tests
bun test

# TypeScript strict check and build
bun run check
bun run build
```

---

## Verification Status & Known Open Items

This repository distinguishes verified state from pending work. As of `2026-12-23`, the following baseline was observed on Windows:

- **Backend tests (`pytest`):** 158 passed, 3 failed (161 collected) in default environment; 159 passed, 2 failed with `LAYA_ENABLED=0 USE_LLM_JUDGE=0 SWB_PROFILE=cpu`.
- **Frontend domain tests (`bun test`):** 23 passed, 0 failed (64 expectations).
- **Frontend type-check (`tsc --noEmit`):** Pending `bun install` in the consolidated folder.
- **Audit chain snapshot:** Prior run verified 500 SHA-256 records (`valid: true`, `truncated: false`; runtime logs are gitignored).
- **Known bugs and hardening work tracked in `sovereign-workbench/.planning/phases/03-consolidation-and-hardening/03-PLAN.md`:**
  - Missing `datetime`, `timezone`, and `yaml` imports and CSRF check on `GET /api/tasks` in `orchestrator/main.py`.
  - `_run_stream()` missing `policy=policy` and `api_chat_plan()` ignoring operator-edited steps.
  - `ocr_vision.py` disabling Pillow band tiling when PyMuPDF (`fitz`) is installed.
  - `orchestrator/tokenize.py` model-id typo (`qwen3:embedding:0.6b`) and sync HTTP inside async upload.
  - `SANDBOX_MODE` currently defaults to `"demo"` in `orchestrator/config.py`; recommended production default is fail-closed `"disabled"`.
  - `monitor/setup-firewall.sh` rule direction (`-o "$BRIDGE"` vs `-i "$BRIDGE"`) requires correction before Linux air-gap verification.
  - `models/registry.yaml` includes a demo-appended `llama3:8b` entry (`license: Llama-3`) that conflicts with the Apache-2.0/MIT policy statement.
  - Hardcoded remote demo host strings and sample passwords in helper scripts should be parameterized before public deployment.
  - Full Linux air-gapped Docker sandbox execution, iptables egress witness proof, and `eval/` benchmark harness remain pending Phase 03/04 execution.

---

## Documentation Index

- Start here for the full engineering dossier: [`MASTER_README.md`](MASTER_README.md)
- System architecture and flows: [`ARCHITECTURE.md`](ARCHITECTURE.md) and `sovereign-workbench/docs/00-LOCK.md` through `03-backend-architecture-and-flows.md`
- Audit and verification findings: [`PS26117_AUDIT_REPORT.md`](PS26117_AUDIT_REPORT.md) and `sovereign-workbench/.planning/codebase/`
- Hardening roadmap and executable plan: `sovereign-workbench/.planning/ROADMAP.md` and `sovereign-workbench/.planning/phases/03-consolidation-and-hardening/03-PLAN.md`
- Consolidation log and exclusions: [`SOURCE_MANIFEST.md`](SOURCE_MANIFEST.md)
