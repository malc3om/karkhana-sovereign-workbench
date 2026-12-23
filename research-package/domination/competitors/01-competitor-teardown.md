# 01 — Competitor Teardown (per-video schema)

**Source:** uploaded `analysis.txt` (190 KB, dated 2026-09-21) — the only primary evidence for these teams. Timestamps are as transcribed in that file. Confidence tags: **[C]** confirmed on screen (UI text/observable), **[P]** probable (strong inference from on-screen evidence), **[U]** unverified (only asserted/voiceover, or not shown).
**Independence check:** these are hackathon submissions; none could be corroborated from a public product page in this run (see `../research/02-source-validation-ledger.csv`). Treat team names as labels taken from the videos.

Legend for the 6 Expected-Solution criteria: ✅ shown live · 🟡 claimed only · ❌ absent.

---

## Video 1 — Tech Byte — "Sovereign AI"
**PS ID:** SIH26117, *Sovereign On-Premise Agentic AI Workbench* (Theme Smart Automation; MRPL). Visible 00:00/00:12/03:18 **[C]**.
**Solution (≤3 sentences):** A local web workbench "Sovereign AI" for MRPL with dual modes — **Private Mode** (local RAG over uploaded files/images) and **Global Mode** (URL scraping of public web). Local Qwen 2.5 models with evidence-checking, plus an admin console for role-based user approval and audit logging. Functions as a conversational document-QA/RAG chatbot rather than an autonomous agent producing industrial deliverables.
**Tech stack:** Qwen2.5-3B-Instruct (text), Qwen2.5-VL-3B (vision), BGE-small-en-v1.5 (embeddings) — status bar 00:12 **[C]**; Tesseract OCR 00:22 **[C]**; FAISS vector store 00:20 **[C]**; MySQL audit log 00:20 **[C]**; JWT + RBAC (Admin/Operator/Employee) + SSRF defence 00:20 **[C]**; served at `127.0.0.1:8000` **[C]**.
**Demo moments:**
- 00:02–00:11 **[LIVE DEMO]** secure login as user `akif` **[C]**.
- 00:18 **[MOCKUP/PARTIAL]** "Vision Analysis" tab shown, no image analysed **[C]**.
- 00:20 **[SLIDE CLAIM/UI]** "Security & Sovereignty" view: Private=100% on-prem vs Global=SSRF-safe **[C]**.
- 00:21–00:22 **[LIVE DEMO]** System Status green for LLM/Embedding/Vision/OCR/VectorDB/Egress Checker **[C]**.
- 00:24–00:46 **[LIVE DEMO]** Admin panel: enable disabled user `emp_user` 00:34; MySQL audit rows (task duration `39.154s`, failed SSRF fetches) **[C]**.
- 00:54–01:56 **[LIVE DEMO]** Private-mode summarise of `TECH BYTE(SIH 2026).pdf` in 36.758s → markdown with citations + step drawer **[C]**.
- 01:58–02:00 **[LIVE DEMO]** Honesty test: "what is your name" over Aadhaar context → refusal text **[C]**.
- 02:01–03:13 **[LIVE DEMO]** Global Mode: ingest `en.wikipedia.org/wiki/Deep_learning`, QA in 21.081s **[C]**.
- 03:18–03:22 **[LIVE DEMO]** Team-ID modal (SIH26117, MRPL) **[C]**.
- 03:25–03:27 **[LIVE DEMO]** macOS Control Center shows **active external Wi-Fi** **[C]**.
**6 criteria:** (a) ✅ 127.0.0.1:8000; (b) 🟡 static — 3B for text, VL-3B for vision tab, no dynamic router; (c) ❌ chat markdown only, no `.docx`; (d) ❌ none; (e) 🟡 tab exists, no live OCR/VLM grounding; (f) 🟡 "Egress Checker" card disclaims *"not a verified network probe"* and Global Mode actively fetches the web.
**Zero egress:** **ASSERTED, then contradicted on screen.** No packet monitor/firewall; System Status admits *"configured for local processing, not a verified network probe"*; Wi-Fi visibly on and web scraping performed.
**Model selection:** **hardcoded/static** — Qwen2.5-3B is the default; no routing logic.
**Deliverables:** **chat text only** (markdown bullets); no `.docx/.xlsx/.pptx`.
**UI:** **8.0/10** — clean dark mode, good hierarchy, status chips, step drawer, tidy admin tables; deduct for "Settings → Coming soon" placeholders.
**3 strengths:** enterprise RBAC + user-approval panel; detailed MySQL audit rows (user, latency, blocked SSRF); honesty guardrails (explicit retrieval refusal).
**3 exploitable gaps:** zero real file deliverables; unenforced/unproven sovereignty (admitted unverified + live Wi-Fi); no true agentic depth (no sandbox, no routing).
**Worth learning:** "Agent Workflow" step drawer with timings; admin audit-detail view (model, elapsed, source doc, payload); "Evidence Verified" badge under answers.
**Threat: MEDIUM** — polished, working local inference + RBAC + audit, but fails (c), (d) and (f).

