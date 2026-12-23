# Tech Stack — KARKHANA (PS 26117)

**Purpose:** the justified technology stack for an air-gapped, single-workstation-first, multi-model agentic workbench, with the licence and fit reasoning that a PSU reviewer will ask for. Sourced from `ARCHITECTURE.md §4.3/§7` and `IMPLEMENTATION_PLAN.md`, cross-checked against the competitor teardown (the field converges on Qwen + Ollama + FastAPI + python-docx/OpenPyXL + Tesseract).

> **Caveat:** `sovereign-workbench/models/registry.yaml` (the stated non-overridable source of truth) is **absent from the delivered workspace**; the model rows below mirror `ARCHITECTURE.md §4.3`. Verify against the real registry before build.
> **Freeze:** Ollama + hand-rolled loop. **No vLLM / LangGraph / Firecracker** on the demo tier. Registry/config switches define tiers — never code forks. **6 GB profile is the release gate.**

---

## 1. Model registry (per tier)

| Slot | T1 demo (6–8 GB) | T2 (24 GB) | T3 (pool) | Licence | Why / note |
|---|---|---|---|---|---|
| **Fast lane / router judge** | **`Qwen3-4B-Instruct-2507`** (`qwen3:4b-instruct`, ~3 GB Q4) | Qwen3.8-27B (native VLM) | same | Apache-2.0 | DECISION 2026-09-21: natively non-thinking → reliable strict-JSON/tool calls. **Qwen3.5-4B rejected** (hybrid thinking = JSON reliability risk on judge day). |
| **Mid reasoner / planner** | Qwen3-30B-A3B or R1-Distill-14B (swapped) | **Gemma-4-26B-A4B** (~15 GB Q4, MoE) or Qwen3.8-27B resident | pooled 32B | MIT (R1-Distill) / Apache-2.0 (Gemma, non-OSI — legal check) | Planning needs real reasoning; <14B planner fails per agenticSeek's own table. |
| **Code** | `qwen2.5-coder:7b` (ctx ≤8K) | Coder 14–32B | pooled | Apache-2.0 | HumanEval 88.4% pass@1; verify in sandbox. |
| **Vision / OCR-doc** | **`Qwen3-VL-4B-Instruct`** (~3.3 GB Q4; 2B = 4 GB fallback) | `qwen3-vl:8b`+ | `qwen3-vl:32b` | Apache-2.0 | 256K ctx; supersedes 2.5-VL. |
| **OCR specialist** | **`PaddleOCR-VL-1.6`** (0.9B, ~0.94 GB GGUF) | same | same | Apache-2.0 | Single model for OCR+layout+tables+formulas+handwriting. **CPU/llama.cpp speed UNVALIDATED** — validate before T0 depends on it; fallback = Qwen3-VL-4B as sole OCR. |
| **Heavy async (roadmap)** | — | Sarvam-30B (Apache-2.0, ~19.6 GB Q4, needs 24 GB + short ctx) via llama.cpp sidecar | **DeepSeek-V4.1-Flash** (MIT, 552B, vision + tool calling, 510 GB fp16) or V4-Flash (159.6 GB) / Sarvam-105B streamed | MIT / Apache-2.0 | Board decks, bulk scans — **async lane only**. |
| **Tiny router (optional)** | Gemma-4-E2B (2.3B eff., ~2.6 GB Q4) | — | — | Apache-2.0 | Native function calling; candidate only. |
| **Embeddings** | **`Qwen3-Embedding-0.6B`** (CPU) | same (GPU) | GPU | Apache-2.0 | Multilingual incl. Indic; 32K ctx; replaces bge-m3. |
| **T0 CPU fast lane (optional)** | `microsoft/Phi-4-mini-instruct` (3.8B, ~2.2 GB Q4) | — | — | **MIT** | Cleanest PSU licence for degraded mode. |
| **Indic ASR/TTS (optional, on-prem only)** | AI4Bharat IndicConformer / IndicF5 | medium | larger | MIT | Only if an Indic lane is claimed. |

**Avoid:** `Qwen2.5-VL-3B` (no licence tag), `Qwen3.8-Flash-Next` ("other"), `ai4bharat/Airavata` (llama2 restricted), `sarvam-translate` (GPL-3.0). **Any AGPL code = disqualified for a PSU product.**

## 2. Inference engine

| Tier | Engine | Why |
|---|---|---|
| T0/T1 (demo) | **llama.cpp / Ollama** | one workstation, automatic CPU fallback, model swap handled, zero config at a no-internet venue |
| T2/T3 | vLLM or SGLang | throughput on a real server |
| Async capacity | colibri or Edge0 streaming | only credible way to touch 744B–2.8T on-prem (batch only) |
| **Rejected** | TGI, Triton, TensorRT-LLM (no PS-criterion gain); any hosted endpoint (disqualifying) | — |

## 3. Agentic orchestration

- **Own governed ReAct loop** (kept), governed by loop-engineering concepts: `STATE.md`, L1→L2→L3 autonomy, loop budgets, verifier-before-autonomy, failure taxonomy.
- **Guard-before-tool gate** = deterministic `policy_check(role, tool, args)` (deny + write-root confinement + L1 sign-off flag). Enforcement in code, not prompt.
- **Tool registry fixed at 5 families:** fs_read/fs_write, exec_sandbox/run_tests, kb_search, ocr_vision/extract_findings/pdf_ingest, gen_docs/calc. Fewer tools → better small-model selection.
- **Skills/Roles** = Anthropic `SKILL.md` format extended with governance fields; the **Role Foundry** compiles org SOPs into versioned role bundles (data, not code).
- **Reference-only:** OpenHarness (patterns), LangGraph/CrewAI (education). **Rejected:** any runtime needing a cloud subscription (OpenHarness ohmo).

