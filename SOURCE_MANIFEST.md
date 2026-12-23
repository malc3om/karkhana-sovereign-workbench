# Source Manifest — KARKHANA Sovereign AI Workbench (PS 26117)

**Consolidated Date:** 2026-12-23
**Destination:** `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\`
**Total Copied:** 283 files, 10.65 MB (originals in `Downloads\` untouched)

---

## 1. Folder Structure

```text
KARKHANA-Sovereign-Workbench/
├── MASTER_README.md                                    # Core dossier (11 sibling docs REQUIRED one
├── ARCHITECTURE.md                                     #   level above sovereign-workbench/ by
├── IMPLEMENTATION_PLAN.md                              #   sovereign-workbench/tests/test_repo_integrity.py)
├── ONBOARDING_AND_WORKSTATIONS.md
├── PRODUCT.md
├── PS26117-sovereign-agentic-ai-workbench-dossier.md
├── PS26117_AUDIT_REPORT.md
├── REQUIREMENTS.md
├── REVIEW_PROMPT.md
├── SKILL.md
├── USER_GUIDE.md
├── MEMORY.md                                           # Working notes from sih finlas (2026-09-28)
├── SOURCE_MANIFEST.md                                  # This file
├── sovereign-workbench/                                # Canonical latest KARKHANA PS 26117 app (197 files)
│   ├── .planning/                                      # GSD codebase map, state & phase plans
│   ├── orchestrator/                                   # FastAPI v0.3.0 backend, router, agent loop, foundry, tools
│   ├── frontend/                                       # TypeScript source + built dist/
│   ├── ui/                                             # Content-hashed served UI assets
│   ├── roles/                                          # 3 seeded role bundles (role.yaml + workstation.yaml)
│   ├── models/registry.yaml                            # Model registry (placement as data)
│   ├── kb/                                             # OKF knowledge base + ingest script + store.jsonl
│   ├── demo/                                           # Demo script, DRIVER_PROMPT.md, seed assets
│   ├── docker/                                         # Airlock compose, nginx, Dockerfile, offline bundle doc
│   ├── gpu-host/                                       # RunPod SSH/bootstrap/staging/scan scripts
│   ├── monitor/                                        # Firewall & witness design
│   ├── sandbox/                                        # Sandbox Dockerfile
│   ├── scripts/                                        # Build, dev, routing eval, Laya/vision checks, offline bundle
│   ├── tests/                                          # Python pytest + frontend domain tests
│   ├── docs/                                           # Locked design specs (00–03)
│   ├── logs/                                           # audit.jsonl + audit.head.json (500 records, no secrets)
│   └── workspace/                                      # Clean state/, template docx, seed uploads, sample outputs
├── research-package/
│   └── domination/                                     # 61 files: PS 26117 research, 11-team teardown, 16 diagrams
└── reference/
    ├── pdfs/                                           # 7 files: Onboarding Guide, implementations, trend analysis, WOrk, analysis.txt
    ├── downloads-docs/                                 # 6 files: SovereignAnalyses.docx, sovereign research.docx, deliverables, SIH2026 template
    ├── gpu-pod-scripts/                                # 3 files: _provision.sh, _recon.sh, _p6.sh (from sihe/)
    ├── ui-review/                                      # 1 file: karkhana_ui_review.md (from antigravity-ide brain 83ef2768)
    └── screenshots/                                    # demo-beats/ (18 files from sih finlas scratch/) + ui-redesign/ (14 PNGs from 83ef2768)s