---

## Video 2 — CoreOne — "CoreOne Workbench"
**PS ID:** CoreOne Workbench, SIH26117-adjacent (00:00) **[C]**.
**Solution:** Local web app (`localhost:3000`, FastAPI) running Qwen2.5-8B for on-prem document analysis. Shows a planned *Plan → Act → Reflect → Verify* agent loop, RAG over uploaded text, and a `write_output` tool saving markdown. Basic document library + static sovereignty badges.
**Tech stack:** Qwen2.5-8B **[C]**; FastAPI (`Live data from the FastAPI documents endpoint` 01:18) **[C]**; Next.js/React + Tailwind at `localhost:3000` **[C]**; tools `rag_search(...)`, `write_output(...)` **[C]**; local FS `outputs/agent_answer.md` **[C]**.
**Demo moments:**
- 00:00–00:39 **[UI/SETUP]** dashboard with preloaded `Jatin_Garg_Resume.pdf` **[C]**.
- 00:40–01:04 **[STATIC/PRE-RUN]** pre-computed "Agent Result" + Plan/Act/Reflect/Verify card with tool calls; **Execute never clicked live** **[C]**.
- 01:17–01:23 **[LIVE DEMO]** Documents tab (FastAPI listing) with chunk counts **[C]**.
- 01:24–01:25 **[EMPTY STATE]** "Agent Runs" → *"history will appear here"* **[C]**.
- 01:26–01:35 **[SLIDE CLAIM/STATIC]** "Security & Audit" three static rows: 100% Local / Network Blocked / On-Premise; no logs **[C]**.
**6 criteria:** (a) ✅ localhost:3000; (b) ❌ single model; (c) 🟡 `write_output` → raw markdown only, no industrial `.docx`; (d) ❌ static "Sandbox: Ready" badge, no runner; (e) ❌ text resume only; (f) 🟡 static green chips, no proof.
**Zero egress:** **ASSERTED** (static text only; narrator: *"100% local… no Wi-Fi… totally on-premise"* 01:27–01:38).
**Model selection:** **hardcoded single model** (Qwen2.5-8B).
**Deliverables:** **markdown file only**.
**UI:** **5.5/10** — clean typography but an incomplete shell: no live run, empty Agent Runs, 3 hardcoded security rows, ornamental sandbox card.
**3 strengths:** explicit Plan→Act→Reflect→Verify framing; a real `write_output` tool call (recognises disk artifacts); 8B baseline.
**3 exploitable gaps:** static pre-run demo (never triggers live); placeholder tabs; zero multi-model/multimodal/enterprise deliverables.
**Worth learning:** the monospace "TOOL CALLS" code box under the plan — instantly communicates agentic execution.
**Threat: LOW** — incomplete prototype, empty core tabs, no routing/multimodal/`.docx`.

---