## 4. Knowledge base & memory

- **Curated-knowledge layer (added 2026-09-22): Google Open Knowledge Format (OKF, v0.1, June 2026)** — one concept per markdown file with YAML frontmatter (`type` required; `title`/`timestamp`/`tags`/`status` recommended), files linked into a traversable graph with an `index.md` for **progressive disclosure** (keeps agent reads inside loop budgets). Holds curated org knowledge: metric/definition rules, approval-note templates, runbooks, table schemas, role-bundle knowledge. Git-versioned, human-readable, consumed by **deterministic file reads** (no vector DB in this lane) and included in the hash-chained audit via provenance sidecars. ⚠️ Spec is v0.1 (~3 months old): adopted as a *format convention*, not a hard runtime dependency — no code fork, no new runtime (freeze respected).
- **Raw-corpus layer:** Vector DB: Qdrant (default) | LanceDB/SQLite (laptop tier). Local only.
- **Retrieval routing (two-lane, paired — never replace):** curated questions ("what is X / how is X calculated / which version is current") → OKF index first (deterministic, always-current, whole concepts); evidence questions ("find any mention in raw documents") → hybrid BM25 + dense + reranker; **citations mandatory** `[source, page]` in both lanes. `kb_search` stays the fallback/evidence lane.
- **Why (first principles):** chunking destroys currency and structure metadata (dates, deprecated-vs-current, whole tables, multi-file rule sets) that no reranker can recover — the information is lost at ingest; OKF never destroys it. Similarity search scales to the uncuratable long tail; curation does not — hence the two layers cover disjoint failure modes. Measured locally (Ollama + ChromaDB benchmark, n=7, directional only): vector RAG 2/7 correct, OKF alone 3/7, OKF+RAG hybrid 4/7 at ~+33% tokens. OKF alone loses long-tail questions over messy unreviewed corpora — **pair, do not replace**.
- **Chunking:** structure-aware (clause + heading path) for SOPs; table-aware for inspection sheets; **page-aware for scans** (so page numbers survive).
- **Memory layer:** PRIMARY EverOS (Apache-2.0, Markdown source-of-truth, auditable) | ALT ai-memory (MIT, airgapped-install + local embeddings + SSO) | ALT Supermemory (MIT, local Ollama).

## 5. Multimodal pipeline

PDF → per-page raster (PyMuPDF) → deskew/enhance → **PaddleOCR-VL-1.6** → structured findings with page citations; Qwen3-VL-4B fallback for stubborn scans; **low confidence → `ILLEGIBLE`**, never guessed. (Tesseract/Surya/multi-engine removed — the VLM *is* the OCR now.)

## 6. Sandbox

- **Demo tier:** OpenSandbox on Docker — Apache-2.0, laptop-friendly, MCP + SDKs. Fresh container per call, `--network none`, mem/CPU/PID caps, only `workspace/` mounted, disposed after run.
- **Production tier:** CubeSandbox — KVM microVM + eBPF CubeVS + CubeEgress L7 audited egress gateway (E2B-compatible). Roadmap at SIH.
- **Verification:** generated code ships its own tests; `run_tests` must PASS before the loop may return "final"; failure → one repair iteration.

## 7. Document generation

`python-docx` + `openpyxl` (live formulas) + `python-pptx` (org-template driven); LibreOffice headless for PDF export (offline); `sympy` for step-shown math. **Verification:** schema check on the data model + reopen-and-diff the artefact before handover; provenance sidecar `<name>.provenance.json` (sha256 + model/quant/registry_version + role id/version + sources + created_utc).

## 8. Network-isolation proof

Falco (eBPF per-process `connect()` alerts) preferred; Zeek `conn.log` as flow-witness alt; CubeEgress L7 audit at T2/T3. Topology: Docker `internal:true`; only a loopback-bound edge proxy published. Firewall: default-deny + LOG with a greppable marker; `dmesg` witness on stage. Logging: SHA-256 hash-chained append-only audit + a UI "Verify chain" button that turns RED on tampering.

## 9. Deployment

Docker Compose (T1 demo) → Kubernetes (T3 pool). Hardware ≈ 4 tier profiles selected by config/registry, not code; CPU-only degraded mode always available. Storage: NAS mount for model/artifact/audit/KB stores (streaming engines read weights from NAS with a local hot cache). Offline bundle: `docker save` images + model tarballs + vendored wheels + pre-seeded KB + sample docs on one SSD; install with **zero internet**.

## 10. Language / runtime split

Host orchestration = **Python + FastAPI**; UI = single-file HTML/JS (no build step); the PS's "C++/Embedded C" chip is not required for this workbench's demo (native inference is handled by Ollama/llama.cpp, which is C/C++). This is a deliberate, justified departure from the aggregator's generic stack chip.

## 11. Rejected-by-design

| Rejected | Reason |
|---|---|
| Any cloud LLM / hosted memory | violates absolute zero-egress criterion |
| Browser/web automation | requires egress; irrelevant to refinery docs |
| odysseus / agenticSeek as components | AGPL-3.0 viral; using them = building nothing |
| OpenHarness runtime | needs a Claude/Codex cloud subscription |
| vLLM/SGLang on the demo tier | no PS-criterion gain; big setup cost on a laptop |
| Distributed inference as the *demo* | criterion #1 is a single-workstation demo |
| Qwen3.5-4B as fast lane | hybrid thinking → strict-JSON risk (decision 2026-09-21) |
