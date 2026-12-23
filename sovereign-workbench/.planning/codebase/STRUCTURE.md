# Codebase Structure

**Workspace root:** `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench\sovereign-workbench`
**Parent folder:** `C:\Users\sansk\Downloads\KARKHANA-Sovereign-Workbench` (holds 11 core sibling docs + `MEMORY.md` + `SOURCE_MANIFEST.md` + `reference/` + `research-package/`)
**Date:** 2026-12-23
**Status:** Verified directly from filesystem listings and file reads.

---

## 1. Parent & Repository Tree

```text
KARKHANA-Sovereign-Workbench/             (parent — required by tests/test_repo_integrity.py)
├── ARCHITECTURE.md                       (core sibling doc)
├── IMPLEMENTATION_PLAN.md                (core sibling doc)
├── MASTER_README.md                      (core sibling doc)
├── ONBOARDING_AND_WORKSTATIONS.md        (core sibling doc)
├── PRODUCT.md                            (core sibling doc)
├── PS26117-sovereign-agentic-ai-workbench-dossier.md
├── PS26117_AUDIT_REPORT.md               (core sibling doc)
├── REQUIREMENTS.md                       (core sibling doc)
├── REVIEW_PROMPT.md                      (core sibling doc)
├── SKILL.md                              (core sibling doc)
├── USER_GUIDE.md                         (core sibling doc)
├── MEMORY.md                             (working notes)
├── SOURCE_MANIFEST.md                    (consolidation audit)
├── reference/                            (external PDFs & docx references)
├── research-package/                     (PS 26117 teardown & diagrams)
└── sovereign-workbench/                  <-- THIS REPOSITORY
    ├── .dockerignore                     (24 lines)
    ├── .gitignore                        (28 lines)
    ├── README.md                         (171 lines)
    ├── package.json                      (22 lines; bun@1.4.2, gsap, playwright, ts 7)
    ├── bun.lock                          (74 lines)
    ├── tsconfig.json                     (18 lines; strict TS config)
    ├── create_template.py                (22 lines; generates workspace/templates/mrpl_approval_template.docx)
    ├── provision_user.py                 (29 lines; inserts demo_user/demo_password directly into auth.sqlite3)
    ├── update_user.py                    (15 lines; updates demo_user personas_json to all 3 seed roles)
    ├── demo_driver.js                    (198 lines; Playwright screenshot driver)
    ├── final_comprehensive_jury_verification.js (270 lines; Playwright verification script)
    │
    ├── .planning/                        # GSD planning & codebase maps
    │   ├── STATE.md
    │   ├── codebase/                     # ARCHITECTURE.md, STRUCTURE.md, STACK.md, CONVENTIONS.md,
    │   │                                 # INTEGRATIONS.md, TESTING.md, CONCERNS.md
    │   └── phases/                       # 01-demo-blockers/, 02-readiness-completion/
    │
    ├── orchestrator/                     # FastAPI backend (Python 3.11/3.12)
    │   ├── __init__.py                   (0 B)
    │   ├── main.py                       (1,219 lines; FastAPI app, 40 routes, middleware, mounts)
    │   ├── config.py                     (112 lines; env-driven paths, budgets, feature flags)
    │   ├── security.py                   (347 lines; AuthStore SQLite, Argon2id, sessions, CSRF, rate limit)
    │   ├── audit.py                      (337 lines; SHA-256 JSONL chain, file lock, .head.json anchor)
    │   ├── policy.py                     (246 lines; PersonaPolicy, glob checks, path jail, step clamping)
    │   ├── roles.py                      (260 lines; disk discovery of role.yaml + workstation.yaml)
    │   ├── foundry.py                    (514 lines; admin Role Foundry compiler, ceiling clamp, atomic install)
    │   ├── planner.py                    (296 lines; NEW-T3 deterministic preflight plan validator)
    │   ├── runs.py                       (90 lines; in-memory PendingRun store, 15m TTL, max 32)
    │   ├── registry.py                   (231 lines; models/registry.yaml loader & capability selection)
    │   ├── llm.py                        (51 lines; httpx client for Ollama /v1/chat/completions & /api/embed)
    │   ├── artifacts.py                  (109 lines; flat workspace/outputs/ listing & SHA-256 download ids)
    │   ├── conversations.py              (291 lines; per-user JSON history + bounded run snapshots)
    │   ├── tokenize.py                   (125 lines; exact token count via Ollama /api/embed prompt_eval_count)
    │   ├── system.py                     (416 lines; local probes, SSH nvidia-smi transport, detected_profile)
    │   ├── hardware.py                   (1,454 lines; llmfit-style detect, 4-axis score, recommend, install_plan)
    │   ├── requirements.txt              (core Python dependencies)
    │   ├── requirements-dev.txt          (dev/test dependencies)
    │   ├── requirements-routing.txt      (optional Laya/semantic routing stack)
    │   ├── agent/
    │   │   ├── __init__.py               (0 B)
    │   │   ├── loop.py                   (210 lines; governed ReAct loop + grounding verifier)
    │   │   └── prompts.py                (28 lines; strict JSON SYSTEM_TEMPLATE)
    │   ├── kb/
    │   │   ├── __init__.py               (74 B)
    │   │   └── okf.py                    (275 lines; Open Knowledge Format loader & line-span search)
    │   ├── router/
    │   │   ├── __init__.py               (0 B)
    │   │   ├── router.py                 (233 lines; L0->L1->L2->placement->registry->preflight)
    │   │   ├── rules.py                  (32 lines; L0 deterministic attachment & keyword rules)
    │   │   ├── classifier.py             (60 lines; KeywordClassifier baseline + EmbeddingClassifier stub)
    │   │   └── laya_engine.py            (122 lines; optional failure-first Laya L1 adapter)
    │   └── tools/
    │       ├── __init__.py               (10 lines; exports Tool, ALL_TOOLS [11 tools])
    │       ├── base.py                   (12 lines; Tool dataclass)
    │       ├── fs_ops.py                 (40 lines; read_file, write_file, list_files)
    │       ├── kb_search.py              (143 lines; kb_search auto|okf|kb + knowledge_lanes)
    │       ├── ocr_vision.py             (304 lines; ocr_vision, extract_findings, NEW-T1/T2)
    │       ├── gen_docs.py               (175 lines; gen_approval_note, gen_excel, gen_ppt + provenance JSON)
    │       └── exec_sandbox.py           (125 lines; exec_sandbox, run_tests; disabled|demo|docker)
    │
    ├── frontend/                         # Bun + TypeScript SPA sources
    │   ├── index.html                    (25 lines; template HTML with #app, #sr-status, #sr-alert, #toast)
    │   ├── dist/                         (gitignored/ephemeral build staging created by scripts/build.ts)
    │   └── src/
    │       ├── main.ts                   (2,188 lines; shell, events, rails, scan TUI, wizard, foundry, boot)
    │       ├── views.ts                  (1,520 lines; HTML template renderers for 9 tabs & dialogs)
    │       ├── types.ts                  (530 lines; shared API/NDJSON/domain TypeScript types)
    │       ├── state.ts                  (303 lines; mutable UiState, TAB_META, FoundryState, ScanState)
    │       ├── api.ts                    (267 lines; typed fetch client, CSRF storage, NDJSON streamer)
    │       ├── domain.ts                 (104 lines; pure escaping, formatting, budget & verdict helpers)
    │       └── app.css                   (966 lines; design system & layout styles)
    │
    ├── ui/                               # Served static output (mounted verbatim by orchestrator/main.py)
    │   ├── index.html                    (25 lines; content-hashed ?v=<sha256[:12]> copy of frontend/index.html)
    │   ├── css/style.css                 (copied from frontend/src/app.css by scripts/build.ts)
    │   ├── js/
    │   │   ├── app.js                    (built minified bundle from frontend/src/main.ts)
    │   │   ├── app.js.map                (linked sourcemap)
    │   │   ├── data.js                   (55 lines; legacy mock fallback from pre-TS UI)
    │   │   └── vendor/                   (legacy vendored gsap.min.js, ScrollTrigger.min.js)
    │   ├── assets/fonts/                 (20 PixelCode *.woff2 local font files)
    │   ├── _legacy_index.html.bak        (archived pre-TS HTML)
    │   └── _archive_v2/                  (archived vanilla JS/CSS UI v2)
    │
    ├── roles/                            # Data-driven role bundles (discovered at request time)
    │   ├── README.md                     (88 lines; role bundle schema contract)
    │   ├── inspection-drawing-reviewer/  (role.yaml 37L + workstation.yaml 41L; status: seed)
    │   ├── internal-tools-engineer/      (role.yaml 37L + workstation.yaml 41L; status: seed)
    │   └── maintenance-approval-drafter/ (role.yaml 38L + workstation.yaml 42L; status: seed)
    │
    ├── models/
    │   └── registry.yaml                 (214 lines; 11 model entries: 8 approved, 2 pending, 1 retired)
    │
    ├── kb/                               # Knowledge base data & ingest utility
    │   ├── ingest.py                     (79 lines; .txt/.md/.csv/.pdf/.docx -> 900-char overlapping chunks)
    │   ├── store.jsonl                   (9 chunks across 8 source names)
    │   └── okf/                          (7 markdown files: index.md + 6 concept files)
    │       ├── index.md                  (22 lines; lists 4 of the 6 concept files)
    │       ├── approval-note.md          (47 lines)
    │       ├── corrosion-rate-limits.md  (47 lines)
    │       ├── evidence-citation.md      (46 lines)
    │       ├── pid-review-checklist.md   (43 lines)
    │       ├── sandbox-rules.md          (42 lines)
    │       └── vibration-thresholds.md   (45 lines)
    │
    ├── docs/                             # Locked PS 26117 design specifications
    │   ├── 00-LOCK.md                    (102 lines; lock manifest & verification log)
    │   ├── 01-research-and-tech-stack.md (136 lines; stack decisions & amendments)
    │   ├── 02-requirements-and-innovation.md (131 lines; C1-C6 criteria & innovations)
    │   └── 03-backend-architecture-and-flows.md (316 lines; topology, flows & API contract)
    │
    ├── demo/                             # Demo playbook & seed inputs
    │   ├── demo_script.md                (65 lines; 7-min laptop+RunPod script & narrowed beats)
    │   ├── DRIVER_PROMPT.md              (149 lines)
    │   ├── make_sample_docs.py           (80 lines)
    │   └── seed/                         (handwritten_notes.png, note_inspection_template.txt, sop_pump_monitoring.txt)
    │
    ├── docker/                           # Airlock deployment & offline bundle docs
    │   ├── docker-compose.yml            (93 lines; ollama, orchestrator, qdrant, nginx edge)
    │   ├── docker-compose.sandbox.yml    (10 lines; Docker socket override enabling SANDBOX_MODE=docker)
    │   ├── Dockerfile.orchestrator       (37 lines; python:3.11-slim + docker-cli, base requirements only)
    │   ├── nginx.conf                    (13 lines; single airlock door, unbuffered NDJSON proxy)
    │   └── offline-bundle.md             (53 lines; staging instructions for air-gapped hosts)
    │
    ├── gpu-host/                         # Remote RunPod provisioning & tunnel scripts
    │   ├── README.md                     (143 lines)
    │   ├── bootstrap-desktop.sh          (155 lines)
    │   ├── scan-pod.sh                   (161 lines)
    │   ├── stage-models.sh               (104 lines)
    │   ├── start-pod.sh                  (123 lines)
    │   └── tunnel.ps1                    (107 lines)
    │
    ├── monitor/                          # Host firewall & witness design
    │   ├── README.md                     (46 lines)
    │   └── setup-firewall.sh             (24 lines)
    │
    ├── sandbox/
    │   └── Dockerfile                    (15 lines; python:3.11-slim, non-root sandbox_user, pytest/numpy/pandas/sympy/matplotlib)
    │
    ├── scripts/                          # Build, dev, eval & smoke utilities
    │   ├── build.ts                      (51 lines; Bun build + copy + SHA-256 cache-bust)
    │   ├── dev.ts                        (41 lines; Bun static server + /api/ proxy)
    │   ├── start-local.ps1               (14 lines; starts uvicorn pointed at RunPod tunnel & SSH probe)
    │   ├── build_offline_bundle.sh       (54 lines)
    │   ├── routing_eval.py               (90 lines)
    │   ├── create_test_img.py            (8 lines)
    │   ├── test_laya.py                  (8 lines)
    │   ├── test_laya_engine.py           (20 lines)
    │   └── test_vision_live.py           (11 lines)
    │
    ├── tests/                            # Pytest suite (8 files) + Bun test (1 file)
    │   ├── test_agent_loop.py            (335 lines)
    │   ├── test_api_security.py          (309 lines)
    │   ├── test_conversations_and_tokens.py (482 lines)
    │   ├── test_foundry.py               (286 lines)
    │   ├── test_inference_host.py        (266 lines)
    │   ├── test_repo_integrity.py        (221 lines; sibling-doc, registry, imports, UI mtime)
    │   ├── test_router.py                (251 lines)
    │   ├── test_workbench_api.py         (572 lines)
    │   └── frontend/domain.test.ts       (220 lines; Bun unit tests for domain.ts)
    │
    ├── logs/                             # Runtime tamper-evident audit ledger
    │   ├── audit.jsonl                   (500 lines; hash-chained audit records)
    │   └── audit.head.json               (separate head anchor, sequence 500)
    │
    └── workspace/                        # Runtime mutable boundary (WORKSPACE)
        ├── state/                        (auth.sqlite3, auth.sqlite3.key; conversations/ created at runtime)
        ├── templates/                    (mrpl_approval_template.docx)
        ├── uploads/                      (opaque <uuid32>_<name> staged inputs + seed files)
        ├── outputs/                      (flat deliverables + .provenance.json sidecars)
        └── artifacts/                    (browser smoke PNGs, PIDs, acceptance & stub scripts)
```