## Video 3 — REFINE — Sovereign Appliance v5.7AR (Simon Jeannot / "Flavor & Flow")
**PS ID:** REFINE Sovereign Appliance — on-prem financial & industrial document audit engine, SIH26117-adjacent **[P]**.
**Solution:** Containerised, air-gapped **CLI appliance** on Fedora; ingests mixed inputs (PDF invoices, phone photos of thermal receipts, bank/POS CSV) via layout-aware OCR/parse cascade; local Qwen2.5-14B (Ollama in rootless Podman) categorises transactions, detects discrepancies, runs a multi-pass ledger audit against on-prem SQLite; human-in-the-loop checkpoint emits verified SQL overrides rather than silently mutating records.
**Tech stack:** Fedora + SELinux *Enforcing* + `systemd-inhibit` **[C]**; rootless Podman **[C]**; Ollama at `127.0.0.1:11434` **[C]**; `qwen2.5:14b` (ID `80f3531b9d62`, 10 GB VRAM, 28% CPU / 72% GPU via `ollama ps` 03:41) **[C]**; Tesseract OCR + PyMuPDF geometry **[C]**; SQLite `/app/MASTER_LEDGER.db`, `client_config.json` JSON routing rules, `apply_vcmit_updates.sql` **[C]**.
**Demo moments:**
- 00:01–00:06 **[LIVE DEMO]** GNOME tray — **Wi-Fi fully off**, no active connections **[C]**.
- 00:16–00:40 **[LIVE DEMO]** `./setup.sh` "Sterile Sovereign Node": SELinux check, hardware-ID licence bind, Ollama socket check **[C]**.
- 00:43–01:03 **[LIVE DEMO]** `client_config.json` deterministic routing (`*Monzo*.csv`→ENGINE_B, `*.pdf`→ENGINE_C, regex suppliers, VAT rules) **[C]**.
- 01:25–02:30 **[LIVE DEMO]** messy receipt photos, PDF invoices, POS CSVs in LibreOffice/Viewer **[C]**.
- 03:04–03:30 **[LIVE DEMO]** `./run_client.sh` Sentinel daemon converts receipt photos→enhanced PDFs, spatial layout bounds **[C]**.
- 03:37–03:44 **[LIVE DEMO]** `ollama ps` proves `qwen2.5:14b` in GPU/CPU memory **[C]**.
- 06:27–07:05 **[LIVE DEMO]** OCR fallback cascade on crumpled receipt `[FALLBACK OCR CONDITION] … Tesseract raster` **[C]**.
- 07:31–15:50 **[LIVE DEMO]** autonomous categorisation of 60+ line items into OPERATIONAL_OVERHEAD/TRANSPORT/COGS/STAFF **[C]**.
- 15:55–19:43 **[LIVE DEMO]** Pass-2 ledger audit vs `MASTER_LEDGER.db` with VRAM/socket cooldown retry loops (`Cooling pipeline for 3s… PASSED`) **[C]**.
- 19:44–19:47 **[LIVE DEMO]** HITL checkpoint: 50 examined / 45 verified / 5 flagged → `apply_vcmit_updates.sql`, paused for sign-off **[C]**.
**6 criteria:** (a) ✅ Fedora+PODMAN+Ollama; (b) 🟡 rule-based engine router (A/B/C) + Tesseract fallback, but **one LLM only** (Qwen-14B), no multi-LLM router; (c) 🟡 true end-to-end scan→findings→**SQL patch**, not `.docx`; (d) ❌ no general code interpreter; (e) ✅ real receipt-photo OCR/VLM-layout handling; (f) ✅ **Wi-Fi off + local socket audit + disconnected run**.
**Zero egress:** **PROVEN** (strongest in the field) — Wi-Fi visually off, loopback-only socket, SELinux enforcing, hardware-bound licence.
**Model selection:** **staged deterministic pipeline routing** from `client_config.json`, but no dynamic multi-LLM lane selection.
**Deliverables:** **real operational files** — SQLite DB writes + `.sql` anomaly patch + compliance logs; **no `.docx/.xlsx`**.
**UI:** **3.0/10 (CLI only)** — no GUI; ANSI-colour logs and dual-pane shell. Great for DevOps, inaccessible to non-technical PSU staff.
**3 strengths:** genuine air-gap integrity; robustness on real crumpled scans with OCR fallback; industrial honesty + human-in-the-loop DB safeguard.
**3 exploitable gaps:** zero web UI; no formatted executive deliverables; no Role Foundry (routing needs manual JSON editing).
**Worth learning:** VRAM/socket thermal-recovery retry loop; "propose a `.sql`/`.diff` patch before applying" pattern; terminal `ollama ps` live proof.
**Threat: HIGH** — most authentic sovereignty, but presentation-poor (CLI, no reports).

---

