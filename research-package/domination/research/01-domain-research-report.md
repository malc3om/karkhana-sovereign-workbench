# 01 — Domain Research Report (six dimensions)

**Subject:** SIH 2026 PS 26117 — *Sovereign On-Premise Agentic AI Workbench using Open-Weight Multimodal LLMs for Confidential Industrial Work* (MRPL). **Sources:** the official PS text (`00-problem-statement-brief.md`), the 11-competitor teardown (`../competitors/`), the project docs, and the sourced market data (`03-market-and-landscape-data.md`). Where a claim lacks a source it is marked `[UNVERIFIED]`.

---

## Dimension 1 — Definition, background, current development

**Definition.** A *sovereign on-premise agentic AI workbench* is a self-hosted software system that (a) runs open-weight multimodal models entirely on the organisation's own hardware with **no external network calls**, (b) **auto-selects the right model per task**, (c) behaves as an **agent** (plans multi-step work, calls local tools, iterates), (d) produces **real deliverables** (Word/Excel/PPT, code, step-shown calculations), and (e) **proves** its sovereignty through logs/monitoring rather than asserting it. "Sovereign" here means the *data* never leaves; "agentic" means it completes a job rather than answering a prompt.

**Background.** The PS states the trigger plainly: refineries, PSUs, defence-linked manufacturing and government offices produce routine but sensitive knowledge work (approval notes, board decks, engineering calculations, internal-tool code, drawing/report review). It cannot go to foreign cloud assistants because the inputs — P&IDs, financials, vendor negotiations, unreleased designs, correspondence — are confidential. The observed failure mode is blunt: staff either do it **manually and slowly**, or **quietly paste it into public tools anyway**. The PS also notes that open-weight reasoning models have recently become good enough to build a genuinely useful assistant — *"But nothing deployable exists today that industrial users can actually work with the way they use Claude or Codex."*