---

## 2. Key Structural Facts & Conventions

- **No `frontend/public/` or `frontend/ui/`:** Frontend source lives in `frontend/src/`; `scripts/build.ts` stages into `frontend/dist/` and copies the built assets into top-level `ui/`, which `orchestrator/main.py` serves directly via `StaticFiles` (`/css`, `/assets`, `/js`) and `FileResponse` (`ui/index.html`).
- **Legacy assets still in `ui/`:** `ui/js/data.js`, `ui/js/vendor/{gsap.min.js,ScrollTrigger.min.js}`, `ui/_legacy_index.html.bak`, and `ui/_archive_v2/` are leftovers from the pre-TypeScript vanilla UI. `scripts/build.ts` does not delete or regenerate them.
- **No root `requirements.txt` or `run_demo.py`:** Python requirements live under `orchestrator/requirements.txt`, `orchestrator/requirements-dev.txt`, and `orchestrator/requirements-routing.txt`. Local startup uses `scripts/start-local.ps1`, `bun run dev`, or `python -m uvicorn orchestrator.main:app --port 8000`.
- **OKF index drift:** `kb/okf/` holds 6 concept files (`approval-note.md`, `corrosion-rate-limits.md`, `evidence-citation.md`, `pid-review-checklist.md`, `sandbox-rules.md`, `vibration-thresholds.md`), while `kb/okf/index.md` currently lists only 4 (missing `corrosion-rate-limits.md` and `pid-review-checklist.md`). `okf.load_concepts()` reads all `*.md` except `index.md`, so search still includes all 6.
- **Build freshness enforced by pytest:** `tests/test_repo_integrity.py::test_generated_ui_is_current_with_the_frontend_sources` fails if any file under `frontend/src/` is newer than `ui/index.html`. Run `bun run build` after any `frontend/src/` edit.
- **Flat `workspace/outputs/` assumption:** `orchestrator/artifacts.py` scans only direct file children of `config.OUTPUTS` matching `_SAFE_NAME`; `orchestrator/tools/gen_docs.py` writes flat files plus `.provenance.json` sidecars there. Subfolders created by `POST /api/output-folders` are not scanned by `artifacts.py` or targeted by `gen_docs.py`.
- **Role-bundle schema contract:** Every role directory under `roles/` must match `^[a-z0-9][a-z0-9-]{1,63}$` and contain `role.yaml` whose `role` field matches the folder name; `workstation.yaml` is optional and presentation-only (cannot widen `role.yaml`).
- **Directory exclusions in `tests/test_repo_integrity.py`:** Integrity scanning skips `node_modules`, `__pycache__`, `.git`, `.chrome-smoke`, `ui`, `workspace`, `dist`, `bundle`, and `.pytest_cache`.
- **Sibling `reference/` archive (one level above app root):** Holds `pdfs/` (7 files), `downloads-docs/` (6 files), `gpu-pod-scripts/` (`_provision.sh`, `_recon.sh`, `_p6.sh` recovered from `sihe/`), `ui-review/` (`karkhana_ui_review.md` recovered from `antigravity-ide`), and `screenshots/` (`demo-beats/` 18 files, `ui-redesign/` 14 PNGs). Machine-wide search (`2026-12-23`) confirmed `LICENSE`, root `README.md`, root `.gitignore`, `.github/workflows/`, `eval/`, and `jury_00`–`jury_08` PNGs do not exist anywhere on `C:\` or in `sihe/.git` history.

---

## 3. Where to Add New Code

| Change / Feature | Primary Location(s) | Required Updates / Verification |
|---|---|---|
| **New open-weight model** | `models/registry.yaml` | Add entry with valid `status` (`approved` \| `pending` \| `retired`), `devices` (`gpu` \| `cpu`), `capabilities`, `rank`, `vram_gb`, `license`. No Python edits required. Run `pytest tests/test_router.py tests/test_repo_integrity.py`. |
| **New governed role (manual)** | `roles/<role-id>/role.yaml` + `workstation.yaml` | Folder name must equal `role:`. Keep `autonomy: L1` initially. Only `seed`/`active`/`approved` are selectable. Update user `personas` or run fresh setup. |
| **New governed role (UI)** | Role Foundry (`POST /api/roles/draft` -> `/install` -> `/approve`) | Admin-only; server clamps to installed org ceiling in `orchestrator/foundry.py`. |
| **New agent tool** | `orchestrator/tools/<module>.py` | Export `Tool(...)` list, append to `ALL_TOOLS` in `orchestrator/tools/__init__.py`, add metadata entry to `TOOL_CATALOGUE` in `orchestrator/foundry.py`, enforce path confinement via `orchestrator/policy.py::safe_workspace_relative`, grant in target `roles/*/role.yaml`. |
| **New routing rule / classifier** | `orchestrator/router/rules.py` (L0) or `classifier.py` / `laya_engine.py` (L1) | Keep `TASK_PLANS` (`orchestrator/router/router.py`), `TASK_CAPABILITY` (`orchestrator/registry.py`), and `laya_engine._QUESTIONS` aligned with any new task class. Run `pytest tests/test_router.py`. |
| **New preflight check** | `orchestrator/planner.py` | Append finding via `result.add(level, code, detail, ...)`; verify `tests/test_agent_loop.py` and UI rendering in `preflightBlock()` (`frontend/src/views.ts`). |
| **New curated OKF concept** | `kb/okf/<concept-slug>.md` | Include YAML frontmatter (`id`, `title`, `tags`, `owner`, `revision`, `updated`, `status: active`) and add a row to `kb/okf/index.md`. Loaded automatically by `orchestrator/kb/okf.py`. |
| **New raw KB document** | `demo/seed/` (or chosen folder) | Run `python kb/ingest.py [folder]` to rebuild `kb/store.jsonl`. Note: `.pdf`/`.docx` require `pypdf`/`python-docx` if present. |
| **New API endpoint** | `orchestrator/main.py` | Use `Depends(current_principal)` for reads, `Depends(require_csrf)` for mutations, local `Depends(require_csrf_admin)` for admin mutations. Return `ApiError(status, code, detail, next_step)`. Add method + types in `frontend/src/api.ts` and `types.ts`. Test in `tests/test_api_security.py` and `tests/test_workbench_api.py`. |
| **New UI tab or view** | `frontend/src/state.ts`, `views.ts`, `main.ts`, `app.css` | Extend `Tab` + `TAB_META` (`state.ts`), add renderer (`views.ts`, escape all strings via `escapeHtml`), add switch case + delegated handlers (`main.ts`), keep zero inline `style=""` (CSP `style-src 'self'`). Run `bun run check`, `bun test`, `bun run build`. |
| **New workstation panel id** | `orchestrator/roles.py::KNOWN_PANELS` + `frontend/src/views.ts::panelCard` | Add exact matching string in both files (avoid typos like `sovereignity_witness`). |
| **New deliverable format** | `orchestrator/tools/gen_docs.py` + `orchestrator/artifacts.py::_MIME` + `orchestrator/roles.py::KNOWN_ARTIFACT_KINDS` | Write flat under `config.OUTPUTS` via `_output_path()` + `.provenance.json` sidecar; declare any new Python dependency in `orchestrator/requirements.txt` and `test_repo_integrity.py` mapping if non-identical import name. |
| **New Python dependency** | `orchestrator/requirements.txt` (or `-dev.txt` / `-routing.txt`) | Required by `tests/test_repo_integrity.py::test_no_third_party_import_without_a_declaration` and offline wheel bundling (`docker/offline-bundle.md`). |
| **New locked spec or architecture change** | `docs/00-LOCK.md`..`docs/03-*.md` | Record a dated amendment row per `docs/00-LOCK.md`. Keep sibling-doc citations valid (`../<doc>.md` from repo root, verified by `tests/test_repo_integrity.py`). |
