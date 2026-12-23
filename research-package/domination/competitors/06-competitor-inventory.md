# 06 — Competitor Inventory

One row per competitor video supplied in the uploaded analysis file (`analysis.txt`, 190 KB, dated 2026-09-21). The file is the **sole primary evidence** for these teams; they are hackathon submissions and are **not independently published**, so identification is by the team/solution name shown on screen. Country is presumed **India** (SIH) unless a signal says otherwise — marked accordingly.

- **Source:** uploaded `analysis.txt` (screen-recording teardown, timestamps included). Accessed 2026-09-21.
- **Video count:** 11 (the brief anticipated 10–11). All 11 were read in full.
- **Unreadable / silent video:** no video is unreadable (all transcribed), but **two** are slides-only and **one** is a synthetic/AI-generated concept video, i.e. three contain no running software. See the per-row "What was analysed" column.

| # | Team / Solution | Solution type | PS ID shown | Country | Stage (as shown) | Evidence artefact | Threat | What was analysed |
|---|---|---|---|---|---|---|---|---|
| 1 | **Tech Byte — "Sovereign AI"** | Local web RAG workbench (dual-mode Private/Global) | SIH26117 (at 00:00/00:12/03:18) | India (presumed) | Live code | Screen recording | **MEDIUM** | Auth, admin/RBAC, audit table, Private-mode doc summarise, Global-mode web scrape, "Egress Checker" disclaimer, ChatGPT-style negative test |
| 2 | **CoreOne — CoreOne Workbench** | Local web app, single Qwen2.5-8B | SIH26117 adjacent (00:00) | India (presumed) | Partial (static pre-run) | Screen recording | **LOW** | Dashboard, documents tab (FastAPI), pre-baked Plan→Act→Reflect→Verify, empty Agent Runs, static Security tab |
| 3 | **REFINE — Sovereign Appliance v5.7AR** (Simon Jeannot / "Flavor & Flow") | Containerised air-gapped CLI appliance, Qwen2.5-14B / Ollama / Podman | SIH26117-adjacent | India (presumed) | Live CLI | Screen recording | **HIGH** | Fedora + SELinux, rootless Podman, `ollama ps` proof, OCR fallback cascade on receipt photos, multi-pass ledger audit, human-in-loop SQL patch |
| 4 | **Dravix.AI** | Self-hosted LangGraph FSM workbench for MRPL refinery tasks | SIH26117 (explicit MRPL/ONGC) | India (presumed) | Live prototype | Screen recording (high-production) | **CRITICAL (HIGH)** | MRPL badge login, CDU unit select, Boiler B2 corrosion calc, Python sandbox, `.docx`/`.xlsx` downloads, Developer Inspect drawer, Socket Traffic Monitor |
| 5 | **SAGE — "Sovereign Agentic Generative Environment"** | AI-generated concept/marketing video | SIH26117 (claimed) | India (presumed) | **MOCKUP ONLY (no running software)** | Screen recording | **NEGLIGIBLE** | Stock b-roll + synthetic UI mockups with hallucinated gibberish text; 0.00 s of real software |
| 6 | **AIDUO** | PPT-only pitch | PS 26117 (Slide 1, 00:00) | India (presumed) | **SLIDES ONLY** | Screen recording of slides | **NEGLIGIBLE** | 5-slide idea deck: architecture flowchart, stack list (Qwen/Llama, LangGraph, FAISS/Qdrant, Docker), feasibility, ROI |
| 7 | **AIRGAP** | Local web platform: hybrid RAG + SHA-256 audit ledger + calibrated refusal | PS 26117 (MRPL CDU-II / Hydrocracker at 01:17) | India (presumed) | Live code | Screen recording | **HIGH** | Grounded Q&A w/ sentence-level citations, comparative planner, CalibratedRefusal, HSE triage queue, live tamper-simulation, human governance gate |
| 8 | **KRYPTO** (Team Manipulators) | On-prem workbench: 3-model Ollama stack, router, dual OCR+VLM agreement | SIH26117 (app header 00:32) | India (presumed) | Live code | Screen recording + webcam | **CRITICAL (HIGH)** | 7-step agent loop w/ timings, human approval gate, `.docx` opened live, P&ID + handwriting OCR/VLM 96.8% agreement, diagnostics sidebar (router, registry, RBAC, network, health) |
| 9 | **Sovara AI** (Team T6) | PPT-only pitch | PS 26117 (Slide 1) | India (presumed) | **SLIDES ONLY** | Screen recording of slides | **NEGLIGIBLE** | Node.js/Express + Ollama + ChromaDB + LangChain + Docker + MongoDB stack slide; research references slide |
| 10 | **Cortex** (Team Raptor, Tarun; GNUSIH26T105) | Local MERN web app + Ollama (Qwen3:1.7B) | SIH26117 (Slide 1 / header 05:06) | India (presumed) | Live code | Screen recording | **LOW–MEDIUM** | MERN stack, `pdf-parse` extraction, doc summarise, "Export as Word" `.docx` download, `External requests: 0` counter; OCR explicitly "future work" |
| 11 | **INFINOVA** | On-prem workbench: NL objective → JSON DAG/IR compiler + state-machine runtime + RBAC human gates | SIH 26117 (header 00:06/00:31) | India (presumed) | Live code | Screen recording | **CRITICAL (HIGH)** | Auth gate, `ollama ps` proof (qwen3:8b, 6.0 GB), objective→DAG compile, Validate Graph + Simulate Pre-Run, RBAC-rejected approval, immutable commit |

**Threat distribution:** 3 × CRITICAL (Dravix, KRYPTO, INFINOVA) · 3 × HIGH (REFINE, AIRGAP, plus Dravix already counted) → recalculated: CRITICAL 3, HIGH 2 (REFINE, AIRGAP), MEDIUM 1 (Tech Byte), LOW 2 (CoreOne, Raptor), NEGLIGIBLE 3 (SAGE, AIDUO, Sovara).

**Real competitors to beat:** Dravix.AI and KRYPTO (full end-to-end + files + UI), INFINOVA (agentic compilation + RBAC), AIRGAP (audit evidence), REFINE (raw air-gap rigour).

**Non-contenders (no running software):** SAGE (mockup), AIDUO (slides), Sovara (slides) — bolded in the teardown.
