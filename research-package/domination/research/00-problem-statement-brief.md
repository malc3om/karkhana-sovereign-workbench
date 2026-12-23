# 00 — Problem Statement Brief (Decoded)

**Problem statement:** SIH 26117 — *Sovereign On-Premise Agentic AI Workbench using Open-Weight Multimodal LLMs for Confidential Industrial Work*
**Organisation:** Mangalore Refinery and Petrochemicals Limited (MRPL)
**Category / Theme:** Software / Smart Automation
**Source (official page):** <https://sihone.pages.dev/ps/26117> — accessed 2026-09-21
**Source status:** SIH ONE is a **third-party aggregator** that states it is not officially affiliated with MoE/AICTE. The wording below is therefore **verbatim from the aggregator** and must be re-verified against `sih.gov.in` or the original PS PDF before it is relied on for a submission. This caveat is carried from the project's own `IMPLEMENTATION_PLAN.md`.

> Confirmed reachable: the page returned HTTP 200 and 196,012 bytes on 2026-09-21; the PS title, org and "Expected Solution" text were extracted and are reproduced below.

---

## 1. One-paragraph plain-language restatement

MRPL (an ONGC-group refinery PSU) and similar Indian PSUs/defence and government offices produce large volumes of **routine but sensitive knowledge work** — approval notes, board presentations, engineering calculations, internal tooling code, and the review of scanned drawings and inspection reports. None of it may be sent to foreign commercial cloud assistants (OpenAI/Claude/Codex) because it contains confidential material: Piping & Instrument Diagrams (P&IDs), financials, vendor negotiations, unreleased designs, internal correspondence and strategic documents. Today that work is either done **manually and slowly**, or — as the PS states outright — engineers **paste it into public tools anyway**, because the manual route is too slow. The statement asks for a **self-hosted, air-gapped agentic AI workbench** that runs entirely on the organisation's own GPU server, is **not locked to one model** (it must support multiple open-weight models and automatically pick the right one per task), **acts like an agent** (plans multi-step work, calls local tools, iterates), handles **multimodal** input (scanned PDFs, handwriting, drawings, photos), outputs **real deliverables** (Word/PPT/Excel files, working code, step-shown calculations — not chat), grounds itself in the organisation's **own manuals and SOPs** through a local knowledge-base connector, and can **prove** that nothing left the premises.

---

## 2. Verbatim PS text (as published by the aggregator)

### 2.1 Background
> "Refineries, PSUs, defence-linked manufacturing units and government offices generate a lot of routine but sensitive knowledge work. Approval notes, board presentations, engineering calculations, code for internal tools, review of scanned drawings and inspection reports. None of this can go through cloud AI assistants like Claude or Codex because the underlying data is confidential: Piping & Instrument Diagrams, financials, vendor negotiations, unreleased designs, internal correspondence, confidential business strategies etc. Company policy keeps this data on premises, so people either do the work manually resulting in productivity gain, or they quietly paste confidential material into public tools anyway. Open weight large reasoning models have reached a point where a genuinely useful assistant built on them is realistic. But nothing deployable exists today that industrial users can actually work with the way they use Claude or Codex."

### 2.2 Description
> "The idea is a self-hosted, air gapped AI workbench running entirely on the organization's own GPU server. Nothing leaves the premises. The backend should not be locked to one model. It needs to support multiple open weight models at once and automatically pick the right one for a given task based on what that task needs, a coding request handled differently from a document summary request. New open weight models should be addable later without redesigning the system, since this space is moving fast. The assistant also needs to actually act like an agent. Plan out multi step work, call local tools such as file read and write, code execution in a sandbox, spreadsheet work, internal document search, and iterate on a task instead of answering once and stopping. It needs to handle more than text too: scanned PDFs, handwritten notes, engineering drawings, photographs, read through on device OCR and vision models. Output should be real deliverables, approval notes, PPT/Word/Excel files, working code, calculations with steps shown, not just chat replies. And it needs to ground itself in the organization's own manuals, SOPs and past correspondence through a local knowledge base connector, again with nothing going external."

### 2.3 Expected Solution (the acceptance surface)
> "A working local deployment, demonstrable on a single workstation or server with a mid range GPU (use a smaller open weight model if 120B class hardware isn't available at the venue), that shows model auto selection across at least two different task types. An agentic task carried through end to end, for example reading a scanned inspection report, pulling out key findings and drafting an approval note as a Word file. A coding task run and verified in a sandbox. A multimodal task involving image or scanned document understanding. The system should also show, through logs or a visible network monitor, that no external calls are made at any point. That's the actual proof of the sovereign claim, not just a statement of it."

---

## 3. The six Expected-Solution criteria (E1–E6)

The official "Expected Solution" is written as **five sentences**; the project tracks **six** criteria by splitting the first sentence into two (deployment + auto-selection). Every deliverable in this package maps back to these IDs.

