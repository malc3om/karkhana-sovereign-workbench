# KARKHANA Sovereign On-Premise Agentic AI Workbench — Roadmap (PS 26117, MRPL)

**Workspace:** `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\sovereign-workbench` (sibling dossier & README docs one level above in `KARKHANA-Sovereign-Workbench/`)  
**Updated:** 2026-12-23  
**Architecture Baseline:** FastAPI (`orchestrator/`, 34 `.py` modules, 40 routes) + Bun/TypeScript/GSAP UI (`frontend/src/` built into `ui/`) + YAML role bundles (`roles/`) + hash-chained audit ledger (`logs/audit.jsonl` + `logs/audit.head.json`) + optional Laya L1 semantic router (`laya==0.3.21`).

---

## Phase Overview

| Phase | Name | Status | Scope & Verified Facts | Key Artifact |
|---|---|---|---|---|
| **01** | **Initial Architecture, Core Runtime & Role Foundry** | **DONE** | Implemented single-host FastAPI orchestrator, Argon2id/CSRF/session auth, opaque upload/artifact handles, server-authoritative step-budget clamping, plan-approval gate, 3-clamp Role Foundry compiler (`orchestrator/foundry.py`), hash-chained audit trail with `.head.json` anchor, OKF curated knowledge lane, and compiled Bun/TypeScript UI (`ui/`). | `../ARCHITECTURE.md`, `orchestrator/`, `frontend/src/`, `roles/` |
| **02** | **Readiness & Verification (Demo Pass)** | **DONE** *(reconciled 2026-12-23)* | Executed local orchestrator + SSH-tunneled GPU verification pass and captured jury screenshots and sample deliverables (`approval_note_*.docx`, `pump_log_analyzer.py`). **Corrected honest baseline facts (replacing stale `STATE.md` / `COMPLETION.md` claims):** `logs/audit.jsonl` holds **500** SHA-256 verified records (not 486; `audit.verify()` returns `valid: true`, `truncated: false`); workspace is **not** currently a git repository (no `.git/` directory, not commit `0167c34`); `workspace/state/` has no users (`[]`), while `workspace/artifacts/browser-smoke-state/` still contains a leftover `auth.sqlite3` + `.key` + `audit.jsonl`; `final_comprehensive_jury_verification.js` clicked "Skip for now" (never exercising `POST /api/setup/seal`) and force-enabled disabled `button[data-action="plan-approve"]`; `demo_driver.js` appended `llama3:8b` (`license: Llama-3`) into `models/registry.yaml`. | `.planning/phases/02-readiness-completion/COMPLETION.md`, `.planning/STATE.md` |
| **03** | **Consolidation & Hardening** | **PLANNED** | 4-wave surgical hardening with zero architectural rewrite: **Wave 1** P0 runtime/routing/UI/tool fixes (`main.py`, `tokenize.py`, `ocr_vision.py`, `hardware.py`, `main.ts`, `views.ts`, `routing_eval.py`); **Wave 2** P1 fail-closed defaults, sandbox allowlisted env & confinement, NTFS junction check, Role Foundry ceiling fixes, honest `gen_docs` provenance, `LAYA_REQUIRED` fail-closed, `iptables` `-i` + full pod egress drop, registry license restoration, credential/smoke-state scrub; **Wave 3** end-to-end `output_folder` wiring, frontend P2 polish, `kb/okf/index.md` 6-concept update, `scripts/build.ts` / `scripts/dev.ts` alignment, offline bundle pin (`laya==0.3.21` + revision `55cf4c4e...`), full pytest & Bun suite repair (`tests/conftest.py` isolation, 0 failed); **Wave 4** doc reconciliation, offline `eval/` harness + `eval/report.md`, Linux air-gap venue proof runbook, clean root `git` baseline commit. | `.planning/phases/03-consolidation-and-hardening/03-PLAN.md` |
| **04** | **Linux Air-Gapped Venue Proof** | **NEXT** *(pending target host)* | Execute `docs/venue-airgap-proof.md` on the air-gapped Linux target: pinned `swb-sandbox:latest` Docker negative probes (`--network none`, `--read-only`, host secret denial, real `pytest` pass); live `monitor/setup-firewall.sh` dynamic bridge + `-i "$BRIDGE"` + `tcpdump` pcap + `dmesg` `SWB_BLOCKED_EGRESS` correlation during `POST /api/sovereignty/drill`; offline Laya staging (`convaiinnovations/laya` revision `55cf4c4ebb4ebe31b2550e8bdf3bd21b99753851`, `HF_HUB_OFFLINE=1`, `LAYA_REVISION=reviewed`, root `config.json` `choice:6-10` verification); manual symlink + Windows `mklink /J` junction test; official `sih.gov.in` PS 26117 PDF wording audit. | `docs/venue-airgap-proof.md` *(created in Phase 03 Wave 4; executed in Phase 04)* |

---

## Deferred Beyond Phase 04

- **Monolith decomposition (CONCERNS P2-15):** Split `frontend/src/main.ts` (2,188 L), `frontend/src/views.ts` (1,520 L), `orchestrator/hardware.py` (1,454 L), and `orchestrator/main.py` (1,219 L) into modular routers/views only after Phase 04 venue proof freezes.
- **Unbuilt roadmap capabilities:** `sympy` step-shown calculation runtime, Qdrant hybrid retrieval (currently profile-gated idle service in Compose), and per-process eBPF/Falco `/ws/radar` egress witness.
- **PaddleOCR-VL GGUF/CPU lane:** Remains `status: pending` in `models/registry.yaml` until CUDA 12.6 + vLLM or validated GGUF runtime benchmarks are recorded.
- **External audit anchor:** Replicating `logs/audit.head.json` to an immutable off-host store remains a deployment-time operational requirement beyond single-disk workstation mode.

---

## Phase Gate Summary

1. **Phase 03 Entry:** Complete read-only audit (`CONCERNS.md`, `CONVENTIONS.md`, `TESTING.md`, `03-RESEARCH.md`) — **satisfied 2026-12-23**.
2. **Phase 03 Exit:** All 31 tasks in `03-PLAN.md` completed; `bun install && bun run check && bun test && bun run build` exit `0`; `python -m pytest tests -q` exits `0` (both default env and `LAYA_ENABLED=0 USE_LLM_JUDGE=0 SWB_PROFILE=cpu`); `eval/report.md` generated; `docs/venue-airgap-proof.md` written; clean `git` baseline committed excluding runtime DBs/keys.
3. **Phase 04 Exit:** Captured pcap checksum, `SWB_BLOCKED_EGRESS` kernel log lines, Docker negative-probe transcripts, offline Laya `status()["state"] == "active"` output, and verified official PS 26117 wording archived alongside release tag.
