# 08 — Competitor Deep Dives ("everything they offer")

**For each competitor:** product surface · workflow order · tech hints (names vs inference) · business model (inferred, marked) · strengths · gaps · explicit **"worth learning"** takeaways. Evidence basis: `analysis.txt` (screen recordings, 2026-09-21). Team names are labels from the videos; none could be corroborated publicly, so product-internal claims stay **inference** unless shown on screen.

**Business-model note:** all 11 are SIH submissions, so their "business model" is inferred from positioning (not a shipping product). Tags: **[PSU-licence]**, **[services]**, **[open-core]**, **[unknown]** are inference, not fact.

---

## 1. Tech Byte — "Sovereign AI" (Video 1)
**Product surface.** Dual-mode local web app: **Private Mode** (local RAG over uploads) and **Global Mode** (URL scraping). Auth + admin console (RBAC: Admin/Operator/Employee), system-status panel, audit table, "Agent Workflow" step drawer, "Evidence Verified" badge.
**Workflow order.** Login → upload/summarise (Private) → step drawer animates (classify→ingest→retrieve→verify) → markdown answer with citations → (Global) switch mode → fetch URL → vectorise → QA → admin inspects audit rows.
**Tech hints.** *Named on screen:* Qwen2.5-3B, Qwen2.5-VL-3B, BGE-small-en-v1.5, Tesseract, FAISS, MySQL, JWT, SSRF layer, `127.0.0.1:8000`. *Inferred:* FastAPI-style local serving.
**Business model.** **[PSU-licence]** — positioned as an enterprise intranet assistant; the admin console implies seat/role management.
**Strengths.** Mature RBAC + approval; detailed audit rows (latency, blocked SSRF); honest retrieval refusal.
**Gaps.** No file deliverables; egress unproven *and contradicted* (Global Mode fetches the web with Wi-Fi on); no sandbox; no real router.
**Worth learning.** (1) the "Agent Workflow" step drawer with per-step timing; (2) audit-detail rows showing model + elapsed + source doc + payload; (3) an "Evidence Verified" provenance badge under answers.

## 2. CoreOne Workbench (Video 2)
**Product surface.** Clean dark web app: dashboard, Documents tab (FastAPI-backed), an "Agent Execution" card (Plan→Act→Reflect→Verify), empty "Agent Runs", static "Security & Audit".
**Workflow order.** Upload text PDF → pre-computed plan card → `rag_search` + `write_output` → markdown saved to `outputs/agent_answer.md`.
**Tech hints.** *Named:* Qwen2.5-8B, FastAPI, Next.js/React, Tailwind, `localhost:3000`. *Inferred:* single-model RAG.
**Business model.** **[unknown]** — team prototype.
**Strengths.** Explicit agent-phase framing; a real `write_output` tool call; 8B baseline.
**Gaps.** Static pre-run demo (Execute never clicked); placeholder tabs; no routing/multimodal/`.docx`.
**Worth learning.** The monospace **"TOOL CALLS"** code box rendering `rag_search(...)` / `write_output(...)` under the plan — cheap, and it signals agentic execution to reviewers.

