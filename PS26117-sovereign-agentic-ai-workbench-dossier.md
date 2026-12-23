# PS 26117 — Sovereign On-Premise Agentic AI Workbench
## Deep-Dive Dossier: First Principles, Requirements, Landscape (Top 30+), Research, Build Plan

**Organization:** Mangalore Refinery and Petrochemicals Limited (MRPL) — ONGC group PSU
**Category:** Software · **Theme:** Smart Automation
**Compiled:** 2026-09-17. Stars/licenses move fast in this space — re-verify before putting numbers in a PPT.

---

# Part 0 — TL;DR

MRPL is not asking for "a chatbot." They are asking for **a trust boundary with an agent inside it**: a Claude/Codex-class assistant experience that runs entirely on one of their GPU servers, picks the right open-weight model per task automatically, acts as an agent (plans, calls local tools, iterates), reads scanned/visual industrial documents, produces real files (docx/pptx/xlsx/code), grounds answers in their internal manuals — and **proves, live, that zero bytes leave the machine**.

The five things the judges were told to expect (verbatim from "Expected Solution") — these are your non-negotiable demo proofs:

1. **Working local deployment on one workstation with a mid-range GPU** (smaller open-weight models allowed since 120B hardware won't be at the venue).
2. **Model auto-selection across ≥2 task types** (e.g., coding request vs document summary routed differently).
3. **One agentic task end-to-end**: read a scanned inspection report → extract key findings → draft an approval note as a Word file.
4. **A coding task run and verified in a sandbox.**
5. **A multimodal task** (image / scanned document understanding).
6. **Proof of no external calls** — via logs or a visible network monitor. "That's the actual proof of the sovereign claim, not just a statement of it."

Plus one architectural requirement stated in the Description: **new open-weight models must be addable later without redesigning the system.**

Everything below derives from these.

---

# Part 1 — First-Principles Decomposition

Strip the jargon. Start from irreducible facts about the situation, and derive what must exist.

### The atomic facts

| # | Fact (cannot be negotiated away) | What it forces into existence |
|---|---|---|
| F1 | The data (P&IDs, financials, vendor negotiations, unreleased designs) legally/policy-wise **cannot leave the premises** | Every component — inference, embeddings, OCR, vector store, sandbox, UI — runs on-prem. No cloud APIs, no telemetry, no "phone-home" updates. Sovereignty is a **system property**, not a feature toggle. |
| F2 | Compute is **finite**: one server, mid-range GPU (assume 8–24 GB VRAM at the venue; 120B-class hardware absent) | Quantized models (4–8-bit). Not every model can be resident at once → **someone must choose which model handles which task** → the "auto model selection" requirement isn't a gimmick, it's the consequence of fitting capability into finite VRAM. |
| F3 | The open-weight space **moves fast** — today's best model is obsolete in months | Models must be behind an **abstraction layer** (OpenAI-compatible endpoint + a model registry with capability tags). Adding a model = registering weights, not rewriting code. |
| F4 | Industrial inputs are **paper-born**: scanned PDFs, handwritten notes, engineering drawings, photos | A document-ingestion pipeline is a first-class subsystem: OCR + vision-language models + layout-aware parsing. Text-only RAG is insufficient. |
| F5 | The users' actual outputs are **files**, not chat replies: approval notes, board decks, calculations with steps, working code | Deliverable generators (docx/pptx/xlsx/PDF/sympy) are first-class tools the agent can call — with organization-standard templates. |
| F6 | Trust must be **provable**, not asserted | A visible network monitor + immutable logs that show attempted-vs-completed external connections = zero. Build the proof into the demo, not the appendix. |
| F7 | Users are engineers/officers, not ML engineers | A chat-style UI (like Claude) + file drop + citations. Everything else hides behind it. |
| F8 | Agents fail, hallucinate, and can run amok | Sandboxed execution (no network, resource-limited, ephemeral), iteration limits, self-verification steps, full audit trail of every tool call. |

### Deriving the system from the facts

Ask: "what is the minimum set of subsystems such that F1–F8 are all satisfied?"

1. **Local inference layer** (F1, F2, F3) — Ollama/vLLM/llama.cpp serving N quantized open-weight models behind one OpenAI-compatible API + a **model registry** (YAML: name, weights path, capabilities, context length, cost/latency class).
2. **Task router** (F2, F3) — classifies each request (code / summarize / vision-doc / table / RAG-QA / calculation / draft-deliverable) → picks model + tool plan → emits a human-readable reason. *This is your headline differentiator — see Part 5.*
3. **Agent runtime** (F8, plus the "iterate instead of answering once" requirement) — a ReAct-style plan→act→observe→reflect loop with checkpointing and a tool set: file read/write, sandboxed code exec, spreadsheet ops, KB search, OCR, vision analysis, document generation, symbolic math.
4. **Document/multimodal pipeline** (F4) — Docling/OCR → text; VLM for drawings/handwriting; embeddings (bge-m3) → local vector DB (Qdrant/Chroma) with hybrid BM25+vector+rerank; optional ColPali-style late-interaction retrieval for P&ID **images**.
5. **Deliverable generators** (F5) — python-docx / python-pptx / openpyxl / matplotlib / sympy, driven by org templates.
6. **Sovereignty monitor** (F1, F6) — egress firewall + network-flow logger (Zeek/Falco/ntopng) → live "network radar" pane in the UI. External attempt = red line + blocked. This converts a policy claim into a visible fact.
7. **Workbench UI** (F7) — chat + artifacts panel + router-decision display + monitor pane.

### The one-sentence essence

> **Existing open-source tools each solve one layer (UI, inference, RAG, agents). Nobody ships the integrated, verifiable sovereign loop: task → auto-model-selection → agentic tool use on multimodal industrial inputs → file deliverables → provable zero-egress. Build that loop; assemble the layers, don't reinvent them.**

### Why "auto model selection" is genuinely load-bearing (say this to judges)

- Finite VRAM → resident-model budget → routing is capacity management.
- Task heterogeneity → a 32B reasoner wastes capacity on "summarize this memo"; a 4B fast model can't do multi-step code. Routing is quality-per-watt optimization.
- Model churn → the router insulates users from model swaps. Routing is future-proofing.
- It's also an **audit** story: every answer is stamped with "handled by model X because Y" — accountability a PSU needs.

---

# Part 2 — Translation of the Problem Statement (what MRPL is really saying)

| They wrote | They mean | Demo implication |
|---|---|---|
| "nothing leaves the premises" | Data residency is absolute; even embeddings/telemetry/logs must stay local | Show the network monitor as the *opening* shot of the demo |
| "not locked to one model… automatically pick the right one" | Multi-model runtime + router; no hard-coded `if code then model_A` visible to users | Show the router decision live, with a reason string |
| "new open weight models addable later without redesign" | Model registry / abstraction layer | Have a scripted "add a new model in 60 seconds" moment (drop GGUF + one YAML entry → appears in router pool) |
| "plan out multi step work… iterate instead of answering once" | Real agent loop with visible plan + tool calls + self-correction | Stream the agent's checklist/steps in the UI; let it recover from an injected error |
| "scanned PDFs, handwritten notes, engineering drawings… on-device OCR and vision" | Multimodal ingest pipeline, not just text upload | Feed an actual (public-domain) scanned inspection report and a sample P&ID |
| "real deliverables: approval notes, PPT/Word/Excel, working code, calculations with steps" | File outputs the org already uses, in org format | Hand the judge the generated .docx on a USB stick / show it opening in Word |
| "ground itself in the organization's manuals, SOPs, past correspondence" | Local RAG with citations | Show inline citations to ingested SOPs; watch-folder "KB connector" |
| "through logs or a visible network monitor… no external calls at any point" | The proof is the product | Attempt `curl https://api.openai.com` from the sandbox on stage → blocked + logged + red on the radar |
| "mid range GPU… smaller model if 120B hardware isn't available" | They expect graceful degradation | Ship 8 GB / 16 GB / 24 GB VRAM profiles; rehearse on the weakest one |
| "no proprietary data required" | Use public sample docs | CSB investigation reports, NRC ADAMS inspection PDFs, Roboflow P&ID datasets (links in Appendix) |

**Regulatory/context garnish for the presentation:** MRPL is an ONGC-group refinery; India's DPDP Act 2023, MeitY's AI advisories, and the IndiaAI Mission's sovereign-compute push all make "data sovereignty" a board-level theme in Indian PSUs right now. One slide tying your system to that narrative scores.

---

# Part 3 — Requirements

## 3.1 Functional requirements

**Inference & models**
- FR-1: Serve ≥3 open-weight models concurrently or with fast swap (text/code reasoner, fast general, vision).
- FR-2: OpenAI-compatible internal API; all providers pluggable.
- FR-3: Model registry (declarative): id, weights, quantization, capabilities, VRAM class, status. Add/remove without code changes.
- FR-4: Quantization support (GGUF Q4/Q5/Q6, AWQ/GPTQ) with automatic VRAM-aware loading/eviction.

**Routing**
- FR-5: Classify task into a taxonomy (≥6 classes) via deterministic rules + embedding classifier (+ optional small-LLM judge for ambiguity).
- FR-6: Emit routing decision with model, reason, tool plan, fallback chain — displayed in UI and written to logs.
- FR-7: Support manual override ("force model X") for transparency/trust.

**Agent & tools**
- FR-8: Plan→act→observe→reflect loop; max-iteration guard; checkpoint/resume.
- FR-9: Tool set: file read/write/list, KB search (with citations), sandboxed Python execution, spreadsheet read/write, OCR, VLM image analysis, document generation (docx/pptx/xlsx/pdf), symbolic math (sympy), plotting.
- FR-10: Sandbox: per-task ephemeral container, **no network**, CPU/RAM/time limits, read-only FS except workspace tmpfs.
- FR-11: Code verification: run generated code + tests inside sandbox; report pass/fail to user (the PS explicitly says "coding task run **and verified**").

**Multimodal & knowledge base**
- FR-12: Ingest PDF (incl. scanned), images, DOCX, XLSX, TXT, CSV; OCR pipeline (PaddleOCR/RapidOCR/Surya; Tesseract fallback).
- FR-13: VLM analysis of drawings/handwriting/photos.
- FR-14: Local vector DB, hybrid retrieval (BM25 + dense) + reranker; citations with source + page/snippet.
- FR-15: KB connector: watch-folder + scheduled re-index; nothing indexed externally.

**Deliverables**
- FR-16: Approval-note generator following a standard format (header/REF/findings table/recommendation/signature block) — template-driven.
- FR-17: PPT, Excel (with live formulas), PDF, code files; all saved to a workspace the user can download.

**Sovereignty & audit**
- FR-18: Default-deny egress at the infrastructure layer (Docker `internal` networks + host firewall).
- FR-19: Live network monitor UI (flows, blocked attempts in red) + append-only audit log of every prompt/tool call/file written.
- FR-20: Offline installer: docker image tarballs, pre-downloaded weights, vendored wheels — install on an air-gapped machine in ≤30 min.

## 3.2 Non-functional requirements

- NFR-1 Latency: first token < 5 s on 8B-class model; simple tasks complete < 60 s.
- NFR-2 Runs on one Linux box, single GPU 8–24 GB (graceful CPU-only degraded mode for the smallest profile).
- NFR-3 Licenses: only permissive/open licenses for code you build on (MIT/Apache); model licenses checked for internal-use compliance (Qwen, DeepSeek, gpt-oss = Apache-2.0; Gemma/Llama have custom-but-internal-use-OK terms).
- NFR-4 Observability: structured logs (OpenTelemetry-friendly) of router decisions, tool calls, model latencies.
- NFR-5 Security: sandbox isolation via container + seccomp + no-network; secrets (if any LDAP/SSO later) local-only.
- NFR-6 Recoverability: agent state checkpointed; crashed tasks resumable.

## 3.3 Non-negotiable vs nice-to-have

| Tier | Item |
|---|---|
| **Non-negotiable (demo fails without it)** | Offline install; ≥2 models + visible auto-routing with reasons; agent loop with ≥4 tool types incl. sandbox exec + file IO; scanned-PDF→OCR→findings→docx pipeline; sandboxed code task with verification; live zero-egress proof; model-add-in-60s |
| **Strongly wanted** | RAG with citations on an SOP corpus; P&ID/image understanding via VLM; pptx/xlsx generators; audit trail UI; router fallback chain; VRAM profiles |
| **Nice-to-have (only if time)** | Hindi/Kannada support (Kannada matters in Mangalore — Navarasa model exists), voice, ColPali P&ID retrieval, LDAP/SSO, eval harness with a small benchmark, multi-user, calendar/automation |

## 3.4 Hardware sizing (Q4 quantization, rough VRAM)

| Model | Params | ~VRAM (Q4) | Role |
|---|---|---|---|
| Qwen3-4B-Instruct | 4B | ~3 GB | Fast lane, router judge |
| Qwen3-8B / Gemma3-12B | 8–12B | ~5.5–9 GB | General workhorse |
| Qwen3-14B / Phi-4 | 14B | ~9–10 GB | Reasoning/drafting |
| Qwen3-32B / GLM-4-32B / Mistral-Small-3.x | 24–32B | ~18–20 GB | Heavy lane (24 GB card) |
| gpt-oss-20b (MoE, ~3.6B active, MXFP4) | 21B | ~13–16 GB | Strong reasoner that fits mid-GPU |
| Qwen3-30B-A3B (MoE) | 30B | ~18 GB | High capability, low active cost |
| Qwen2.5-VL-7B / Qwen3-VL / MiniCPM-V | 4–8B | ~6–8 GB | Vision lane (drawings, handwriting) |
| faster-whisper-medium | — | ~3 GB (or CPU) | ASR if voice |
| bge-m3 + bge-reranker-v2-m3 | — | ~2 GB | Retrieval |
| PaddleOCR / RapidOCR / Surya | — | ~1–2 GB or CPU | OCR |

**Profiles:** 8 GB → Qwen3-4B + Qwen2.5-VL-3B/7B swapped on demand; 16 GB → Qwen3-8B or gpt-oss-20b resident + VLM on demand; 24 GB → 14B/32B + VLM + embeddings co-resident. Ollama handles load/evict; vLLM if you want throughput on one big model.

---

# Part 4 — Reference Architecture

```
                         ┌────────────────────────────────────────────────┐
                         │                 WORKBENCH UI                    │
                         │  chat · artifacts · router-decision · monitor   │
                         │  (Next/React; talks only to orchestrator API)   │
                         └───────────────┬────────────────────────────────┘
                                         │ REST/SSE (localhost)
 ┌──────────────────────────────────────▼───────────────────────────────────────┐
 │                          ORCHESTRATOR (FastAPI)                               │
 │  ┌────────────┐ ┌───────────────┐ ┌────────────────────┐ ┌────────────────┐  │
 │  │   ROUTER    │ │  AGENT RUNTIME│ │  DELIVERABLE GEN   │ │ AUDIT + LOG    │  │
 │  │ rules→emb  │ │  ReAct loop    │ │  docx/pptx/xlsx/   │ │ (append-only)  │  │
 │  │ classifier │ │  plan/act/     │ │  pdf/sympy/matplot │ └────────────────┘  │
 │  │ → registry │ │  reflect/verify│ └────────────────────┘                     │
 │  └─────┬──────┘ └──────┬────────┘                                            │
 │        │               │ tool calls                                           │
 │  ┌─────▼───────────────▼──────────────────────────────────────────────┐      │
 │  │ TOOL LAYER: fs_ops · kb_search · exec_sandbox · xls_ops · ocr ·    │      │
 │  │ vision · gen_docs · calc(sympy) · web_offline(no-op/guarded)       │      │
 │  └─────┬───────────────┬───────────────────────────┬──────────────────┘      │
 │        │               │                           │                         │
 │  ┌─────▼─────┐  ┌──────▼───────┐          ┌────────▼─────────┐               │
 │  │ INFERENCE │  │ KB PIPELINE  │          │  CODE SANDBOX    │               │
 │  │ Ollama/   │  │ Docling+OCR  │          │  per-task docker │               │
 │  │ vLLM/     │  │ → chunk →    │          │  network=none,   │               │
 │  │ llama.cpp │  │ bge-m3 →     │          │  seccomp, limits │               │
 │  │ N models  │  │ Qdrant/Chroma│          └──────────────────┘               │
 │  │ + registry│  │ + rerank     │                                             │
 │  └───────────┘  └──────────────┘                                             │
 │                                                                               │
 │  EVERYTHING on Docker network(s) marked internal:true (no default route)     │
 └───────────────────────────────┬───────────────────────────────────────────────┘
                                 │ flow export (conn logs)
                    ┌────────────▼─────────────┐        ┌──────────────────────┐
                    │ SOVEREIGNTY MONITOR      │        │ EGRESS FIREWALL      │
                    │ Zeek / Falco / ntopng →  │        │ nftables default-    │
                    │ UI radar (green=internal,│◄───────│ deny + LOG; attempts │
                    │ red=blocked external)    │        │ logged in red        │
                    └──────────────────────────┘        └──────────────────────┘
```

**Sovereignty proof, three layers deep** (belt + suspenders + witness):

1. **Topology:** every container on `internal: true` Docker networks (no external routing possible). Only the UI is published, via a tiny proxy that has an interface on the internal net only.
2. **Firewall:** host-level nftables/iptables default-deny for the docker bridges, with `-j LOG` on denied packets → any egress attempt is recorded.
3. **Witness:** Zeek (or Falco/ntopng) exports connection logs → your UI shows a live traffic radar. On stage: run a deliberately malicious test — `curl https://api.openai.com` from inside the sandbox → it fails, and a red entry appears: "External attempt BLOCKED: api.openai.com:443". That single moment is the hackathon winner.
4. Extra hygiene: `HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`, `do-not-track` flags, block DNS except internal resolver, vendored wheels so even `pip` never needs the net.

**Suggested repo layout**

```
sovereign-workbench/
├─ docker/                 # compose, profiles (8g/16g/24g), offline bundles
├─ orchestrator/           # FastAPI app
│  ├─ router/              # rules.yaml, embed classifier, judge, registry
│  ├─ agent/               # graph/loop, tools/, prompts/, checkpoints/
│  ├─ deliverables/        # templates/ (approval_note.dotx style), generators
│  └─ audit/
├─ kb/                     # ingest, chunk, embed, hybrid search, citations
├─ sandbox/                # sandbox image, runner, policies
├─ monitor/                # zeek config, log shipper, radar widget
├─ ui/                     # Next.js app
├─ models/registry.yaml
└─ demo/                   # sample docs, scripts, seeds
```

---

# Part 5 — The Router (your differentiator) — design options

**Task taxonomy:** `code` · `doc_summary` · `rag_qa` · `vision_doc` · `data_analysis/spreadsheet` · `calculation` · `draft_deliverable` · `conversation`.

**Cascade design (recommended — simple, robust, explainable):**

- **L0 deterministic (ms):** input has image/PID → vision lane; audio → ASR; .xlsx/.csv attached → data lane; explicit user prefix ("#code") → code lane.
- **L1 embedding classifier (~10 ms):** bge-m3 embedding → small head (logistic / MiniLM-cosine against class prototypes) → class + confidence.
- **L2 LLM judge (only when ambiguous):** Qwen3-4B returns strict JSON {class, model, reason, tools, fallback}. 
- **Registry lookup:** class → ranked candidate models filtered by *currently loadable* (VRAM budget) → pick top; if load fails → fallback chain.
- **Output:** `{model, reason, plan, fallbacks}` shown in UI + logged. Explainability is itself a PS requirement in spirit ("handled differently" must be visible).

**Alternatives / upgrades:**
- RouteLLM-style trained router (strength vs cost tradeoff curves) — cite the paper, implement the simple version.
- Cascade execution (FrugalGPT): try small model, verify with a checker, escalate to big model only on failure — huge on 8 GB profiles; "verify" step doubles as the agent's self-check.
- GraphRouter (graph neural net over prompt-model graphs) — mention as future work.

**Why this satisfies "addable later without redesign":** the router never hardcodes models; it queries `registry.yaml` for capability-tagged candidates. New model = new YAML entry (+ weights on disk). Demo this live.

---

# Part 6 — Existing Solutions: Top 30 Survey

Reality check to state honestly (and it strengthens you): **no existing product combines task-routed multi-model selection + agentic multimodal document work + deliverable generation + provable air-gap.** You assemble layers from these and build the missing glue. Grouped by the layer they occupy in your architecture.

### A. Workbench UIs / chat platforms

1. **Open WebUI** — https://github.com/open-webui/open-webui
   The most complete self-hosted AI front-end: Ollama + OpenAI-compatible backends, RBAC/user groups, local RAG with 9 vector DB choices and hybrid search, tools/pipes/functions plugins, MCP tool servers, image generation via local ComfyUI/A1111, PWA, OpenTelemetry, LDAP/SSO/SCIM. Runs fully offline (`HF_HUB_OFFLINE=1`). Ecosystem adds terminals/sandboxes ("Open Terminal") and oikb (45+ KB source sync). **License caution:** now under a custom "Open WebUI License" requiring branding preservation — fine for internal use, check before commercial rebranding. *Steal: RAG plumbing, MCP integration, offline flags. Gap vs PS: no task-aware auto model routing, no egress proof, no deliverable generators.*

2. **LibreChat** — https://github.com/danny-avila/LibreChat
   MIT-licensed ChatGPT-clone supporting many endpoints (incl. local). Agents builder, RAG (Milvus/PGVector), artifacts, multi-user, auth (OAuth/LDAP). Cleanest license of the big three. *Steal: agents UI patterns, endpoint abstraction. Gap: routing is manual model-picker; no sovereignty monitor.*

3. **AnythingLLM** — https://github.com/Mintplex-Labs/anything-llm
   MIT. All-in-one desktop + docker app: workspaces-as-KB, multi-user, multiple local runners (Ollama/LM Studio/LocalAI), built-in vector store, agent skills (expandable JS tools), document watchers. Fastest "it works on my laptop in 10 minutes" story. *Steal: workspace/KB UX, watcher connector. Gap: shallow agent loop, single-model-per-chat, no egress proof.*

4. **LobeChat** — https://github.com/lobehub/lobe-chat
   Polished commercial-grade UI, plugin marketplace, vision/TTS, Ollama support, server-side DB. Great UX reference. License: open with some brand conditions — verify current file. *Steal: UX polish. Gap: consumer-shaped, no industrial deliverables.*

5. **big-AGI** — https://github.com/enricoros/big-AGI
   MIT-ish (verify). Notable for **multi-model fan-out in one thread** (run same prompt across models and compare) — the closest existing UX to "model selection," good inspiration for your router's comparison view. *Steal: side-by-side model runs. Gap: selection is user-driven, not automatic.*

6. **Jan** — https://github.com/janhq/jan
   AGPL-3.0. Fully offline desktop app (Chortex/llama.cpp engine), extensions, assistant personas, 100% local telemetry-free positioning — strong "sovereign" narrative reference. *Steal: offline-first install UX. Gap: desktop chat, not agentic.*

7. **LM Studio** — https://lmstudio.ai
   Proprietary freeware (free for work use). Best-in-class local model manager: discover/download GGUF, serve OpenAI-compatible localhost API. Invaluable dev tool; not open-source, so use only for development, not as your product. *Role: dev-time model workbench.*

### B. Agent orchestration / frameworks

8. **Dify** — https://github.com/langgenius/dify
   Apache-2.0 (with conditions: logo + multi-tenant limits). Visual workflow builder + RAG + agent tools + model management (100+ providers). Very strong for "LLM app without code"; on-prem docker deploy. *Steal: workflow canvas idea for showing agent plans. Gap: workflows are user-authored, not autonomous loops; router absent; air-gap not addressed.*

9. **Flowise** — https://github.com/FlowiseAI/Flowise
   Apache-2.0. Drag-drop LangChain flows, agents, chatbots, on-prem. Same story as Dify, lighter. *Gap: same.*

10. **n8n** — https://github.com/n8n-io/n8n
    Fair-code (Sustainable Use License — **not OSI open source**; fine internal use, cannot resell as SaaS). General automation with strong AI/LangChain nodes; great for scheduled back-office automations (e.g., nightly KB re-index). *Role: optional ops glue, mind the license.*

11. **LangGraph** — https://github.com/langchain-ai/langgraph
    MIT. Graph-based agent runtime: state machines with checkpoints, human-in-the-loop, streaming — the current default for *serious* agent loops. **Recommended spine for your agent runtime** (or hand-roll a simpler ReAct loop if the team doesn't know it).

12. **CrewAI** — https://github.com/crewAIInc/crewAI
    MIT. Role-based multi-agent crews ("inspector, analyst, drafter") — maps beautifully to your approval-note scenario (extractor → verifier → drafter). Easier demo-storytelling than raw graphs; less control.

13. **AG2 (AutoGen continuation)** — https://github.com/ag2ai/ag2
    Apache-2.0. Microsoft-origin multi-agent conversation framework; code-executing agents built in (docker exec). Strong research pedigree.

14. **OpenHands (ex-OpenDevin)** — https://github.com/All-Hands-AI/OpenHands
    MIT. The leading open **autonomous software-agent** platform: sandboxed runtime, browser + terminal + file tools, event-stream architecture. Even if you don't use it, study its sandbox design and action architecture — it's the open analog of "Codex."
    *Gap vs PS: software-only scope; no doc/deliverable lanes; but its sandbox pattern is directly reusable.*

15. **smolagents (HuggingFace)** — https://github.com/huggingface/smolagents
    Apache-2.0. Minimalist CodeAct-style agents (agent writes Python as actions). Tiny codebase — excellent if you want a **custom loop you fully control** rather than a framework. **Strong candidate for your runtime given the custom-tool requirement.**

16. **Letta (MemGPT)** — https://github.com/letta-ai/letta
    Apache-2.0. Agents with persistent memory/archival storage across sessions — relevant to "remembers past correspondence," though your KB/RAG covers most of it.

### C. Local inference engines

17. **Ollama** — https://github.com/ollama/ollama
    MIT. Dead-simple local model server (GGUF), OpenAI-compatible API, automatic load/evict — its VRAM management *is* your poor-man's model-orchestrator. **Recommended for the hackathon build.**

18. **llama.cpp** — https://github.com/ggml-org/llama.cpp
    MIT. The quantization engine underneath everything (GGUF, Q4_K_M...). `llama-server` gives a minimal OpenAI-compatible endpoint; deepest hardware coverage incl. CPU fallback — your degraded-mode story.

19. **vLLM** — https://github.com/vllm-project/vllm
    Apache-2.0. Production serving: PagedAttention, continuous batching, prefix caching, AWQ/GPTQ. Overkill for a one-GPU demo but the right answer for "scale to a real refinery server" — say so in the deck.

20. **SGLang** — https://github.com/sgl-project/sglang
    Apache-2.0. Fast structured generation + RadixAttention prefix caching; very strong for **structured JSON tool-calls and router outputs** at speed. Alternative to vLLM.

21. **LocalAI** — https://github.com/mudler/LocalAI
    MIT. Drop-in OpenAI API replacement incl. audio/transcription/images, multi-backend. Useful glue when a tool expects OpenAI-shaped endpoints for everything.

### D. Gateways & routers

22. **LiteLLM** — https://github.com/BerriAI/litellm
    MIT (core). OpenAI-compatible gateway in front of 100+ providers incl. Ollama/vLLM: unified API, fallbacks, load-balancing, budgets, logging. **Use as your inference gateway** so router/agent code targets one interface forever — this is literally the "add models later without redesign" requirement, satisfied at the infra layer.

23. **RouteLLM (LMSYS)** — https://github.com/lm-sys/RouteLLM
    Apache-2.0. Reference implementation of the ICML-2024 router paper (trained from preference data to trade strength vs cost between strong/weak models). Oriented to cloud-model pairs, but the framework + evaluation harness is the academic anchor for your router. *Adapt: retrain/score against your local model pairs on your task taxonomy.*

### E. Local coding agents (Codex/Claude-Code analogs)

24. **Aider** — https://github.com/Aider-AI/aider
    Apache-2.0. Terminal pair-programmer that edits a real git repo with any local model; best-in-class edit formats. Your "coding task" lane can literally drive Aider, or copy its edit-apply strategy.

25. **Continue** — https://github.com/continuedev/continue
    Apache-2.0. VS Code/JetBrains assistant, fully local-configurable (Ollama etc.), autocomplete + chat + edit. The "how developers at MRPL would use it daily" story.

26. **Tabby** — https://github.com/TabbyML/tabby
    Apache-2.0. Self-hosted code-completion server (StarCoder-class models), IDE integrations, repo context. Adds a "we also cover the IDE experience, on-prem" slide.

27. **Goose (Block)** — https://github.com/block/goose
    Apache-2.0. Extensible local AI agent (CLI/desktop) with MCP tooling; good example of consumer-grade local agent UX.

### F. RAG & document pipelines

28. **RAGFlow** — https://github.com/infiniflow/ragflow
    Apache-2.0. Deep-document RAG: layout recognition, table extraction, citations, agent workflows. The closest open "industrial document RAG" product — strong reference for your KB lane. *Gap: no routing, no air-gap proofing, deliverables not file-native.*

29. **Kotaemon** — https://github.com/Cinnamon/kotaemon
    Open-source (verify: Apache-2.0) RAG UI with cited PDFs, multi-model (incl. local), GraphRAG option. Clean citation UX worth copying.

30. **Docling (IBM)** — https://github.com/DS4SD/docling
    MIT. Document parsing: PDF→structured (tables, layout, OCR via plugins), the de-facto ingest front-end for serious RAG. **Your ingest lane should start here.**

### Supporting cast (below the top 30, but you will use these)

| Tool | Link | Role |
|---|---|---|
| LlamaIndex | github.com/run-llama/llama_index | RAG framework if you'd rather not hand-roll chunk/retrieve/cite |
| Haystack | github.com/deepset-ai/haystack | Production RAG pipelines (Apache-2.0) |
| Qdrant / Chroma / pgvector | qdrant.tech · chroma · pgvector | Local vector stores |
| bge-m3 / bge-reranker / Qwen3-Embedding | huggingface.co/BAAI | Multilingual embeddings + rerankers (local) |
| PaddleOCR / RapidOCR | github.com/PaddlePaddle/PaddleOCR | Best open OCR for scanned industrial docs incl. tables |
| Surya OCR | github.com/VikParuchuri/surya | Strong layout+OCR, handwriting-friendly |
| Tesseract | github.com/tesseract-ocr/tess | Baseline OCR fallback |
| faster-whisper | github.com/SYSTRAN/faster-whisper | Local ASR if voice demo |
| Zeek | zeek.org | Network flow witness for the sovereignty radar |
| Falco | falco.org | eBPF runtime alerts (process/net events) — modern witness |
| ntopng / mitmproxy | ntop.org · mitmproxy.org | Live traffic UI / TLS debugging in dev |
| Qwen2.5-VL / Qwen3-VL, MiniCPM-V, InternVL | huggingface.co/Qwen · openbmb | Vision lanes for P&IDs/handwriting |
| ColPali (answerai-colpali) | github.com/AnswerAI/answerai-colpali | Late-interaction retrieval over document **images** — the researchy trick for P&ID search |
| Docker + gVisor | gvisor.dev | Sandbox hardening beyond default seccomp |

### Sovereign/enterprise context (commercial comparators to cite in deck)

- **NVIDIA NeMo / NIM microservices** — gpu-accelerated on-prem inference + customization stack (commercial) — shows PSUs the "industry" path; your pitch: open + hackable + provably offline.
- **Mistral on-prem / Aleph Alpha (Pharon-1, Germany)** — the European "sovereign AI" plays; citation fodder for the trend.
- **India stack:** AI4Bharat models (IndicConformer ASR, IndicTrans2, **Navarasa** — a Kannada-focused LLM, perfect MRPL garnish), **Airavata** (Hindi instruct), Sarvam/Krutrim (commercial Indian), **BharatGen / IndiaAI Mission** sovereign push. Judges at an Indian PSU hackathon will notice this slide.

---

# Part 7 — Research Papers (grouped, with links)

**Agent foundations**
- ReAct: Synergizing Reasoning and Acting in LMs — https://arxiv.org/abs/2210.03629 (your loop's skeleton)
- Reflexion: language agents with verbal self-feedback — https://arxiv.org/abs/2303.11366 (self-verify stage)
- Toolformer — https://arxiv.org/abs/2302.04761 (models learning to call tools)
- CodeAct: executable code actions — https://arxiv.org/abs/2402.01030 (smolagents-style acting; matches your exec tool)
- Plan-and-Solve — https://arxiv.org/abs/2305.04091 · Tree of Thoughts — https://arxiv.org/abs/2305.10601 (planning strategies)
- Voyager (skill library accumulation) — https://arxiv.org/abs/2305.16291 (future: reusable SOP skills)
- A Survey on LLM-based Autonomous Agents — https://arxiv.org/abs/2308.11432 · The Rise and Potential of LLM-Based Agents — https://arxiv.org/abs/2309.07864 (frame your system in taxonomies from these)
- AI Agents That Matter (Kapoor et al.) — https://arxiv.org/abs/2407.01502 (eval realism; justifies your verify stage + benchmarks)
- GAIA benchmark — https://arxiv.org/abs/2311.12983 (the *exact* flavor of your demo tasks: multimodal multi-step assistant work)

**Model routing (your differentiator's literature)**
- RouteLLM: Learning to Route LLMs with Preference Data — https://arxiv.org/abs/2406.18665 (ICML 2024)
- Hybrid LLM: balancing cost/quality (Ding et al., ICLR 2024) — https://arxiv.org/abs/2404.14618
- FrugalGPT: cascades — https://arxiv.org/abs/2305.05176 (small-first-then-escalate)
- GraphRouter — https://arxiv.org/abs/2410.03834 (graph-based routing, 2024/25)
- HuggingGPT — https://arxiv.org/abs/2303.17580 (the original "LLM controller picks specialist models" vision — cite as the conceptual ancestor of your router)

**Tool use / code agents**
- Gorilla (API calls) — https://arxiv.org/abs/2305.15334 · ToolBench — https://arxiv.org/abs/2307.16789
- SWE-agent — https://arxiv.org/abs/2405.15793 · SWE-bench — https://arxiv.org/abs/2310.06770 (verify your code agent properly)

**RAG & document understanding**
- Self-RAG — https://arxiv.org/abs/2310.11511 · RAPTOR (hierarchical retrieval) — https://arxiv.org/abs/2401.18059
- ColBERT (late interaction) — https://arxiv.org/abs/2004.12832 · **ColPali (visual-document retrieval)** — https://arxiv.org/abs/2407.01449 ← key trick for searching P&IDs *as images*
- Donut (OCR-free doc understanding) — https://arxiv.org/abs/2111.15657 · Nougat — https://arxiv.org/abs/2308.13418
- GOT-OCR 2.0 (General OCR Theory) — https://arxiv.org/abs/2409.01704 · olmOCR — https://arxiv.org/abs/2502.18443
- BGE-M3 — https://arxiv.org/abs/2402.03216 (multilingual hybrid retrieval embeddings)

**Multimodal models (the lanes you'll run)**
- Qwen2.5-VL tech report — https://arxiv.org/abs/2502.13923 · MiniCPM-V — https://arxiv.org/abs/2408.01800 · Whisper — https://arxiv.org/abs/2212.04356

**Reasoning models (why open weights got good enough)**
- DeepSeek-R1 — https://arxiv.org/abs/2501.12948 (RL-trained open reasoner that changed the game)
- s1: simple test-time scaling — https://arxiv.org/abs/2501.19393 · Scaling test-time compute — https://arxiv.org/abs/2408.03314

**Protocols (cite as engineering standards, not papers)**
- Model Context Protocol (MCP) — https://modelcontextprotocol.io (tool-server standard; your tools as local MCP servers = future-proof)
- Agent2Agent (A2A) — https://a2a-protocol.org (agent interoperability, 2025)

---

# Part 8 — New & Upcoming Directions Worth Stealing

1. **MCP everywhere** — the tool ecosystem is standardizing on local MCP servers (filesystem, git, office docs, DBs). Build your tools as MCP servers → you inherit an exploding ecosystem and satisfy "add later without redesign" for *tools*, not just models.
2. **Agent skills as files** — the "SKILL.md" pattern (procedural know-how as versionable markdown the agent loads on demand): map each MRPL SOP to a skill file. Very cheap, very demo-able.
3. **Small-active-expert MoE** — gpt-oss-20b (~3.6B active, Apache-2.0) and Qwen3-30B-A3B give near-large-model agent ability on a single 16–24 GB card. This is *why* the PS is now solvable; say it explicitly.
4. **Open reasoning models + test-time scaling** — DeepSeek-R1-distills let a 14B "think" in steps; your calculation lane (steps shown) rides this.
5. **Local Deep Research clones** — the "plan → multi-source search → synthesize with citations" pattern (several OSS repos) transplanted to a local KB = "inspection report → grounded approval note."
6. **Agentic/late-interaction RAG** — ColPali/ColQwen retrieval over document images; searching a P&ID by sketch/text without parsing it first. Researchy sparkle for judges.
7. **Cascade + verification routing** — FrugalGPT-style escalate-on-failure with a checker model; fits small-VRAM profiles and doubles as QA.
8. **eBPF runtime guard** (Falco) — kernel-level proof of no egress + syscall audit of the sandbox: a *stronger* sovereignty witness than packet logs alone.
9. **Speculative decoding / prefix caching** (vLLM/SGLang) — free 2–3× latency win for repeated SOP context; mention in the "scale-up" slide.
10. **Domain LoRA on refinery corpora** — post-MVP: fine-tune the small general model on their SOPs/notes; show a 30-line LoRA training script as the "path to MRPL-specific accuracy."
11. **Indian-language coverage** — AI4Bharat Navarasa (Kannada), IndicTrans2, IndicConformer: Mangalore-region documents in Kannada become a differentiator no global tool has.
12. **Sovereign-AI narrative** — DPDP Act 2023 + IndiaAI Mission GPU push + PSU data-residency mandates: the policy slide that makes MRPL care about funding this post-hackathon.
13. **Confidential computing (TEE/SNP)** — optional future: attest that even the admin can't read GPU memory. One slide, "beyond scope but architected for."
14. **Open WebUI ecosystem moves** (verified this week): Notes/Channels, "Computer" agent, enterprise Terminals (per-user isolated containers with network rules), oikb KB sync from 45+ sources — evidence the market is converging exactly on this PS's shape; your edge = routing + sovereignty proof + industrial deliverables.

---

# Part 9 — Build Plan (6 weeks, 6 people)

**Team split:** A: infra+inference+offline packaging · B: router+registry · C: agent loop+sandbox+tools · D: KB/OCR/RAG+demo corpora · E: UI+monitor+audit · F: deliverable templates+demo script+PPT (everyone tests).

| Week | Milestone |
|---|---|
| 1 | Docker compose skeleton; Ollama + LiteLLM + registry.yaml serving 3 models; UI chat wired; **egress default-deny already on from day 1** (build sovereign-first, not sovereign-last) |
| 2 | Router L0+L1 live with reason strings; registry-driven; "add model in 60 s" works |
| 3 | Agent loop (smolagents or LangGraph); sandbox (network=none container); tools: fs, exec, kb_search, ocr; code task passes a real unit test in sandbox |
| 4 | Docling+PaddleOCR ingest; Qdrant hybrid+rerank with citations; VLM lane on sample P&ID; scanned-report → findings extraction prompt chain |
| 5 | Deliverable generators (approval-note docx template, pptx outline, xlsx with formulas, sympy steps); Sovereignty radar UI (Zeek→websocket) + blocked-attempt red alert; audit log |
| 6 | Demo data seeding (public PDFs), end-to-end rehearsal, 8/16/24 GB profiles, **offline install bundle** (docker save + model tarballs + vendored wheels + USB SSD), backup recorded video, kill-switch rehearsal |

**The 7-minute demo script (map every second to a PS requirement):**
1. (0:00) Show Sovereignty Radar already running. "Every packet on this machine, live." → *proof requirement*
2. (0:30) Ask for a code tool → router visibly picks the coder model (reason shown) → writes code → **runs in sandbox, tests pass on screen**. → *auto-selection #1 + verified coding task*
3. (2:30) Drop scanned inspection report (CSB public PDF) → OCR+VLM lane auto-selected → findings table extracted with page citations. → *auto-selection #2 + multimodal*
4. (4:00) "Draft the approval note" → agent plans 4 steps, pulls SOP clause from KB (citation), generates **approval_note.docx**, open it in Word live. → *end-to-end agentic deliverable*
5. (5:30) On stage: `curl https://api.openai.com` from sandbox → **blocked, red alert** on radar, audit entry. → *sovereign proof, live*
6. (6:15) Add a brand-new GGUF model with one YAML line → appears in router pool. → *future-proof requirement*
7. (6:45) One slide: DPDP/IndiaAI + "this runs on one ₹2L GPU box today, a refinery server tomorrow."

**Risks & mitigations**
- Venue GPU unknown → three VRAM profiles + CPU fallback rehearsed; bring your own GPU laptop.
- Model downloads at venue impossible → everything pre-staged on USB SSD; `HF_HUB_OFFLINE=1`.
- Windows/Linux mismatch → bootable Ubuntu SSD + WSL2 fallback; deploy target is Linux regardless.
- Agent flakiness live → curated demo inputs, checkpoint/resume, recorded backup video (declare it honestly if used).
- License landmines → stick to MIT/Apache code (LibreChat/AnythingLLM/LiteLLM/Docling/RAGFlow etc.); avoid n8n redistribution; note Open WebUI branding clause if you embed it; model licenses: Qwen/DeepSeek/gpt-oss Apache-2.0, Gemma/Llama custom-but-internal-OK.
- Judge asks "why not just use Open WebUI/Dify?" → your canned answer: they lack task-aware auto-routing, deliverable generation, and—critically—*provable* zero-egress; you built the missing layer and can show it failing loudly the moment anything tries to phone home.

---

# Appendix — Demo datasets (public, no proprietary data)

- **Scanned inspection/accident reports:** US CSB investigation reports (chemsafetyboard.gov, public domain, genuinely scanned multi-page PDFs); NRC ADAMS public library (nrc.gov/reading-rm/adams.html); OSHA establishment inspection data; CPCB (India) inspection reports.
- **P&ID / engineering drawings:** Roboflow Universe — search "P&ID" for YOLO symbol-detection datasets (universe.roboflow.com); published P&ID digitization papers' datasets; Wikimedia industrial diagrams.
- **Document-understanding benchmarks (for eval slides):** DocVQA & MP-DocVQA (rrc.cvc.uab.es, ch.17), RVL-CDIP (cs.cmu.edu/~aharley/rvl-cdip), PubLayNet, SROIE, CORD, OCRBench leaderboard.
- **Handwriting:** IAM Handwriting Database (fki.tic.heia-fr.ch/iam-db); forward your own notes for the live demo.
- **SOP/manual corpus:** public ISO-explainer PDFs, EPA/OSHA process-safety management guides (osha.gov), refinery turn-around guides — stand-ins for MRPL SOPs.
- **Spreadsheets:** synthetic pump-log / LPG-sales CSVs you generate; verify formulas recomputed by the agent.

---

*End of dossier. Next concrete steps: pick the stack row (recommended: Ollama + LiteLLM + smolagents/LangGraph + Docling/PaddleOCR + Qdrant + bge-m3 + FastAPI + Next.js + Zeek), freeze the 3-model pool for the 16 GB profile, and stand up the egress-deny compose file first — sovereignty is the foundation you build on, not a feature you bolt on.*
