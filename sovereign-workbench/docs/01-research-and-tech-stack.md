# 01 — Research & Tech Stack (FINAL, locked)

**Status:** FINAL — locked 2026-09-20. Any change requires a dated amendment entry at the
bottom of this file. Nothing in this file may be contradicted by code without amending it first.
**Scope:** every external technology evaluated, what we chose, what we rejected, the exact
model pool with licences, and the sources. This is the single source of truth for "why this stack".

**Ground rule (from the project freeze):** Ollama + hand-rolled ReAct loop + FastAPI + vanilla
HTML/JS. No vLLM/SGLang/LangGraph/MCP/vector-DB-only rewrites for the SIH build. New
capabilities arrive as **data** (registry entries, role bundles, KB content), never as new runtimes.

---

## 1. Locked stack decisions

| Layer | Choice (locked) | Pin / version | Why | Rejected alternative |
|---|---|---|---|---|
| Inference runtime (T0/T1) | Ollama (llama.cpp underneath) | `ollama/ollama:latest` image; local binary on dev | Single workstation story: CPU fallback automatic, model swap handled, GGUF-native, zero config at a venue with no internet | vLLM/SGLang (throughput answer for T2/T3 servers only; big setup cost on a laptop, no PS-criterion gain) |
| Agent orchestration | Own ReAct loop (`orchestrator/agent/loop.py`) | hand-rolled, dependency-free | Team fully controls the loop; **the gate and the audit hook live here**; no framework can veto our sovereignty invariants | LangGraph/CrewAI/smolagents (edu/reference only; frameworks are not products) |
| API layer | FastAPI + uvicorn, NDJSON streaming | fastapi>=0.110 | One process serves UI + API + SSE; loopback-only | — |
| UI | Single `ui/index.html`, vanilla HTML/CSS/JS, no build step | frozen | Runs from `FileResponse`; works offline; GSAP allowed **only vendored locally** (see §9) | React/Vite/npm (build step = venue risk) |
| KB store (T1) | JSONL lexical store (`kb/store.jsonl`) | stdlib only | Works everywhere day one; upgrade path keeps the tool signature | Qdrant now (infra + RAM cost on 6 GB; comes in Phase 3) |
| KB store (T2/T3) | Qdrant + bge-m3 hybrid (planned) | qdrant/qdrant:latest in compose | Server-grade recall; already in `docker-compose.yml` | — |
| Embeddings | Qwen3-Embedding-0.6B, local, CPU-capable | Apache-2.0 | Multilingual incl. Indic; CPU-capable so it never fights the chat model for VRAM | bge-m3 as primary (heavier; stays as the upgrade reference) |
| Sandbox (T1) | Docker, per-call container | `swb-sandbox:latest` built from `sandbox/Dockerfile` | `--network none` + caps; the PS says "sandbox" verbatim — a terminal is disqualified | Local subprocess as default (dev-only fallback, loud banner) |
| Sandbox (T2/T3) | CubeSandbox microVM + CubeEgress (roadmap) | Apache-2.0, CNCF Landscape | Hardware isolation + audited L7 egress for the refinery | — |
| Egress witness | nftables/iptables default-deny + LOG → Falco (eBPF) preferred, Zeek alternative | host-level | Per-process `connect()` evidence; packet logs alone are weaker | Cloud WAF / any hosted monitor (disqualified by zero-egress) |
| OCR specialist | PaddleOCR-VL-1.6 (GGUF, 0.94 GB) | Apache-2.0 | Single 0.9B model for OCR+layout+tables+handwriting; CPU-capable | Tesseract+Surya multi-engine pipelines (dependency bloat; VLM **is** the OCR now) |
| Vision fallback | Qwen3-VL-4B-Instruct | Apache-2.0 | 256K ctx; P&IDs, handwriting, stubborn scans | Qwen2.5-VL (no license tag — avoid) |
| Memory layer | Markdown source-of-truth (EverOS pattern) shortlist; Supermemory / ai-memory evaluated | Apache-2.0 / MIT only | Auditable by a PSU reviewer; air-gap docs exist | Hosted memory, cloud vector DBs |

---

## 2. Model pool (locked) — every slot, every weight, every licence

**Licence rule: verified per weights, never per repo. AGPL/GPL weights are disqualified.**