## Video 4 — Dravix.AI
**PS ID:** SIH26117, explicit MRPL/ONGC (MRPL badge `ENG-MRPL-4091`, CDU units, OISD) **[C]**.
**Solution:** Self-hosted, air-gapped industrial AI workbench on an on-prem GPU box automating refinery investigations (corrosion-rate math, P&ID relief-loop audits, OISD-114 compliance). Coordinates multiple open-weight models via an explicit **LangGraph state machine (FSM)** with a specialist router and an isolated sandbox; produces verified `.docx`/`.xlsx` deliverables with live loopback + sovereignty diagnostics.
**Tech stack:** LangGraph FSM (rendered live 02:05/02:18) **[C]**; `Qwen-2.5-Coder-7B`, `Llama-3.2-Vision`, `BGE-Large` (registry 02:05/02:14) **[C]**; isolated Python REPL sandbox (`ISOLATED_SANDBOX`, rootless, zero network 02:18) **[C]**; local Ollama/vLLM on workstation GPU **[P]**; loopback socket monitor + egress packet monitor **[C]**; custom web workbench → native `.docx`/`.xlsx` **[C]**.
**Demo moments:**
- 00:00–01:42 **[SLIDE/MOTION CLAIM]** animated explainer (closed vs open-weight, Ollama, agentic workflow) **[C]**.
- 01:44–01:53 **[LIVE PROTOTYPE]** dashboard + "Secure Plant Access" modal (badge `ENG-MRPL-4091`, Unit `CDU - Crude Distillation`, Role `Safety Officer`) **[C]**.
- 01:54–02:00 **[LIVE PROTOTYPE]** investigation hub (Boiler B2 Corrosion, P&ID Relief Loop, OISD-114) **[C]**.
- 02:01–02:14 **[LIVE DEMO]** Boiler B2 run: retrieves `Plant-Maintenance-SOP-P82.docx`, routes to code sandbox, computes corrosion rate `0.625 mm/year`, emits download cards `Boiler B2 Maintenance Note (.docx)` + `Boiler B2 Analysis Sheet (.xlsx)` **[C]**.
- 02:05–02:14 **[LIVE DEMO]** "Air-Gap Sovereignty Audit" drawer: active registry, zero external bytes, proof derivation **[C]**.
- 02:15–02:26 **[LIVE DEMO]** "Developer Inspect": LangGraph topology, live sandbox Python, raw event logs, loopback socket monitor (`100% Loopback Only`, `Packets Blocked: 0`) **[C]**.
**6 criteria:** (a) ✅ air-gapped local GPU; (b) ✅ routes math/code→Coder-7B, multimodal→Llama-3.2-Vision; (c) ✅ report→`.docx`/`.xlsx`; (d) ✅ Python REPL sandbox; (e) 🟡 P&ID + Llama-Vision featured but the live run shown was text/data corrosion; (f) ✅ live socket monitor + egress audit (UI-level).
**Zero egress:** **ASSERTED (strong, UI-level proof)** — active "Socket Traffic Monitor" saying 100% loopback; **no kernel-labelled packet capture shown**. Narrator: *"that's not a claim, that's verified in real time."* 02:17–02:23.
**Model selection:** **dynamic lane routing with a registry** (routing rationale on 02:03).
**Deliverables:** **real `.docx` + `.xlsx`** with formulas and citations.
**UI:** **9.8/10** — world-class enterprise design, refinery branding, dual Engineer/Developer views, interactive LangGraph, integrated sovereignty drawers.
**3 strengths:** direct MRPL domain customisation (CDU/OISD/P&ID); on-screen LangGraph FSM + sandbox transparency; real files + live socket monitor.
**3 exploitable gaps:** promo-reel feel (zero latency, scripted — likely curated prototype, not a fault-tolerant run on degraded scans); no Role Foundry (roles/tasks hardcoded); no cryptographic hash-chained audit (event log only).
**Worth learning:** "Developer Inspect" toggle; KPI metric cards above findings; MRPL personnel-badge login.
**Threat: CRITICAL (HIGH)** — the technical + visual benchmark.

---

## Video 5 — SAGE — "Sovereign Agentic Generative Environment"
**⚠️ THIS ENTIRE VIDEO IS A PRE-RENDERED, AI-GENERATED CONCEPT/MARKETING VIDEO WITH ZERO RUNNING SOFTWARE. EVERY UI ELEMENT IS A SYNTHETIC IMAGE MOCKUP WITH HALLUCINATED GIBBERISH TEXT.**
**PS ID:** SIH26117 (claimed) **[U]**.
**Solution:** A concept/marketing vision claiming an on-prem generative environment processing blueprints/handwriting/PDFs into reports, slides and budget sheets behind biometric + data-residency perimeters. No backend, model pipeline or functional UI exists in the video.
**Tech stack:** **none shown** — no models, frameworks or servers named or running.
**Demo moments (all MOCKUP):** stock office b-roll + synthetic overlays 00:00–00:10; stylised "SAGE" monitor 00:11–00:19; 3D server-room render 00:20–00:30; phone-over-notes → conceptual blueprint 00:31–00:39; mock chat prompt dissolving into hallucinated gibberish UI (`"SAGE, plase analysis Preports repors"`, `"Crepect Sumrnices"`) 00:40–00:49; medical/biometric stock 00:50–00:57. **0.00 seconds of real running software.**
**6 criteria:** all ❌ (a–f absent).
**Zero egress:** **ASSERTED in voiceover only** (00:21–00:29); no networks/sockets shown.
**Model selection:** absent. **Deliverables:** none (synthetic images, no files). **UI:** **1.0/10 (pure mockup)**, evidenced by misspelled generative text.
**3 strengths:** production value/pacing; captures the full executive wish-list (report+deck+budget); corporate branding.
**3 exploitable gaps:** 100% vaporware; hallucinated artifacts prove no prototype; fails all 6 criteria.
**Worth learning:** the "three-deliverable bundle" concept (report + sheet + deck from one session).
**Threat: NEGLIGIBLE** — vaporware.