| ID | Criterion (verbatim-derived) | Evidence a judge will look for |
|---|---|---|
| **E1** | Working local deployment on **a single workstation or server** with a mid-range GPU; smaller open-weight model allowed if 120B-class hardware is unavailable at the venue. | A running app on one machine, local inference, no cloud dependency. |
| **E2** | **Model auto-selection across at least two different task types** (e.g. a coding request handled differently from a document-summary request). | A visible router decision with a reason per task class. |
| **E3** | An **agentic task carried through end to end** — e.g. read a scanned inspection report → key findings → draft an **approval note as a Word file**. | A multi-step plan→act→deliver trace ending in a real `.docx`. |
| **E4** | A **coding task run and verified in a sandbox**. | Sandboxed execution with a visible pass/fail (tests). |
| **E5** | A **multimodal task** involving image or scanned-document understanding. | OCR/VLM reading of a scan/handwriting/drawing. |
| **E6** | **Proof, through logs or a visible network monitor, that no external calls are made at any point.** | Live egress witness / firewall log / audit chain — proof, not a badge. |

Supplementary design requirements stated in the PS (not numbered, but load-bearing):
- **D1** Backend **not locked to one model**; multiple open-weight models supported at once; **new models addable later without redesign**.
- **D2** Agentic behaviour: plan multi-step work, call **local tools** (file read/write, **code execution in a sandbox**, spreadsheet work, internal document search), and **iterate** instead of answering once.
- **D3** Multimodal input: scanned PDFs, handwritten notes, engineering drawings, photographs, via **on-device OCR and vision models**.
- **D4** **Real deliverables**: approval notes, PPT/Word/Excel files, working code, calculations **with steps shown** — not chat.
- **D5** **Grounding** in the organisation's own manuals/SOPs/past correspondence via a **local knowledge-base connector**, with nothing external.
- **D6** **Self-hosted, air-gapped**, running on the organisation's **own GPU server**; nothing leaves the premises.

---

## 4. Hard constraints (red lines)

1. **No external calls at any point** (E6) — absolute. This disqualifies cloud LLM APIs, hosted vector DBs, browser/web-search tools, telemetry, licence phone-home, and network-dependent critical paths.
2. **Single-workstation demo** (E1) — pooling/multi-node is a *deployment* claim; the *demo* claim is one machine.
3. **Open-weight models only**, licence-clean for a PSU (prefer Apache-2.0/MIT; avoid AGPL/viral and restricted-weight licences).
4. **Demo data must be public** — the PS's dataset note says "no proprietary data required"; real MRPL manuals are not permitted for the demo, so the pipeline is shown on public proxy documents (e.g. CSB/NRC scanned reports, open P&IDs, synthetic logs).

---

## 5. Mandate and what the organisers will judge

The PS's cost statement is explicit: the **"actual proof of the sovereign claim, not just a statement of it."** The organisers will therefore weigh:
- **Does it run?** A live single-machine deployment (E1) beats slides.
- **Is the auto-selection real and explainable?** (E2)
- **Does it finish the job?** A real `.docx` approval note from a scan (E3, D4).
- **Is the sandbox real?** Verified code execution (E4).
- **Is the multimodal path real?** (E5)
- **Is the sovereignty evidence real?** Logs/monitor, not a green badge (E6).

The aggregator's own 5-dimension scorecard for PS 26117 (a third-party editorial rating, **not official judging weights**) reads: Overall **4.2/5.0** — Innovation 4.6, 36h Feasibility 4.3, Uniqueness 4.1, Jury Appeal 3.7, Tech Depth 4.2. Use only as a sanity signal, not as the official rubric.

---

## 6. Recommended architecture named by the aggregator (context, not mandate)

> "Air-Gapped Enterprise Network -> vLLM Local Open-Weight Inference (Llama-3/Qwen) -> Multi-Agent Orchestrator (LangGraph) -> Sandboxed Python Interpreter -> Sovereign Engineering Workbench"
> Recommended stack chips: **Python · PyTorch/HuggingFace · FastAPI · C++/Embedded C**.

Our project deliberately deviates: **Ollama + a hand-rolled governed ReAct loop** rather than vLLM/LangGraph, because the venue is a single laptop with a 6–8 GB GPU and the freeze prioritises provable behaviour over framework adoption. This deviation is a **CONFLICT-level decision** and is recorded in the CONFLICTS section of `04-gap-to-task-map.md` / the validation ledger.

---

## 7. Source ledger

| Claim | Source | Type | Accessed |
|---|---|---|---|
| PS 26117 title, org (MRPL), theme | <https://sihone.pages.dev/ps/26117> | Third-party aggregator (self-declared unaffiliated) | 2026-09-21 |
| Background / Description / Expected Solution text | same | same | 2026-09-21 |
| "no proprietary data required" (dataset clause) | same (Datasets section) | same | 2026-09-21 |
| 4.2/5.0 editorial scorecard | same | same | 2026-09-21 |
| Official MoE/AICTE source | `sih.gov.in` | Official | **[UNVERIFIED — not yet retrieved in this run]** |

**Gap:** the official `sih.gov.in` listing for PS 26117 was **not** retrieved in this run; every PS quotation here rests on the aggregator. This is flagged as an open blocker for the submission deck (see `../validation/` and the scorecard).