| Slot | Model (HF/Ollama id) | Licence | Size (Q4) | GGUF | Fits | Notes |
|---|---|---|---|---|---|---|
| Fast lane / router judge | `qwen3:4b-instruct` (registry rank 1) | Apache-2.0 | ~3 GB vram | yes | T0–T3 | Non-thinking mode for strict-JSON tool-calls; **the L2 judge is this model** |
| Fast fallback | `qwen3:4b` (rank 2) | Apache-2.0 | ~3 GB | yes | T0–T3 | Used if the -instruct tag is not staged |
| General workhorse | `qwen3:8b` | Apache-2.0 | ~6 GB | yes | 8 GB+ | Reasoning-capable generalist |
| Heavy lane | `qwen3:14b` (rank 1) | Apache-2.0 | ~10 GB | yes | 16/24 GB | Planning/verification for thick docs |
| Code | `qwen2.5-coder:7b` (rank 1) | Apache-2.0 | ~6 GB, ctx ≤ 8K | yes, official | T1–T3 | Verify in sandbox |
| Vision rank-1 | `qwen3-vl:4b-instruct` | Apache-2.0 | ~3.3 GB on disk | yes, Qwen official | T1–T3 | Scanned pages, P&IDs, handwriting |
| Vision rank-2 | `qwen3-vl:8b` | Apache-2.0 | ~6.1 GB on disk | yes | 8 GB+ | Vision lane for 8 GB+ profiles |
| OCR specialist | `PaddlePaddle/PaddleOCR-VL-1.6` (0.94 GB GGUF) — ⚠️ **UNVERIFIED, now OPTIONAL** | Apache-2.0 (unconfirmed) | — | claimed, unconfirmed | — | 0.9B single model for OCR+layout+tables+handwriting. **Verification 2026-09-20: the model family exists (`PaddlePaddle/PaddleOCR-VL`, 0.9B, image-text-to-text, olmOCR-bench 80, last modified 2026-08-08), but the exact repo id `-1.6`, the "official 0.94 GB GGUF", and the Apache-2.0 tag could NOT be confirmed. CPU speed unvalidated. DEMOTED: nothing in the demo depends on it — Qwen3-VL-4B-Instruct is the single visual model.** |
| Embeddings | `Qwen/Qwen3-Embedding-0.6B` (~1.2 GB, CPU) | Apache-2.0 | — | N/A (CPU) | all | Multilingual incl. Indic |
| T0 CPU fallback | `microsoft/Phi-4-mini-instruct` (~2.2 GB Q4) | MIT | ~2.2 GB | yes | T0 | Cleanest PSU licence for CPU-only mode |
| Heavy async (T2) | `sarvamai/sarvam-30b` (Q4 ≈ 19.6 GB) | Apache-2.0 | ~16–20 GB | yes (community) | 24 GB only | IndiaAI storyline; needs llama.cpp sidecar (Ollama has no Sarvam entry) |
| Heavy async (T3) | `deepseek-ai/DeepSeek-V4.1-Flash` (MIT, 552B) streamed | MIT | 510 GB fp16 via colibri | via colibri | pooled | Overnight batch only, never interactive |

**Tier profiles (registry-only switch, no code changes):**

- **T1 6 GB (primary, the demo tier):** fast resident; code/vision swapped on demand; embeddings on CPU. Every acceptance criterion passes here.
- **T0 CPU-only:** Phi-4-mini class fast lane; honest degraded-mode banner; batch-only pacing.
- **T2 24 GB:** mid reasoner resident + vision + embeddings co-resident; Sarvam-30B candidate.
- **T3 pool (slideware + shipped config):** serving pool + NAS-streamed frontier MoE for overnight batch only.

---

## 3. Links audited — keep / reference / drop (locked)

