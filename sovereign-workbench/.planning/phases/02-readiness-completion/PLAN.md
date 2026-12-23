# Phase 02: Sovereign Workbench Demo Readiness & Execution Plan

## 1. Executive Summary & GSD Audit Findings (`/gsd-audit-fix`)

| Component | Status | Classification | Verification / Fix Applied |
|---|---|---|---|
| **Hardware Detection** | **VERIFIED (REAL)** | Fixed | Removed fake RTX 4090 mock; wired live SSH `nvidia-smi` probe to RunPod. Live detection: RTX PRO 6000 Blackwell (95.6 GB VRAM). |
| **Model Staging** | **VERIFIED (LIVE)** | Ready | Tunnel on port 11435 connected to RunPod Ollama. All 7 approved models resident in VRAM. |
| **Vision & OCR (`NEW-T1`/`NEW-T2`)** | **VERIFIED (LIVE)** | Ready | Tiled band OCR and two-reader cross-check verified with `scripts/test_vision_live.py`. |
| **Semantic Router (Laya)** | **VERIFIED (READY)** | Ready | Checkpoint cached locally in HuggingFace cache; fallback cascade healthy. |
| **Multi-Agent ReAct Loop** | **VERIFIED (UI)** | Ready | ReAct steps explicitly labeled as Planner, Retriever, Code Interpreter, Vision Analyst, Critic. |
| **Pre-Flight Validation (`NEW-T3`)** | **VERIFIED (TESTS)** | Ready | 22/22 unit tests passing in `tests/test_agent_loop.py`. |
| **Knowledge Base (OKF Lane)** | **VERIFIED (DATA)** | Ready | Seeded MRPL SOPs in `kb/store.jsonl` with line-span citation locators (`L14-L52`). |
| **Deliverables (MRPL DOCX)** | **VERIFIED (TEMPLATE)**| Ready | Branded Word template generated at `workspace/templates/mrpl_approval_template.docx`. |
| **Onboarding Seal API** | **FIXED** | Auto-Fixed | Resolved `DATA_DIR` `AttributeError` in `orchestrator/main.py:449`. |
| **Audit Ledger & Egress Drill** | **VERIFIED (HASH)** | Ready | Tamper-evident SHA-256 chain in `logs/audit.jsonl` + active egress detection. |

---

## 2. Operational Topology ("Where We Are")

```
[ Browser / Operator ] (Native Speed)
         │  http://127.0.0.1:8000
         ▼
[ Local Orchestrator ] (Windows Laptop)
   ├── Fast API backend + CSRF / Session Auth
   ├── Multi-Agent Planner & Pre-flight Validator (NEW-T3)
   ├── Curated OKF Knowledge Base & Local SQLite / JSONL stores
   ├── SHA-256 Tamper-evident Hash-Chained Audit Ledger
   └── SSH Hardware Telemetry Probe (`nvidia-smi` over SSH)
         │
         ├── SSH Port-Forward Tunnel: 127.0.0.1:11435 ──▶ [ RunPod GPU Pod :11434 ]
         │                                                 ├── NVIDIA RTX PRO 6000 Blackwell (95.6 GB)
         │                                                 └── Ollama Resident Models:
         │                                                       - qwen2.5-coder:7b (Code)
         │                                                       - qwen3:14b (Reasoning)
         │                                                       - qwen3:8b (General)
         │                                                       - qwen3:4b-instruct (Fast / Judge)
         │                                                       - qwen3-vl:4b-instruct (Vision OCR)
         │                                                       - qwen3-vl:8b (Heavy Vision)
         │                                                       - qwen3-embedding:0.6b (Embedder)
```

---

## 3. What's Left to Run ("Action Plan")

### Step 1: Complete Onboarding in Browser
1. Open `http://127.0.0.1:8000/`.
2. Confirm Step 2 (Machine) displays:
   - GPU: `NVIDIA RTX PRO 6000 Blackwell Server Edition (95.6 GB)`
   - Lane: `GPU only`
   - Engine: `ollama reachable (7/8 approved staged)`
3. Advance through Step 3 (Workstation) & Step 4 (Models).
4. Click **Complete Setup** on Step 5 (Guardrails) to execute `/api/setup/seal`.

### Step 2: 7-Minute SIH Jury Demo Walkthrough
- **Beat 0 (0:00)**: Introduce sovereign architecture. State clearly: *App, agent loop, and audit ledger run locally on this machine; weights are on our dedicated GPU pod.*
- **Beat 1 (0:30) - Code & Sandbox**:
  - Prompt: `Write a python script that reads pump_logs.xlsx, flags days where vibration exceeds the SOP alarm, verify it with a test`
  - Expected: Router picks `qwen2.5-coder:7b`; plan generates and executes in sandbox.
- **Beat 2 (2:30) - Multimodal Document Cross-Check**:
  - Upload scanned report `demo/seed/test_scan.png`.
  - Expected: Router picks `qwen3-vl:4b-instruct`; two-reader cross-check detects discrepancies and flags contested items as `ILLEGIBLE`.
- **Beat 3 (4:00) - Grounded Deliverable Generation**:
  - Prompt: `Draft the approval note for the pump findings with cited SOP clauses, limits, document, and owner.`
  - Expected: Agent runs `kb_search` (OKF lane), retrieves `kb/okf/vibration-thresholds.md` with line spans (`L14-L52`), produces `outputs/approval_note_*.docx` using the official MRPL template.
- **Beat 4 (5:30) - Sovereignty & Egress Drill**:
  - Click **"Attempt external call"** in the UI.
  - Expected: Drill returns honest `egress_reachable` on internet-connected laptop, proving detection isn't faked.
- **Beat 5 (6:15) - Dynamic Model Registry**:
  - Append a test model entry in `models/registry.yaml`.
  - Expected: Instant UI reflection without system recompilation.