---

## Video 6 — AIDUO
**⚠️ PPT-ONLY PITCH — ZERO RUNNING SOFTWARE, NO CODE, NO MODEL, NO UI.**
**PS ID:** PS 26117 (Slide 1) **[C]**.
**Solution:** Theoretical air-gapped workbench proposal for MRPL routing tasks to open-weight models (Qwen/Llama) via LangGraph; conceptual plan→execute→validate loop, local RAG, Dockerised Python sandbox, Word/PPT/Excel output. Idea deck only.
**Tech stack (slide claims):** Qwen, Llama; LangGraph; FAISS, Qdrant; Python, FastAPI; Pandas, PyMuPDF, OpenPyXL; Docker sandbox; local GPU/air-gapped server.
**Demo moments (all SLIDE CLAIM):** title/context 00:00–01:08; idea slide 01:09–02:01; technical approach (architecture + stack) 02:02–04:12; feasibility 04:13–04:59; impact 05:00–05:35; close 05:36–06:31. **0.00 s running software.**
**6 criteria:** all 🟡 claimed only.
**Zero egress:** **ASSERTED** (slide footer: *"ENTIRE WORKFLOW ON-PREMISE — ZERO EXTERNAL AI/API CALLS"*).
**Model selection:** slide-level conceptual router. **Deliverables:** slide promises only. **UI:** **0/10 (no UI)**.
**3 strengths:** 100% PS-text alignment; well-structured architecture flowchart; accurate risk identification (VRAM, OCR degradation, hallucination).
**3 exploitable gaps:** no software at all; generic buzzword soup; no working innovations.
**Worth learning:** a dedicated "Safety & Verification Gateway" block in the architecture diagram.
**Threat: NEGLIGIBLE.**

---

## Video 7 — AIRGAP
**PS ID:** PS 26117 (MRPL CDU-II / Hydrocracker Precursor Triage, 01:17) **[C]**.
**Solution:** On-prem air-gapped web platform (`localhost:4180`) for refinery safety engineering: hybrid RAG, near-miss incident precursor triage, SHA-256 chained audit ledger. Grounded answers with sentence-level citations mapped to source excerpts; "Calibrated Refusal" when documentation is missing; live tamper-detection that flags broken hash chains in red; Human Governance Approval modal for critical actions.
**Tech stack:** open-weight models (Qwen/Llama voiceover; top bar "Dual-Engine Model") **[C]**; hybrid lexical+dense RAG **[C]**; SHA-256 append-only hash-chained audit ledger + prompt-injection filters + RBAC **[C]**; dark-mode web at `localhost:4180` with split-pane highlighting **[C]**.
**Demo moments:**
- 00:00–01:15 **[SLIDE/VOICE CLAIM]** intro (hybrid RAG, policy enforcement) **[C]**.
- 01:17–01:30 **[LIVE DEMO]** grounded Q&A (Hydrocracker R-101 limits) with green-check citations linked to highlighted manual **[C]**.
- 01:31–01:43 **[LIVE DEMO]** comparative query → auto 3-step plan + side-by-side table with citations **[C]**.
- 01:44–01:54 **[LIVE DEMO]** Calibrated Refusal for unrecorded "Reactor R-202 Plant 4" **[C]**.
- 01:55–02:26 **[LIVE DEMO]** HSE precursor triage of 12 near-miss logs, risk bars, 90-day recurrence **[C]**.
- 02:27–02:45 **[LIVE DEMO]** **"Simulate Tamper Event"** → row #271 turns red `TAMPER DETECTED: Hash mismatch`; restore on approval **[C]**.
- 02:46–02:52 **[LIVE DEMO]** Human Governance Gate modal for high-risk overrides **[C]**.
**6 criteria:** (a) ✅ localhost:4180; (b) 🟡 "Dual-Engine" label, no routing logic shown; (c) ❌ UI tables/text only, **no files**; (d) ❌ none; (e) 🟡 drawings mentioned in voiceover, all live demos are text; (f) 🟡 top badge `EGRESS AUDIT: PASS (ZERO LEAKAGE)`, no packet capture.
**Zero egress:** **ASSERTED** (static badge + voiceover). **Model selection:** static/dual-engine claim. **Deliverables:** **UI text/queues only**, no files.
**UI:** **9.0/10** — clean; split-screen citation highlighting and interactive tamper-sim ledger are excellent.
**3 strengths:** live tamper-evident hash-chain simulation; interactive split-screen grounding; Calibrated Refusal.
**3 exploitable gaps:** zero file deliverables; no sandbox/multimodal OCR; unverified egress (static badge).
**Worth learning:** "Simulate Tamper Event" button; sentence-level source highlighting; `CalibratedRefusalIssued` badge.
**Threat: HIGH.**