| # | Source | What it actually is | Verdict (locked) |
|---|---|---|---|
| 1 | colibri | Pure-C MoE engine; storage+RAM+VRAM as one hierarchy (GLM-5.x 744B on 25 GB RAM) | **KEEP — capacity tier** (batch only, never interactive) |
| 2 | Edge0 | Streaming MoE (35B-A3B ≈ 15–20 tok/s, 2.9 GiB peak) — **MLX/Apple-only today** | **KEEP if Apple Silicon; else REFERENCE** |
| 3 | kimi-k3-in-c | 2.78T in C99, 8 GB RSS but ~26 s/token | **REFERENCE only** (extreme end of the spectrum) |
| 4 | Supermemory | Memory engine, fully local against Ollama | **KEEP (candidate A)** |
| 5 | EverOS / EverMind | Markdown-native memory runtime, auditable | **KEEP (candidate B)** |
| 6 | ai-memory | Rust long-term memory, air-gap docs, SSO docs | **KEEP (candidate C, most enterprise-shaped)** |
| 7 | loop-engineering | Loop-governance pattern library (L1→L2→L3, verifier gates) | **KEEP THE DISCIPLINE, DROP THE CODE** |
| 8 | OpenHarness | Harness architecture (loop/tools/skills; "the model is the agent") | **REFERENCE — never ship as runtime** (needs Claude/Codex cloud subscription) |
| 9 | Anthropic skill spec | Skill lifecycle + eval loop blueprint | **KEEP (the spec)** — basis of the Role Compiler |
| 10 | CubeSandbox | KVM microVM + eBPF switch + audited L7 egress | **KEEP — production tier** (Linux+KVM) |
| 11 | OpenSandbox | Sandbox platform on plain Docker | **KEEP — demo/laptop tier** |
| 12 | Harvard CS249r book | ML Systems textbook | **REFERENCE — citation backbone** |
| 13 | Sarvam AI | Sovereign IndiaAI models, Apache-2.0 | **KEEP as T2/T3 candidate + deck storyline** |
| 14 | agenticSeek | Local Manus alternative; own table warns 7B/8GB planners fail | **REFERENCE — and read the warning**; GPL-3.0, never embed |
| 15 | ego-lite | Browser automation | **DROP** (requires egress) |
| 16 | odysseus | Self-hosted AI workspace (chat/agents/docs) | **REFERENCE — competitor, not component** (AGPL-3.0) |
| 17 | aimadetools CPU guide | Real CPU tok/s numbers (validates the T0 tier) | **KEEP — bounds the CPU story** |
| 18 | build-ai-agents-free | Groq/Gemini cloud tutorial | **DROP** (cloud = the prohibited thing) |
| 19 | TypeSafe "Jev"/System One | Cloud decision-API (closed weights, early access) | **NEVER CALL** — re-implemented locally as patterns only (deterministic policy + calibrated confidence + decision logging) |
| 20 | MrXujiang/ai-detector | Real hardware-fit tool ("which models can my PC run") | **REFERENCE the UX; own the implementation** (stdlib + nvidia-smi in-process) |

---

## 3A. Verification log — every load-bearing claim checked against primary sources (2026-09-20, final)

Sources: `ollama.com/library` tag listings and `huggingface.co` model cards (licence tags read directly).

| Claim in this doc / in `registry.yaml` | Checked against | Result |
|---|---|---|
| `qwen3:4b-instruct` exists | Ollama tags | ✅ 2.5 GB · 256K ctx |
| `qwen3:4b` exists | Ollama tags | ✅ 2.5 GB · 256K ctx |
| `qwen3:8b` exists | Ollama tags | ✅ 5.2 GB · **40K ctx** (not 256K) |
| `qwen3:14b` exists | Ollama tags | ✅ 9.3 GB · **40K ctx** |
| `qwen2.5-coder:7b` exists | Ollama tags | ✅ 4.7 GB · 32K ctx |
| `qwen3-vl:4b-instruct` exists (rank-1 vision) | Ollama tags | ✅ 3.3 GB · 256K · Text+Image (`ee4b975b58c1`) |
| `qwen3-vl:8b` exists (rank-2 vision) | Ollama tags | ✅ 6.1 GB · 256K |
| `qwen3-vl:2b-instruct` (4 GB tier fallback) | Ollama tags | ✅ 1.9 GB · 256K |
| `Qwen/Qwen3-VL-4B-Instruct` licence | HF model card | ✅ `license:apache-2.0` · 4.44B params · 8.88 GB fp16 |
| `Qwen/Qwen3-Embedding-0.6B` licence | HF model card | ✅ `license:apache-2.0` · 596M params · 1.19 GB fp16 |
| `microsoft/Phi-4-mini-instruct` licence | HF model card | ✅ `license:mit` · 3.84B params · 7.67 GB fp16 |
| `sarvamai/sarvam-30b` licence + size | HF model card | ✅ `license:apache-2.0` · 32.15B params · **F32 weights = 128.6 GB download** · arch `sarvam_moe` · **tool-calling template present** · 21 Indic languages (incl. Kannada, Marathi, Odia, Tamil, Telugu) |
| `PaddlePaddle/PaddleOCR-VL-1.6` (+ 0.94 GB GGUF) | HF model card | ⚠️ **UNVERIFIED** — family exists as `PaddlePaddle/PaddleOCR-VL` (0.9B); the `-1.6` id, the official GGUF and the licence tag were not confirmable |

**New operational requirement discovered by this check:** Qwen3-VL tags require **Ollama ≥ 0.12.7**. An older Ollama silently fails to load the vision lane. Pin the version in the runner image and assert it in preflight.

**Context-window nuance (locked):** `qwen3:4b-instruct` and the Qwen3-VL tags carry **256K** context; `qwen3:8b`/`qwen3:14b` are the older **40K** variants; `qwen2.5-coder:7b` is 32K. Size the `num_ctx` per lane accordingly (the 6 GB profile uses ≤8K for code).

## 4. Hard rules carried forward (locked, non-negotiable)