## 3. REFINE — Sovereign Appliance v5.7AR (Video 3)
**Product surface.** A pure **CLI appliance** (no GUI): Sentinel ingestion daemon, deterministic config-driven engines (A/B/C), multi-pass ledger audit, human-in-the-loop SQL patch.
**Workflow order.** `setup.sh` (SELinux/hardware-bind/socket check) → review `client_config.json` routing → drop inputs (receipt photos, PDFs, CSVs) → `run_client.sh` ingest → OCR fallback → Qwen categorisation → Pass-2 audit vs SQLite → emit `apply_vcmit_updates.sql` (paused for sign-off).
**Tech hints.** *Named:* Fedora, SELinux Enforcing, rootless Podman, Ollama `127.0.0.1:11434`, `qwen2.5:14b`, Tesseract, PyMuPDF, SQLite, `client_config.json`. *Inferred:* financial-reconciliation domain.
**Business model.** **[PSU-licence]/[services]** — an "appliance" sold with a hardware-ID licence, implying per-site licensing + setup services.
**Strengths.** Most authentic air-gap proof in the field; real degraded-scan robustness; industrial honesty (proposes a patch, doesn't silently mutate).
**Gaps.** No GUI (3/10); no `.docx/.xlsx` executive outputs; config requires hand-edited JSON (no Role Foundry).
**Worth learning.** (1) VRAM/socket **thermal-recovery retry loop**; (2) "generate a proposed `.sql`/`.diff` patch before applying" — a superb human-in-the-loop pattern; (3) split-terminal **`ollama ps`** live proof.

## 4. Dravix.AI (Video 4)
**Product surface.** Commercial-grade enterprise workbench with dual views: **Engineer Workspace** and **Developer Inspect**. MRPL-branded login (personnel badge, unit select, role), investigation hub (Boiler B2, P&ID relief loop, OISD-114), KPI metric cards, artifact downloads, LangGraph topology view, sandbox code view, socket monitor.
**Workflow order.** Login (badge/unit/role) → pick investigation → run Boiler B2 → retrieve SOP → sandbox calc → KPI cards → `.docx`/`.xlsx` download → open Developer Inspect (LangGraph, sandbox, sockets).
**Tech hints.** *Named:* LangGraph, `Qwen-2.5-Coder-7B`, `Llama-3.2-Vision`, `BGE-Large`, isolated Python REPL sandbox, loopback socket monitor. *Inferred:* local vLLM/Ollama; MRPL-specific templates hardcoded.
**Business model.** **[PSU-licence]/[services]** — refinery-domain productisation with per-unit configuration.
**Strengths.** Deep MRPL domain fit; on-screen FSM + sandbox transparency; real files + live socket monitor.
**Gaps.** Promo-reel feel (zero latency → curated, likely a scripted prototype); no Role Foundry (hardcoded roles/formulas); audit is a mutable event log.
**Worth learning.** (1) **Developer Inspect toggle** (Operator ↔ Developer/Security); (2) **KPI metric cards** above findings (Corrosion Rate 0.625 mm/yr | CRITICAL); (3) MRPL **personnel-badge** login.

## 5. SAGE (Video 5) — *no running software*
**Product surface.** None — an AI-generated concept/marketing video (stock b-roll + synthetic UI mockups with hallucinated gibberish text).
**Workflow order.** N/A.
**Tech hints.** None.
**Business model.** **[unknown]** — a pitch concept.
**Strengths.** Production value; captures the full three-deliverable wish-list; corporate branding.
**Gaps.** Vaporware; fails all 6 criteria.
**Worth learning.** The **"three-deliverable bundle"** idea: one session → report + sheet + deck.

## 6. AIDUO (Video 6) — *slides only*
**Product surface.** A 5-slide idea pitch (no software). Architecture flowchart: Input → Planner → Router → Tools → Validation → Export, with a "Safety & Verification Gateway".
**Tech hints (claimed).** Qwen, Llama, LangGraph, FAISS, Qdrant, FastAPI, Pandas/PyMuPDF/OpenPyXL, Docker sandbox.
**Business model.** **[unknown]**.
**Strengths.** Perfect PS-text alignment; a correct pipeline diagram; honest risk identification (VRAM, OCR degradation, hallucination).
**Gaps.** No software; buzzword soup; no working innovations.
**Worth learning.** A dedicated **"Safety & Verification Gateway"** block in the architecture diagram (checks outputs against SOP thresholds and confirms zero API calls before release).

## 7. AIRGAP (Video 7)
**Product surface.** Refinery-safety web platform: grounded Q&A with **sentence-level citations** and split-screen manual highlighting; a comparative planner; **Calibrated Refusal**; an HSE near-miss **precursor-triage queue**; a **SHA-256 hash-chain ledger** with **"Simulate Tamper Event"**; a **Human Governance Gate** modal.
**Workflow order.** Ask R-101 limits → green-check citations highlight the manual → comparative query → auto 3-step plan + table → out-of-distribution question → CalibratedRefusal → HSE triage of 12 logs → tamper simulation → governance gate.
**Tech hints.** *Named:* hybrid RAG, SHA-256 append-only chain, RBAC, `localhost:4180`. *Inferred:* Qwen/Llama ("Dual-Engine" label).
**Business model.** **[PSU-licence]** — safety-compliance positioning.
**Strengths.** The live tamper-sim is the strongest single demo beat in the field; interactive grounding; calibrated refusal.
**Gaps.** Zero file deliverables; no sandbox/multimodal OCR; egress is a static badge.
**Worth learning.** (1) **"Simulate Tamper Event"** → row turns red → restore; (2) **sentence-level source highlighting**; (3) a **`CalibratedRefusalIssued`** status badge.

## 8. KRYPTO — Team Manipulators (Video 8)
**Product surface.** Full engineering workbench: dashboard with role switcher; a **7-step agent loop** with live timings; grounded findings with citations; **human approval gate**; `.docx`/`.xlsx` generation; a **P&ID + handwriting tab** with **dual OCR + VLM agreement scoring**; a deep diagnostics drawer (router, registry, RBAC, network, health).
**Workflow order.** Role=ENGINEER → run Unit-4 → 7 steps (classify 17ms → retrieve 578ms → inspect 30ms → analyse 4934ms → validate → summary → request approval) → approve → download + open `.docx` → P&ID tab → Qwen2.5-VL (28ms) + Tesseract (84.1%) → **Agreement 96.8%** → Show Details.
**Tech hints.** *Named:* Qwen2.5-Reasoning/-Coder/-VL via Ollama `11434`, Tesseract 5.5.0, FastAPI (8000), React/Vite (5173), SQLite audit, python-docx + OpenPyXL, RBAC.
**Business model.** **[PSU-licence]** — "workbench" positioning with role-based seats.
**Strengths.** Dual OCR+VLM agreement scoring; transparent explainable router; complete end-to-end file pipeline behind a human gate.
**Gaps.** No Role Foundry (hardcoded role dropdown); no live sandbox shown; egress unproven at kernel level.
**Worth learning.** (1) the **Cross-Model Agreement Score** card (96.8%); (2) the **"Why this model was selected"** explainability card; (3) **RBAC restricted-document red badges**; (4) opening the Word file live.

## 9. Sovara AI — Team T6 (Video 9) — *slides only*
**Product surface.** None (idea deck). Claimed stack: React+Vite, Node.js/Express, Ollama, LangChain, ChromaDB, MongoDB, Tesseract, Docker, python-docx/xlsx/pptx, RBAC.
**Strengths.** Academic rigour (cited literature); a Node/Express stack differentiator; clear problem framing.
**Gaps.** No software; generic buzzwords; no working innovations.
**Worth learning.** A **"Research & References"** slide to justify the on-prem architecture to a jury.

## 10. Cortex — Team Raptor (Video 10)
**Product surface.** MERN web app: landing page, workbench, upload, streamed answer, **"Export as Word"** button, a top-right **`External requests: 0`** counter, footer "Offline. Zero external calls."
**Workflow order.** Login/landing → upload text PDF (`pdf-parse`) → prompt "extract key findings … draft approval note" → streamed markdown → Export as Word → `.docx` download.
**Tech hints.** *Named:* React, Node.js/Express (`server.js`, `wordGenerator.js`, `upload.js`), MongoDB, Ollama `11434`, `Qwen3:1.7B`, `pdf-parse`, `docx` npm, `localhost:1000`.
**Business model.** **[unknown]** — low-hardware-footprint positioning.
**Strengths.** Real `.docx` export; runs on 8 GB RAM laptops; clear cloud-leakage framing.
**Gaps.** No OCR (fails scanned PDFs — admitted); not agentic; egress unverified (UI counter).
**Worth learning.** (1) an always-visible **`External Requests: 0 | Localhost: XX`** telemetry pill; (2) a "original file securely deleted from server" privacy chip.

## 11. INFINOVA (Video 11)
**Product surface.** Cyber-industrial workbench: Command Center, a **Workflow Compiler** (NL objective → IR/JSON DSL), a **DAG visualizer**, a state-machine runtime with **Validate Graph** + **Simulate Pre-Run**, RBAC-gated **Human Approval** states, an immutable audit vault.
**Workflow order.**Unauthenticated upload rejected → login as `employee` → ingest report + NL objective → `ollama ps` proof → compile to `wf_9c4c36ad8039` (`pdf_processor → qwen3_vl → qwen3_reasoning → human_reviewer`) → Validate + Simulate → execute → halt at approval → employee blocked → admin approves → immutable commit.
**Tech hints.** *Named:* `qwen3:8b` (ID `5801af067a9f`, 6.0 GB VRAM), `Qwen3-VL`, "Infinova Workflow Compiler v2.4.1", JSON DSL, multi-tier auth, `localhost:3000`, Ollama `11434`.
**Business model.** **[PSU-licence]** — governance/audit-heavy enterprise positioning.
**Strengths.** NL→IR/DSL compiler (elite); RBAC enforced *at the approval gate*; live `ollama ps` proof.
**Gaps.** Zero formatted file deliverables (JSON state only); no code sandbox; compiles a **one-off DAG**, not a reusable org-owned role.
**Worth learning.** (1) **Validate Graph + Simulate Pre-Run** pre-flight buttons; (2) **RBAC rejection on an approval gate**; (3) the **IR/JSON DSL drawer**.

---

## Cross-competitor synthesis (what "everything they offer" adds up to)

| Capability cluster | Who offers it | How well |
|---|---|---|
| Local multi-model serving (Qwen family) | 1,3,4,8,10,11 | table stakes; Ollama dominates |
| Document/file deliverables | 4,8 (.docx/.xlsx); 10 (.docx) | only 3 of 11; none export `.pptx` |
| Sandboxed code execution | 4 (live Python REPL) | once, live |
| Multimodal OCR/vision | 3,8 (live); 7,11 (VL on scans) | 8's dual-agreement is best-in-class |
| Real router (explainable) | 4,8,11 | 8's rationale card is best |
| Human approval gate | 3,4,8,11 | 11's RBAC gate is best |
| Egress proof | 3 (proven); 4 (UI monitor) | only 3 proves it live |
| Tamper-evident audit | 7 (live tamper-sim), 8 (chain log), 11 (immutable ledger) | 7's demo beat is best |
| Role/agent compilation | 11 (one-off DAG) | nobody compiles an org-owned role |
| Honesty engineering | 1,3,7 (refusal); 8 (grounded) | none do `ILLEGIBLE` on damaged input |

**Bottom line for us:** match the table stakes (local Qwen + Ollama + files + router + approval gate), then win on the three white-space items: **Role Foundry**, **`ILLEGIBLE` honesty**, **real files + hash-chained audit in one system** — and on the one demo beat that beats them all: **physical cable-pull + kernel witness while the agent keeps producing files**.