**Current development (as of 2026-09).** Two forces are converging:
- **Capability:** open-weight model families (Qwen3/Qwen2.5, Gemma, Llama, DeepSeek, Sarvam) now offer strong sub-10B multimodal and coder models, and single vision-language OCR models (e.g. PaddleOCR-VL-1.6, 0.9B) replaced multi-engine OCR pipelines.
- **Demand:** sovereign/on-prem AI is a fast-growing market segment (see Dimension 4), pushed by data-residency rules (India's DPDP Act) and procurement caution.
In the SIH field itself, **the basics are already commodity**: 7 of 11 competitor teams run local Qwen-family models via Ollama with RAG and "air-gapped" branding; the leaders add real routers, sandboxes, files and audit panels. The frontier of the field is no longer "can you run a local model" but "can you *finish a job*, *prove* nothing leaked, and *adapt* to the org's own procedures."

---

## Dimension 2 — Core issues, key components, major stakeholders

**Core issues.**
1. **Confidentiality vs productivity** — the central tension; a sovereign tool that is slow just pushes users back to the cloud.
2. **Provable zero egress** — the PS insists the *proof* is the claim, not a statement.
3. **Model lock-in / velocity** — models change fast; the backend must not be locked to one model and new models must be addable without redesign.
4. **Agentic depth** — multi-step planning, tool use, sandboxed code, iteration (not one-shot chat).
5. **Multimodality** — scanned PDFs, handwriting, drawings, photos via on-device OCR/vision.
6. **Real deliverables** — signable files and step-shown calculations, not chat.
7. **Grounding in the org's own knowledge** — local KB connector with citations.
8. **Hallucination safety** — wrong numbers in a refinery are dangerous; honesty (refusal, illegibility) must be engineered.
9. **Governance** — who may read/write what, who signs off, and an audit trail fit for a PSU.

**Key components (a reference architecture).** Multi-model registry + capacity-aware router · governed agent loop (plan→act→verify with budgets and a guard-before-tool gate) · tool layer (file IO, sandboxed code, KB search, OCR/vision, document generation) · multimodal pipeline (PDF→page raster→OCR/VLM) · local knowledge base (vector store + hybrid retrieval + citations) · document generators (docx/xlsx/pptx + provenance) · sovereignty apparatus (egress default-deny, firewall logging, per-process witness, hash-chained audit) · role/skill compiler (onboarding→versioned roles) · task board + admin/back-office · tiered deployment (4 GB→24 GB→pooled + CPU-only).

**Major stakeholders.**
| Stakeholder | Interest |
|---|---|
| MRPL / PSU engineers & section officers | get the work done faster; keep data local |
| MRPL IT / cybersecurity | provable isolation, licence hygiene, audit, DPDP compliance |
| PSU leadership / procurement | deployability, cost, vendor-neutrality, approvals |
| Statutory safety/inspection function | accurate, cited, tamper-evident records |
| SIH jury (ministry officer + industry evaluator) | a running demo that clears the 6 criteria |
| The team / vendor | a defensible, extensible product |
| Policy bodies (MeitY/IndiaAI) | sovereign AI adoption, on-prem capacity |

---

## Dimension 3 — Main use cases and target users

**Primary use cases** (PS-named + derived):
1. **Scanned inspection report → findings → Word approval note** (the PS's headline example).
2. **Coding task** for internal tools, run and verified in a sandbox.
3. **Multimodal understanding** of P&IDs, handwriting, drawings, photos.
4. **Board/executive deliverables** (PPT/Word/Excel) and **engineering calculations with steps shown**.
5. **Grounded Q&A / drafting** over the org's SOPs, manuals, and past correspondence.
6. **Precursor/incident triage** and compliance checks against standards (e.g. OISD) — from the competitor field.

**Target users.**
| User | Need | What they get |
|---|---|---|
| Inspection/maintenance engineer (R1/R2) | findings + a signable note | scan→findings→`.docx`, cited, `ILLEGIBLE`-honest |
| IT/automation engineer (R3) | verified internal-tool code | code + tests PASS in a sandbox; calc with steps |
| Section officer / unit head | review, approve, assign | task board, plan gate, approval + audit |
| Admin / plant IT | deploy, govern, approve models/roles | wizard, MODELS/GOVERN/AUDIT tabs, sealed config |
| Auditor / CISO | evidence | hash-chained audit, egress witness, integrity certificate |
| Plant manager (vendor correspondence, summaries) | quick drafts | clone-and-edit role |

**Non-users (by design):** anyone expecting a cloud-chat experience; anyone needing pooled-cluster scale at the demo tier (roadmap).

---

## Dimension 4 — Current market, industry, technology & competitive landscape

**Market (quantified, dated — full detail in `03-market-and-landscape-data.md`).** Sovereign-AI infrastructure ≈ **USD 19–25B in 2026, ~20% CAGR** (rootsanalysis 24.8B; precedenceresearch 19.2B); sovereign **cloud** ≈ **USD 143B in 2026** (grandviewresearch). The deliverable-adjacent **IDP/Document AI** market ≈ **USD 3.9–13.3B in 2026, ~27–34% CAGR** (grandview/persistence/fortunebusinessinsights). All analyst figures are projections and definition-sensitive.

**Industry.** The buyer profile is regulated/industrial: refineries, PSUs, defence-linked manufacturing, government. Their procurement is dominated by **approvals, audit and data residency**, not feature checklists — which is why "evidentiary sovereignty" and "audit-fit-for-a-PSU" are positioning advantages, not extras.

**Technology.** Local inference via **Ollama/llama.cpp** (demo tier) and vLLM/SGLang (server); **open-weight multimodal** models (Qwen3-VL, PaddleOCR-VL); **agent loops** (hand-rolled ReAct vs LangGraph/CrewAI); **sandboxes** (Docker → OpenSandbox → CubeSandbox microVM); **sovereignty stacks** (network namespaces, eBPF/ Falco, firewall LOG, hash-chained audit, eventually hardware attestation); **document generation** (python-docx/openpyxl/python-pptx). Emerging: streaming MoE on consumer hardware (colibri/Edge0), single-VLM OCR, edge/NPU inference.

**Competitive landscape (the 11 SIH videos).** Tiering: **CRITICAL** — Dravix.AI (9.8 UI, LangGraph, sandbox, `.docx`/`.xlsx`, socket monitor), KRYPTO (9.6 UI, explainable router, dual OCR+VLM agreement 96.8%, files), INFINOVA (NL→DAG compiler, RBAC gate). **HIGH** — AIRGAP (live SHA-256 tamper demo), REFINE (proven air-gap CLI). **MEDIUM** — Tech Byte (polished RAG chatbot, unproven egress). **LOW** — CoreOne, Raptor. **NEGLIGIBLE** — SAGE (mockup), AIDUO & Sovara (slides). **Meta-pattern:** everyone runs local Qwen+Ollama+RAG; **nobody** ships a no-code org-owned role compiler, `ILLEGIBLE` honesty, or files+hash-chain+sandbox in one system. Wider landscape: Open WebUI/Dify/odysseus (chat/RAG consoles), India sovereign-AI vendors (Sarvam, BharatGen, Krutrim), global sovereign platforms (HPE, IBM, Red Hat, NVIDIA). See `../competitors/02-landscape.md`.

---

## Dimension 5 — Key opportunities, challenges, risks & limitations

*(Full register with likelihood/impact/mitigation: `04-opportunities-risks-register.md`.)*

**Opportunities.** (1) Role Foundry is unclaimed across all 11 competitors. (2) Evidentiary sovereignty beats asserted badges. (3) Files + hash-chained audit + sandbox in one box is unique. (4) `ILLEGIBLE` honesty beats agreement-scoring on safety. (5) IndiaAI/DPDP tailwind. (6) One codebase, tiered by config, answers the "120B won't be at the venue" clause.

**Challenges.** Cold model-swap latency on 6 GB; PaddleOCR CPU path unvalidated; egress proof is a single point of failure (Falco needs Linux); disk/SSD; PS wording rests on a third-party aggregator; the registry source-of-truth file is absent; small models cannot plan; evals not yet built.

**Risks (top).** Demoing nothing that runs (criterion #1); streaming engines in an interactive path; role compiler producing wrong roles; licence contamination; scope explosion; the CDN defect on the landing page; venue Wi-Fi/GPU reality.

**Limitations.** No model training (workbench, not weights); demo data must be public; single-workstation demo (pooling is roadmap); evals/tiling/double-read not built; competitor internals are inference where not on screen.

---

## Dimension 6 — Future direction & trends to watch

*(Full watchlist with horizons, indicators, implications: `05-future-trends-watchlist.md`.)*

The three trends to bet on: **(T3+T12) sovereignty + prove-it procurement** (regulatory and procurement wind behind the thesis); **(T1+T2) small frontier + single-VLM OCR** (the demo tier keeps getting more capable and cheaper); **(T4+T10) governed agents** (the market is converging on the discipline our design already encodes). Near-term (now→2 y): open-weight capability at small sizes, sovereign mandates, agentic reliability engineering, skills/MCP standardisation, markdown-native auditable memory. Mid-term (1–3 y): streaming MoE on consumer hardware, edge/NPU inference, egress attestation / confidential computing, per-weight licence tightening.

**So what (for this PS):** the winning move is not more capability — it is **governance, evidence and adaptability**: an org that can *own*, *govern* and *prove* its own AI workforce. That is where PS 26117's hidden evaluation signal points, and where the field is still open.