1. **Zero egress, absolute.** No cloud LLM/API, no hosted memory/vector DB, no browser/web-search tools, no telemetry, no licence phone-home, no CDN in the served product, no network dependency in the critical path.
2. **Demo runs on ONE workstation, mid-range GPU.** Pooling/streaming is deployment story + shipped config, never the demo claim.
3. **Licence hygiene:** Apache-2.0/MIT for code and weights; per-weights licence review before any registry entry; AGPL/GPL disqualified from the product.
4. **Public demo data only:** CSB/NRC scans, open P&IDs, synthetic logs. Real MRPL manuals are impossible for us — demo the *pipeline* on public proxies.
5. **Honesty engineering:** `ILLEGIBLE` instead of guessed fields; degraded-mode banners; egress endpoint reports success if unenforced; eval reports carry the indicative-n≈30 header.
6. **Demo/claim split:** demoed live on one workstation vs claimed-on-slide-with-config — never blurred.

## 5. Sources

- HuggingFace API audit 2026-09-20 (licenses, sizes, GGUF availability) — in ARCHITECTURE.md §4.3.1
- TypeSafe / LangChain / MindStudio / Axentia posts on System One & Jev (all four URLs verified real 2026-09-20)
- Steam Hardware Survey Aug 2026 (6–8 GB field; 16 GB RAM the modal config)
- Measured VRAM/latency notes in IMPLEMENTATION_PLAN (Qwen3-4B Q4 ~41 tok/s on RTX 4050 6 GB, etc.)

## Amendments

| Date | Change | Author |
|---|---|---|
| 2026-09-20 | v1.0 locked | team |
| 2026-09-20 | **Amendment 1 — final verification pass.** Added §3A verification log: all 7 registry tags confirmed to exist on Ollama with real sizes/context windows; licences confirmed on HF model cards (Qwen3-VL-4B Apache-2.0, Qwen3-Embedding-0.6B Apache-2.0, Phi-4-mini MIT, sarvam-30b Apache-2.0/F32 128.6 GB). **New requirement recorded: Ollama ≥ 0.12.7 for Qwen3-VL.** PaddleOCR-VL demoted to optional/unverified (repo id `-1.6`, GGUF and licence not confirmable); Qwen3-VL-4B is the single visual model. A false alarm I raised (that `qwen3-vl:4b-instruct` did not exist) is corrected here: **it does exist (3.3 GB, 256K) — `registry.yaml` is correct and unchanged.** | team |
| 2026-09-22 | **Amendment 2 — two-lane knowledge: Google Open Knowledge Format (OKF) added as the curated-knowledge layer.** Decision: curated org knowledge (metric/definition rules, approval-note templates, runbooks, table schemas) adopts **OKF v0.1** (Google Cloud, Jun 2026 — markdown files + YAML frontmatter, one concept per file, linked graph, `index.md` progressive disclosure). Router sends curated questions OKF-first (deterministic file reads, always-current, whole concepts); raw-evidence questions stay on `kb_search` (hybrid BM25 + dense + rerank). **Pair, never replace** — OKF alone loses long-tail retrieval over uncurated corpora; RAG alone re-retrieves stale/duplicate facts with no currency metadata (local n=7 benchmark: RAG 2/7, OKF 3/7, hybrid 4/7 correct at ~+33% tokens — directional only). Freeze respected: OKF is a file-format convention, no new runtime, no code fork; OKF files are git-versioned and enter the hash-chained audit. Spec is v0.1 → convention-level adoption, revisit on spec maturity. Rationale: chunking destroys currency/structure metadata (dates, whole tables, multi-file rules) that no reranker can recover. Sources: ledger S029/S030. Mirrored in REQUIREMENTS FR-KB-10, backend checklist B-KB-7, ARCHITECTURE KNOWLEDGE_BASE, domination tech-stack §4, flow doc §5, trends T13. | team |
| 2026-09-26 | **Amendment 3 - the read path is a verifier, and the vision lane reports itself.** The multimodal lane no longer returns a single unverified read. NEW-T1 reads a page in overlapping horizontal bands and then reads it again independently; NEW-T2 scores agreement between the two on normalised extracted VALUES rather than on prose, and treats any single contested value as a failure, because a guessed measurement in an approval note is a worse defect than a missing one. Adoption note: the competitor-idea ledger (cross-model agreement) is adopted but IMPROVED, not copied - the competitor scores prose similarity, this scores typed values, and the mode actually used (tiled vs section-scoped fallback) is published in the output rather than claimed. Tiling uses Pillow when importable and otherwise degrades to a single section-scoped pass while SAYING the page was not tiled; Pillow is deliberately NOT added to requirements.txt because lock rule 5 forbids a dependency without a PS criterion, so the dependency is opportunistic and its absence is reported. Honest limits: the model reading itself is unverified on this host (Ollama not running, no GPU), so only the verifier logic is claimed. PaddleOCR-VL stays pending/demoted per Amendment 1 and is not represented as integrated; Needle stays disabled and reported not-integrated. | team |