---

## Video 8 — KRYPTO (Team Manipulators)
**PS ID:** SIH26117 (app header 00:32) **[C]**.
**Solution:** Fully functional on-prem industrial workbench (`localhost:5173`, FastAPI backend) on local Ollama (`Qwen2.5-Reasoning`, `Qwen2.5-Coder`, `Qwen2.5-VL`): explainable multi-model router, 7-step verifiable agent loop, dual OCR + VLM agreement scoring for handwritten P&ID notes, mandatory human-in-loop approval gate before compiling real `.docx` reports and `.xlsx` tables. Diagnostics drawer shows live registry, RBAC, zero-egress monitor, hash-chained audit.
**Tech stack:** Qwen2.5-Reasoning / -Coder / -VL via Ollama (`localhost:11434`, System Health 03:49) **[C]**; Tesseract OCR v5.5.0 **[C]**; Python+FastAPI (8000) **[C]**; React/Vite (`localhost:5173`) **[C]**; SQLite audit/db + SHA-256 hash-chained provenance **[C]**; python-docx + OpenPyXL **[C]**; document-level RBAC **[C]**.
**Demo moments:**
- 00:00–00:31 **[SLIDE/WEBCAM]** intro **[C]**.
- 00:32–01:13 **[LIVE DEMO]** dashboard (`Local AI Connected`, `Zero Egress`, `Role: ENGINEER`) **[C]**.
- 01:14–01:30 **[LIVE DEMO]** 7-step loop with timings: classify (17ms) → retrieve SOP (578ms) → inspect register (30ms) → analyse (4934ms) → validate grounding → prepare summary → request approval **[C]**.
- 01:31–02:26 **[LIVE DEMO]** grounded findings with citations (SOP/Inspection/Register) **[C]**.
- 02:27–02:45 **[LIVE DEMO]** human approval → `Krypto_Unit4_Inspection_Report.docx` + `Krypto_Findings.xlsx` **[C]**.
- 02:42–02:53 **[LIVE DEMO]** `.docx` (38.8 KB) downloaded and **opened live in Word** **[C]**.
- 02:55–03:23 **[LIVE DEMO]** P&ID + handwritten sticky note → Qwen2.5-VL (28ms) + Tesseract (conf 84.1%) → **Agreement Score 96.8% (OCR vs Vision)**, 4 components cross-ref'd **[C]**.
- 03:24–03:51 **[LIVE DEMO]** diagnostics: router rationale, registry (+Add Local Model), RBAC table, network (`External Connections: 0`, `Cloud AI APIs: BLOCKED`), system health **[C]**.
**6 criteria:** (a) ✅; (b) ✅ explainable router (text→Reasoning, diagram→VL); (c) ✅ docx/xlsx; (d) 🟡 coder in registry + "Run Python Calculation" button, no live REPL shown; (e) ✅ OCR+VLM agreement; (f) 🟡 UI labels only, no OS socket sniffer.
**Zero egress:** **ASSERTED (UI-level)** — `External Connections: 0`, `Cloud AI APIs: BLOCKED`; no kernel proof.
**Model selection:** **real explainable router** with rationale log. **Deliverables:** **real `.docx`/`.xlsx`, opened live.**
**UI:** **9.6/10** — exceptional engineering dashboard; live step timers; approval modal; deep diagnostics drawer.
**3 strengths:** dual OCR+VLM agreement scoring (96.8%); transparent explainable router; complete end-to-end file pipeline behind a human gate.
**3 exploitable gaps:** no Role Foundry (hardcoded ENGINEER/OPERATOR/MANAGER dropdown); no live sandbox shown; egress unproven at kernel level.
**Worth learning:** the **Agreement Score** card; the "why this model was selected" explainability card; RBAC restricted-document red badges.
**Threat: CRITICAL (HIGH).**

---