```

---

## 2. Canonical Version Selection (Downloads Audit)

Three copies of `sovereign-workbench` existed in `C:\Users\sansk\Downloads\`:

| Copy | Files | Latest State | Verdict |
|---|---|---|---|
| **`sihe\sih finlas\sovereign-workbench\`** | 248 | **2026-09-29 00:26** (`git commit 0167c34`, Phase 02 Readiness Complete) | **SELECTED (canonical latest KARKHANA PS 26117)** |
| `sihe\sovereign-workbench\` | 402 | 2026-09-28 11:51 base + 2026-09-30 **NWIS/SMARAN (PS 26121)** layered on top | **EXCLUDED** (older KARKHANA base; NWIS is a separate PS — only `workspace/uploads/pump_logs.csv` pulled as extra sample CSV) |
| `UGC\sovereign-workbench-redesign\` | 342 | 2026-09-27 00:12 (only extra files were `scratch_check_users.py`, `scratch_reset_pass.py`, empty DBs) | **EXCLUDED** (superseded) |

### Why `sih finlas\sovereign-workbench\` is strictly newer for KARKHANA (PS 26117)
- Live remote RunPod SSH `nvidia-smi` telemetry (`orchestrator/system.py` +216L, `orchestrator/hardware.py` +192L, `orchestrator/config.py`, `frontend/src/main.ts`, `frontend/src/types.ts`).
- New backend endpoints: `POST /api/setup/seal`, `GET/POST /api/tasks` in `orchestrator/main.py` *(note: missing `datetime`, `timezone`, and `yaml` imports — flagged in `.planning/codebase/CONCERNS.md`)*.
- `SANDBOX_MODE="demo"` fallback and `Path` import fix in `orchestrator/tools/exec_sandbox.py`.
- Provenance JSON sidecars in `orchestrator/tools/gen_docs.py`.
- Page-aware PDF chunking in `kb/ingest.py` + `kb/okf/corrosion-rate-limits.md`, `kb/okf/pid-review-checklist.md`, and seeded `kb/store.jsonl`.
- Multi-agent role labels in `frontend/src/views.ts`.
- Additional scripts & tests: `tests/test_inference_host.py`, `scripts/{build_offline_bundle.sh,create_test_img.py,routing_eval.py,start-local.ps1,test_laya.py,test_laya_engine.py,test_vision_live.py}`, `demo_driver.js`, `final_comprehensive_jury_verification.js`, `demo/DRIVER_PROMPT.md`, `demo/seed/handwritten_notes.png`, `create_template.py`, `provision_user.py`, `update_user.py`.
- Honest updated `demo/demo_script.md` and `models/registry.yaml` (note: contains demo-appended `llama3:8b` entry).
- Git commit `0167c34a1a6c66f891883b105f2304d48772b836` exists in `C:\Users\sansk\Downloads\sihe\.git` and is an ancestor of `HEAD` (`8df3916`).

### Root Doc Comparison (`sihe\` vs `sihe\sih finlas\`)
All 11 core sibling markdown docs (`ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `PRODUCT.md`, `REQUIREMENTS.md`, `USER_GUIDE.md`, `MASTER_README.md`, `ONBOARDING_AND_WORKSTATIONS.md`, `PS26117-sovereign-agentic-ai-workbench-dossier.md`, `PS26117_AUDIT_REPORT.md`, `REVIEW_PROMPT.md`, `SKILL.md`) were verified **content-identical** (CRLF vs LF differences only). `MEMORY.md` existed only in `sihe\sih finlas\`.

---

## 3. Excluded Items (Intentionally Left in Place)

### Security / Credentials / Runtime Artifacts
- `workspace/state/auth.sqlite3`, `auth.sqlite3.key`, `auth.sqlite3.bak-anushka`, `auth.sqlite3.sealed-*` (live DB & signing key; fresh install initializes via `/api/auth/setup`).
- *Flagged leftover smoke-test state:* `workspace/artifacts/browser-smoke-state/` still contains an older September `auth.sqlite3`, `auth.sqlite3.key`, and `audit.jsonl` copied inside `workspace/artifacts/` (scheduled for removal in Phase 03 `T2.10`).
- `workspace/state/conversations/` (session transcripts).
- `sihe/sih finlas/settings.local.json` (local editor settings).
- `logs/audit.lock`, `_server.err`, `_server.out`, `scratch/` screenshots & debug dumps.
- `node_modules/`, `__pycache__/`, `.pytest_cache/`, `.chrome-smoke/`, `chrome-profile/`.
- Duplicate test uploads (`*acceptance-01-setup.png`, `*asasasasasa.pdf`, hashed duplicate `*_handwritten_notes.png`) and superseded draft outputs (`approval_note_20260928_18*.docx`, `test_calc.py`, `test_verify.py`, `vibration_check.py`).

---

## 4. Verification Baseline (2026-12-23)

- `python -m pytest tests -q` (default env, `laya` installed in venv): **158 passed, 3 failed** (379.68s) — failed on `test_verifier_tiles_a_page_and_reports_that_it_did` (`fitz` vs `PIL.Image` tiling guard in `ocr_vision.py`), `test_laya_engine_reports_not_installed_and_never_hijacks_routing` (`laya` installed in host venv), and `test_no_references_to_documents_that_do_not_exist` (`.planning/` not in `SKIP_DIRS`).
- `bun test`: **23 pass, 0 fail** (64 `expect()` calls, 36ms).
- `bun run check`: requires `bun install` first because `node_modules/` was excluded.
- `logs/audit.jsonl` + `logs/audit.head.json`: **500 records**, `valid: true`, `truncated: false`.
- GSD artifacts generated under `sovereign-workbench/.planning/`: 7-file `codebase/` map, `ROADMAP.md`, `phases/03-consolidation-and-hardening/03-RESEARCH.md`, and `03-PLAN.md` (31 tasks across 4 waves).

## 5. Exhaustive Machine Search Confirmation (2026-12-23)

Searched all user locations (`C:\` — only drive, `7.2 GB` free; all folders and 27 `.git` repos in `Downloads\`; `Desktop\`; `Documents\`; `OneDrive\`; `Dropbox\`; `pod_bundle\`; `hhl\`; full `sihe\.git` history including deleted files; `.gemini\antigravity\brain\`; and `.gemini\antigravity-ide\brain\`):

- **Found & pulled into `reference/`:** `sihe/_provision.sh`, `sihe/_recon.sh`, `sihe/_p6.sh` (`gpu-pod-scripts/`); `karkhana_ui_review.md` (`ui-review/`); 18 demo-beat PNG/TXT captures (`screenshots/demo-beats/`); 14 redesign/onboarding PNGs (`screenshots/ui-redesign/`).
- **Confirmed absent everywhere on disk & git history (must be created fresh, not found):** root `LICENSE` (only NWIS PS 26121 and `tiktok-bulk-downloader` have `LICENSE`), root `README.md`, root `.gitignore`, `.github/workflows/`, `eval/` (`eval/prompts.jsonl`, `eval/report.md`), and `jury_00`–`jury_08` PNGs (`antigravity-ide/brain/9a1580d0-0d6e-4e19-b7d8-34834d791220` no longer exists).
- **Skipped (unrelated or throwaway):** `pod_bundle/` (unrelated account/OTP scripts), `hhl/` (`robotics-3d-syllabus`), `sihe/_encbak/` (older backup copies of `views.ts`/`main.ts`/`app.css`/`roles/README.md`), `sihe/fix_encoding.py` & `d*.py` (one-off cp1252 repair scripts), and `*.webp` recordings / failed login-attempt PNGs in `antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/`.

### Unrelated Projects / Other Problem Statements
- **SMARAN / NWIS (PS 26121, Oil India):** `sihe/reborn/`, `sihe/_nwis_publish/`, `sihe/ppt_build/` (also contains HackIndore SENTINEL decks), `sihe/sovereign-workbench/orchestrator/nwis/`, `frontend/src/nwis/`, `ui/nwis/`, `Downloads/smaran.{pdf,pptx}`, `Downloads/SMARAN_PS26121_SIH2026_Idea_Presentation.pptx`.
- **AgriLoop:** `Downloads/SIHD/`.
- **SIH 26174:** `Downloads/UNFAZED_VYOM_SIH26174vaibhav(1).pdf`.
- **SIH 2025 Project Ishaara report:** `sihe/_sih_venue_report.txt`.
- **Unrelated folders in `sihe/`:** `localmail/`, `research/` (earnings playbook), `outputs/` (IP Exp 5), `sih finlas/Exp-05_PrachiGupta/`, `sih finlas/email_automation/`, `sih finlas/ref 21-10/`.

### Large Installers & General Coursework Media (Not Copied)
- `Downloads/OllamaSetup.exe` (1.92 GB installer — install/download separately on target host).
- General AI/agent study PDFs & NotebookLM audio files in `Downloads/` (e.g., `Smart_AI_Agents_You_Can_Trust.pdf`, `Enterprise_AI_Agent_Deployment.pdf`, `Autonomous_AI_Agent_Playbook.pdf`, `Operationalizing_Responsible_AI.pdf`, `UNIT V — Building & Scaling AI Agents.pdf`, `*.m4a`).