## Video 9 — Sovara AI (Team T6)
**⚠️ PPT-ONLY PITCH — ZERO RUNNING SOFTWARE, NO MODEL, NO UI.**
**PS ID:** PS 26117 (Slide 1) **[C]**.
**Solution:** Conceptual on-prem agentic workbench "Sovara AI" for defence/PSU/refineries processing scattered confidential SOPs/drawings without cloud egress. Node.js/Express + Ollama + ChromaDB + LangChain + Docker sandbox. Idea slides only.
**Tech stack (slide claims):** React+Vite, Lucide; Node.js+Express; Ollama + local multimodal LLMs; LangChain + custom tools; ChromaDB; MongoDB; Tesseract; Docker sandbox; python-docx/xlsx/pptx; RBAC + audit logs.
**Demo moments (all SLIDE CLAIM):** title/context 00:00–00:35; Sovara slide 00:36–01:01; technical approach 01:02–01:37; feasibility 01:38–01:58; impact 01:59–02:15; research references (Deloitte, IBM, ScienceDirect) 02:16–02:40; thank-you 02:41–02:50. **0.00 s running software.**
**6 criteria:** all 🟡 claimed only. **Zero egress:** **ASSERTED** (`SOVEREIGN BY DESIGN`, `On-Premise No Cloud API`). **Model selection:** slide diagram only. **Deliverables:** slide promises only. **UI:** **0/10.**
**3 strengths:** academic rigour (cited literature); Node.js/Express stack differentiator; clear problem formulation.
**3 exploitable gaps:** no software; generic buzzwords; no working innovations. **Worth learning:** a "Research & References" slide to justify on-prem architecture.
**Threat: NEGLIGIBLE.**

---

## Video 10 — Cortex (Team Raptor, Tarun; GNUSIH26T105)
**PS ID:** SIH26117 (Slide 1 / header 05:06) **[C]**.
**Solution:** Local MERN web workbench "Cortex" (`localhost:1000`) with local Ollama (`Qwen3:1.7B` live; slides cite Llama-3/Mistral-7B) for Indian PSUs/refineries. Upload confidential PDFs → `pdf-parse` extraction → summarise/draft approval note on-prem → export to a `.docx` via the `docx` npm package. UI badges `"Zero external calls"` / `External requests: 0`.
**Tech stack:** React.js (`localhost:1000/app`) + Tailwind **[C]**; Node.js+Express (`server.js`, `wordGenerator.js`, `upload.js`) **[C]**; MongoDB (session metadata) **[C]**; Ollama `localhost:11434`, active `Qwen3:1.7B` (05:10) **[C]**; `pdf-parse` + `docx` npm **[C]**; client-side request counter **[C]**.
**Demo moments:**
- 00:00–05:04 **[SLIDE PITCH]** 6 slides (problem, MERN tree, 8GB-RAM feasibility, OSS refs) **[C]**.
- 05:05–05:09 **[LIVE DEMO]** landing page `localhost:1000` **[C]**.
- 05:10–05:26 **[LIVE DEMO]** workbench `localhost:1000/app`, active model `Qwen3:1.7B`, counter `External requests: 0` **[C]**.
- 05:27–05:36 **[LIVE DEMO]** upload `hrpu-pe-report-october-2022.pdf`, `pdf-parse` extraction **[C]**.
- 05:40–06:43 **[LIVE DEMO]** prompt "extract key findings … draft an approval note" → streamed markdown (contract values) **[C]**.
- 06:58–07:08 **[LIVE DEMO]** "EXPORT AS WORD" → `.docx` downloaded from browser session **[C]**.
**6 criteria:** (a) ✅ localhost:1000 + Ollama; (b) 🟡 slides claim Llama-3/Mistral router, live ran one model; (c) 🟡 text-PDF→markdown→manual export, **not an autonomous loop**; (d) ❌ no sandbox; (e) ❌ `pdf-parse` fails on scans (Slide 4 admits OCR is future work); (f) 🟡 UI counter only, no DevTools/packets.
**Zero egress:** **ASSERTED** (UI counter; presenter invites DevTools check but never opens it).
**Model selection:** single model live; routing claimed on slides. **Deliverables:** **real `.docx`** download.
**UI:** **7.0/10** — clean MERN app but a ChatGPT-style wrapper, not an industrial workbench.
**3 strengths:** native Word export; ultra-low hardware footprint (1.7B/7B on 8 GB); clear enterprise-leakage positioning.
**3 exploitable gaps:** zero multimodal/OCR (fails scanned refinery PDFs); not agentic (chat + manual export); unverified egress.
**Worth learning:** the always-visible `External Requests: 0 | Localhost: XX` counter pill; a "original file securely deleted from server" privacy chip.
**Threat: LOW–MEDIUM.**

---

## Video 11 — INFINOVA
**PS ID:** SIH 26117 (header 00:06/00:31) **[C]**.
**Solution:** On-prem air-gapped agentic workbench (`localhost:3000`) that compiles a natural-language objective into a validated, executable **DAG in an Intermediate Representation (IR/JSON DSL)**, coordinates specialist models (`Qwen3-VL` visual, `Qwen3-8B` reasoning via Ollama), enforces cryptographic **session RBAC** and a deterministic **state-machine runtime** that pauses at mandatory **Human Governance Gates**, committing state to an immutable audit vault.
**Tech stack:** Qwen3:8B (PowerShell `ollama ps` 01:17: 6.0 GB VRAM, 30% CPU / 70% GPU) + Qwen3-VL **[C]**; "Infinova Workflow Compiler v2.4.1" (NL→4-node DAG IR/DSL) **[C]**; custom state-machine DAG runtime + graph validator + pre-run simulator **[C]**; multi-tier auth (`employee`, `chief_engineer_jvr`, `lead_inspector_ras`, `admin`) **[C]**; `localhost:3000` + Ollama `11434` **[C]**.
**Demo moments:**
- 00:00–00:15 **[LIVE DEMO]** unauthenticated upload rejected (`NOT AUTHENTICATED`) **[C]**.
- 00:16–00:30 **[LIVE DEMO]** login as `employee` **[C]**.
- 00:31–01:09 **[LIVE DEMO]** ingest `Velqon_Demo_Maintenance_Incident_Report.pdf` (2 pp, 7.6 KB, CONFIDENTIAL) with NL objective **[C]**.
- 01:11–01:21 **[LIVE DEMO]** PowerShell `ollama ps` proves `qwen3:8b` (ID `5801af067a9f`, 6.0 GB) local **[C]**.
- 01:28–02:04 **[LIVE DEMO]** objective→workflow `wf_9c4c36ad8039`: `01 pdf_processor → 02 qwen3_vl → 03 qwen3_reasoning → 04 human_reviewer`, with JSON DSL shown **[C]**.
- 02:05–02:11 **[LIVE DEMO]** "Validate Graph" (acyclic) + "Simulate Pre-Run" **[C]**.
- 02:12–02:49 **[LIVE DEMO]** execution halts at Step 4 `HUMAN APPROVAL REQUIRED`; `employee` click → `RESUME ERROR: Administrator access required` **[C]**.
- 02:50–03:52 **[LIVE DEMO]** re-login as `admin`, inspect JSON payloads (spindle overheating, surface pitting, bearing vibration, thermal runaway), approve, immutable commit, green completion banner **[C]**.
**6 criteria:** (a) ✅ localhost:3000; (b) ✅ compiler dispatches pdf_processor / qwen3_vl / qwen3_reasoning; (c) 🟡 full pipeline executed but **output is JSON state/audit, no `.docx`/`.xlsx`**; (d) ❌ no sandbox; (e) ✅ qwen3_vl on scan; (f) 🟡 header `NETWORK ISOLATED: External requests blocked`, app gateway only; `ollama ps` proves local model but not zero egress.
**Zero egress:** **ASSERTED** (app-gateway label + local `ollama ps`); no OS socket/iptables proof.
**Model selection:** **compiler-driven DSL lane routing** (capability binding with dependencies).
**Deliverables:** **structured JSON state/audit only**, no downloadable files.
**UI:** **9.5/10** — high-grade cyber-industrial interface; Command Center, compiler, DAG visualizer, runtime monitors.
**3 strengths:** NL→IR/DSL compiler (elite); enforced RBAC at the human-approval gate; live `ollama ps` proof.
**3 exploitable gaps:** zero formatted file deliverables; no code sandbox; compiles a **one-off DAG**, not a reusable org-owned role.
**Worth learning:** pre-flight "Validate Graph" + "Simulate Pre-Run"; RBAC rejection on approval gates; the IR/JSON DSL drawer.
**Threat: CRITICAL (HIGH).**

---

## Cross-cutting notes

- **Universal baseline (table stakes):** local quantized **Qwen2.5 family** models served via **Ollama**; "Air-Gapped/Zero-Egress" branding; RAG over documents; FastAPI (dominant) or Node/Express.
- **The three non-runners:** SAGE (mockup), AIDUO (slides), Sovara (slides) — none has software.
- **The real bar:** Dravix (files + sandbox + LangGraph) and KRYPTO (router + dual-OCR agreement + files) are the teams to beat; INFINOVA leads on agentic compilation, AIRGAP on audit evidence, REFINE on raw air-gap rigour.
- **Nobody** in the 11 shows: a **no-code SOP→role compiler**, an **`ILLEGIBLE`-first honesty protocol**, or **real `.docx`+`.xlsx`+`.pptx` from one session backed by a hash-chained audit**. See `03-synthesis-matrix.md`.
