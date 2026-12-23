# PS 26117 — Sovereign Workbench: System Architecture & Stack Decisions (v2.0)

> **Read `PRODUCT.md` first** — it is the anchor document and defines *what we are
> building* and why, in plain language. This file defines *how* it is built.
> `IMPLEMENTATION_PLAN.md` remains the build/venue checklist.

**Scope:** architecture + stack decisions. No local execution required to produce
this document. Supersedes the hardware-centric sections of
`IMPLEMENTATION_PLAN.md`.

**Direction set by the team (2026-09-19):** DeepSeek-class models as the heavy
reasoner, small models for small tasks; CPU for small work, GPU for large work;
quantization; GPU pooling; resource sharing; NAS-backed storage; fine-tuning on
company manuals; and an **onboarding flow where humans create the roles** instead
of shipping predefined agents; governed by prompt loops / an AI harness.

---

## 1. Link-by-link verdict

Verdict = **KEEP** (a real component), **REFERENCE** (steal the design, don't ship
the code), or **DROP** (irrelevant or actively harmful to this PS).

| # | Source | What it actually is | License / maturity | Verdict |
|---|---|---|---|---|
| 1 | **colibri** (JustVugg) | Pure-C MoE engine; treats **storage+RAM+VRAM as one inference hierarchy**, streaming experts from disk. Runs GLM-5.x 744B, Kimi K3 2.8T, DeepSeek V4 Flash 284B, Qwen3.6 35B-A3B. 744B on **25 GB RAM + 12 CPU cores** | Apache-2.0 · 36.3k★ · 2,232 commits | **KEEP — as the capacity tier.** This is the technical backbone of your NAS/streaming story. Caveat: "a lot of disk patience" ⇒ throughput is low; batch/async, not interactive |
| 2 | **Edge0** | Streaming MoE: SSD expert offload + Recover-LoRA + **prerouter routing prediction**. Measured: 35B-A3B **≈15–20 tok/s, 2.9 GiB peak** (repo bench 14.9–17.7; Sep 2026 paper ≈20); 8B **24–25 tok/s, 1.0 GiB** on a Mac mini M4 Pro 24 GB. Quality loss vs fp16: 3.9 pts (35B), 2.8 (8B); AIME −6.1 on 35B | Apache-2.0 · 2.0k★ · 72 commits | **KEEP (if Apple Silicon available); otherwise REFERENCE.** Backend is **MLX/Apple-only today** — CUDA "plugs in" per README but is not shipped. It does **NOT run on the Acer demo laptop**. Its 2.9 GiB for a 35B-class MoE is the single best number for a slide |
| 3 | **kimi-k3-in-c** | 2.78T-param Kimi K3 in portable C99; 1.56 TB checkpoint; **8.24 GB peak RSS**. Never dequantizes; reads packed MXFP4 nibbles in-kernel | Apache-2.0 · 8.1k★ · 69 commits | **REFERENCE only.** Repo README claims **26.5 s/token at 8 GB RAM** (19.8 s at 64 GB; ~5 s at 128 GB+) — but a third-party audit disputes the hardware context (the "8 GB" run was a cgroup limit on a 228 GiB server, ~32.7 s/token measured, 1.67 TB disk required). Either way the architectural point stands: order-of-magnitude tens of seconds per token ⇒ unusable interactively. Cite as "extreme end of the spectrum", not as precise numbers |
| 4 | **Supermemory** | Memory/context engine; fact extraction, contradiction resolution, profiles, hybrid RAG. **Runs fully locally against Ollama**; all data in one directory | MIT · 30.5k★ · 1,916 commits | **KEEP (candidate A).** Easiest to demo locally; explicit "nothing leaves your machine" path |
| 5 | **EverOS / EverMind** | Local-first, **Markdown-native** memory runtime + "Raven" memory-first agent harness; plugs into Dify/DeepSeek Harness. Cloud tier needs an OpenRouter key | Apache-2.0 · 13.1k★ · 102 commits | **KEEP (candidate B).** Markdown source-of-truth is *auditable by a PSU reviewer* — big governance win. Its benchmark claims (LoCoMo 93%, LongMemEval 83%) came with a reproducible bench, unlike most rivals |
| 6 | **ai-memory** (akitaonrails) | Rust long-term memory for coding agents; cross-vendor handoff; typed edges (causes/fixes/contradicts); `as_of` time-travel queries; **`docs/airgapped-install.md`**; in-process **local embeddings, no API key**; OIDC/SSO; DATA_HANDLING.md for legal review | MIT · 7.2k★ · 1,898 commits | **KEEP (candidate C — most enterprise-shaped).** The air-gap doc + data-handling + SSO docs are exactly what a PSU security reviewer asks for. Weakest as a *visual* demo |
| 7 | **loop-engineering** (cobusgreyling) | A **pattern library / methodology**, not a runtime: design the loop not the prompt; `STATE.md`; **L1 report → L2 assisted → L3 unattended**; loop budgets; `loop-audit`, `loop-cost`; verifier before autonomy; failure modes first-class | MIT · 11.3k★ · 518 commits | **KEEP THE DISCIPLINE, DROP THE CODE.** `.claude-plugin` + GitHub-Actions oriented, and it drives *coding* agents (Claude/Grok/Codex). Adopt the vocabulary and the gates; implement on our own loop |
| 8 | **OpenHarness** (HKUDS) | Agent **harness**: loop, tool-use, **skills**, memory, multi-agent coordination; skills = `.md` + frontmatter; plugins = commands/hooks/agents; provider-agnostic by design ("The model is the agent. The code is the harness.") | MIT · 15.8k★ · 429 commits | **REFERENCE.** Architecture model for our tool registry + skills. **Do not ship as runtime**: ohmo runs on *your existing Claude Code or Codex subscription* — cloud, and therefore disqualifying for an air-gapped PSU demo |
| 9 | **Anthropic `skill-creator/SKILL.md`** | The **skill specification + lifecycle**: decide → draft → run test prompts → human reviews via `eval-viewer/generate_review.py` → quantitative evals → iterate → **package as `.skill`**; grader/comparator/analyzer subagents; description-trigger optimisation | Anthropic repo · 177k★ | **KEEP (the spec, not the tooling).** This is the blueprint for your onboarding→roles idea. Its eval loop is also the honest way to prove a generated role works |
| 10 | **CubeSandbox** (Tencent) | KVM + RustVMM **microVM** sandbox service, E2B-SDK compatible; CubeVS **eBPF virtual switch** + **CubeEgress** L7 egress gateway with credential injection and **access auditing**; container-runtime integration (containerd Shim v2) | Apache-2.0 · 12.6k★ · 980 commits · CNCF Landscape | **KEEP — production tier.** Hardware-isolated execution *plus* audited egress is a much stronger sovereignty claim than Docker alone. Needs Linux + KVM; GPU sandboxes are roadmap, not shipped |
| 11 | **OpenSandbox** | General sandbox platform: SDKs (Py/TS/Java/Go/C#), `osb` CLI, **MCP server**, Docker **and** Kubernetes runtimes, sandbox protocol, credential vault, release verification | Apache-2.0 · 15.4k★ · 3,030 commits | **KEEP — demo/laptop tier.** Runs under plain Docker, which is what survives at the venue; CubeSandbox is the "at MRPL next quarter" upgrade |
| 12 | **cs249r_book** (Harvard CS249r) | ML Systems textbook, Vols I–IV: Foundations, **Scaling**, **Agentic AI**, Physical AI; TinyTorch, labs, MLPerf-Edu | 28.4k★ · 21,509 commits | **REFERENCE — citation backbone.** Use for the deck's rigor (quantization, serving, edge inference, memory hierarchy). Not a component |
| 13 | **Sarvam AI** | India's "sovereign AI platform": on-prem / VPC / **air-gapped deployment available**, SOC 2 Type II, ISO 27001, **DPDP**, RBAC + full audit trail. Products: Doc Digitisation, STT (12 Indic langs), TTS (11), Translation (23) | Commercial (services) **plus open weights**: `sarvamai/sarvam-30b` (32B MoE, 128 experts top-6 + 1 shared, 19 layers) and `sarvamai/sarvam-105b` (106B, `sarvam_mla`) — **both Apache-2.0**, 23 Indic languages + English. `sarvamai/sarvam-30b-gguf` Q4_K_M ≈ 19.6 GB (6 shards) | **REVISED (verified 2026-09-20) — was "no downloadable open weights": that is now FALSE.** llama.cpp merged `sarvam_moe` support (PR #20275, merged 9 May 2026). **Caveat that matters operationally: Ollama's library has no Sarvam entry (404), so running it needs a llama.cpp/`llama-server` sidecar — a second inference runtime, which cuts against our "Ollama + hand-rolled loop stays" constraint.** Size honesty: Sarvam-30B Q4 ≈ 19.6 GB → 24 GB-class only; Sarvam-105B ≈ 55–60 GB at 4-bit → T3/streaming only. **Verdict: KEEP as the IndiaAI / Atmanirbhar deck storyline and a T2–T3 registry *candidate*; never a live-demo beat on the 6–8 GB tier, and do not claim "one registry line" until Ollama supports the arch** |
| 14 | **agenticSeek** | Fully local "Manus alternative": `llm_router/` (multi-provider), planner agents, tools, browser automation via SearXNG, voice. 100% local with Ollama | **GPL-3.0** | 27.3k stars, 992 commits | **REFERENCE ? and read its hardware table as a warning.** Their own guidance: 7B/8 GB "Not recommended. Performance is poor, frequent hallucinations, and planner agents will likely fail"; 14B/12 GB "usable for simple tasks"; 32B/24 GB "success with most tasks". GPL-3.0 is also viral ? do not embed in a PSU product |
| 15 | **ego-lite** (citrolabs) | Browser where you + agents work in parallel Spaces; snapshot engine; `ego-browser` bridge; skills | MIT · 16.2k★ · 402 commits | **DROP.** You guessed right. Web automation *requires network egress*, which attacks the exact claim the PS is built on. Zero relevance to refinery documents |
| 16 | **odysseus** | Self-hosted AI workspace: chat, agents, deep research, documents, **email, notes, calendar**, cookbook (hardware-aware model recommendations), compare, skills, memory, MCP; docker-compose incl. NVIDIA/AMD GPU variants; Windows/macOS launchers | **AGPL-3.0** · 87.4k★ · 2,090 commits | **REFERENCE — your competitor, not your component.** This is the closest shipping product to PS 26117. Use it as (a) the baseline you must beat and (b) the answer to "why not just install X?". AGPL-3.0 + "you built nothing" both disqualify it as a component |
| 17 | **aimadetools CPU-only guide** | Concrete CPU numbers: i7-12700 + 9B Q4 ≈ **5–8 tok/s**; i5-10400 + 4B ≈ **8–12**; 9B ≈ 15–20 on Apple M4 CPU-only; 0.8B ≈ 15–25. Honest scope: good for **batch/background**, bad for real-time or **concurrent users**; "a $200 RTX 3060 12 GB will be 5–10× faster than any CPU"; best no-GPU box = **Mac mini M4 (~$599)** via unified memory | Blog (2026) | **KEEP — it validates your CPU/GPU split and bounds it.** Its key operational rule: if the quant barely fits RAM, swapping makes it unusable |
| 18 | **build-ai-agents-free** | Beginner tutorial wiring **Groq/Gemini free tiers** + LangChain/LangGraph, with a try/except provider-fallback pattern | MIT · 337★ · **2 commits** | **DROP for this PS.** Cloud providers = the prohibited thing. Its transferable idea is only the fallback chain. Note its own caveat, which is your best anti-cloud argument: "*most no-key models train on your prompts*" |

---

## 2. Does any of this break the rules? (verdict: no — with four red lines)

The PS **invites** most of what you proposed. Direct quotes and their implications:

| Your proposal | PS position | Verdict |
|---|---|---|
| GPU pooling / multi-node / resource sharing | *"self-hosted, air gapped AI workbench running entirely on the organization's own GPU server"* | âœ… **Explicitly the production intent.** Pooling is *how* a real refinery would do it |
| NAS-backed model & artifact storage | *"running entirely on the organization's own"* infrastructure | âœ… Allowed. Nothing in the PS forbids shared storage |
| Quantization | *"use a smaller open weight model if 120B class hardware isn't available at the venue"* | âœ… Sanctioned by the PS itself |
| CPU for small tasks / GPU for large | *"multiple open weight models at once and automatically pick the right one for a given task based on what that task needs"* | âœ… This *is* the auto-selection requirement, extended to hardware |
| Fine-tuning on company manuals | *"ground itself in the organization's own manuals, SOPs and past correspondence through a local knowledge base connector"* | âš ï¸ Allowed and welcome, but the PS's **stated mechanism is a local KB connector**, not weight training. Fine-tuning is a bonus, never the load-bearing claim |
| Onboarding that creates roles | *"support multiple open weight models… New open weight models should be addable later without redesigning the system"* | ✅ Analogous and stronger: **roles as data, not code** |

### The four red lines

1. **ðŸ”´ The demo must still run on ONE workstation with a mid-range GPU.** That is
   criterion #1, verbatim. A pooled/clustered architecture is a *deployment*
   claim; the *demo* claim is single-node. If you cannot show one machine doing
   the full loop, you lose the criterion regardless of how good the design is.
   → Architecture: **one codebase, tiered profiles.** Demo on the single-node
   tier. Pooling/NAS appear on the "scale to MRPL production" slide *and* in the
   registry/config that is actually shipped.
2. **ðŸ”´ "No external calls are made at any point"** is absolute. This kills, for
   the demo: Groq/Gemini/OpenAI/Anthropic APIs, Sarvam's API, cloud vector DBs,
   browser/web-search tools, telemetry, licence phone-home, and clock/NTP-style
   network dependencies in the critical path. `ego-lite`, `build-ai-agents-free`
   and `OpenHarness`'s Claude/Codex backend all die on this line.
3. **ðŸŸ  Licence hygiene for a PSU deployment.** AGPL-3.0 (odysseus,
   agenticSeek) is viral and inappropriate inside a proprietary/government
   product; use Apache-2.0/MIT for the final
   (colibri, Edge0, OpenSandbox, CubeSandbox, OpenHarness, EverOS, Supermemory,
   ai-memory all qualify). Also verify **model** licences per-weights, not per
   repo.
4. **ðŸŸ  Demo data must stay public.** *"no proprietary data required."* Fine-tuning
   on real MRPL manuals is impossible for you — demo the **pipeline** on public
   proxy documents (CSB/NRC scans, open P&IDs, synthetic logs).

**On "it's not my problem if they don't have hardware":** architecturally you're
right — the PS's own clause concedes weak venue hardware, and the real deployment
target is an MRPL server. But you cannot skip the demo, because judges score what
runs in front of them. The correct resolution is not "run it on my PC"; it is:
**design for the server, demo on the smallest tier that works, and say that
explicitly.** That framing is itself a maturity signal — it is exactly how the
agenticSeek hardware table and the CPU-only guide above talk.

---

## 3. Honest assessment of your plan (what's right, what will bite)

**Right:**
- Small-model-for-small-task + big-model-for-big-task is the correct economic and
  the CPU/GPU split is defensible — but the PS's auto-selection criterion means
  routing must be **explicit and explainable**, which your existing cascade
  router already does.
- **Onboarding that creates roles is your best idea.** It converts a feature into
  a *product*: the customer defines their own workforce. Nothing in the
  competitor analyses (Dravix, SAGE, AIDUO, KRYNO, SOTARA, REFINE) does this.
- NAS/streaming for capacity is genuinely novel for this PS and directly
  addresses the "120B won't be at the venue" clause.

**What will bite (be ready for it):**
1. **"DeepSeek as the primary model" is not automatically open-weight or
   resident.** A 671B-class dense model cannot live on a mid-range GPU. Realistic
   heavy tiers: **DeepSeek-V4-Flash (284B MoE)** or **GLM-5.x (744B MoE)** served
   by colibri-style streaming for *batch* work, or a **32B-class reasoner** for
   interactive work. Say the tier, not the brand.
2. **Tiny models cannot plan.** agenticSeek's own table says 7B on 8 GB means
   "*planner agents will likely fail*". Therefore: **small models may never own
   the planning loop** — they do routing, classification, extraction, judging.
   Planning/verification is reserved for the mid/heavy tier.
3. **Interactive latency is the real constraint, not VRAM.** kimi-k3-in-c proves
   a 2.78T model *can* run on 8 GB — at **26.5 s/token**. Disk-streaming engines
   are for overnight batch (board decks, bulk scans), not for a judge watching a
   cursor. Put streaming work behind an explicit "async job" lane with a progress
   UI; never in the 7-minute live path.
4. **Fine-tuning cannot be your grounding story.** A QLoRA adapter trained on
   synthetic SOPs is a *nice-to-have*; the PS asks for a **local KB connector**
   with citations. Ship retrieval + skills first; demo the fine-tune *pipeline*
   (dataset builder → QLoRA → eval delta → registry entry) as a separate,
   clearly-labelled capability.
5. **"Predefine no roles" has a cost.** Judges need to see the system do the PS's
   exact task (scanned report → findings → Word approval note) in minutes. So:
   ship **three reference roles** (as *seed data*, not code) that the onboarding
   flow can clone/adapt — otherwise your first demo run depends on the judge
   waiting for a 20-minute onboarding conversation.

---

## 4. Target architecture: four tiers, one codebase

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
│ T3 · MRPL PRODUCTION (slideware + shipped config)                        │
â”‚   GPU pool (vLLM/SGLang + Ray, or K8s device plugin)                     â”‚
│   NAS: model store · artifact store · audit store · KB snapshots         │
│   Capacity lane: colibri/Edge0-style streaming MoE (744B–2.8T) for       │
â”‚                  overnight batch only                                    â”‚
â”œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¤
│ T2 · SINGLE ON-PREM SERVER (the "one GPU server" the PS names)           │
│   1 × 24 GB GPU: mid reasoner resident + vision + embeddings             │
â”‚   DeepSeek-V4-Flash / GLM-Flash (streamed) as the async heavy lane       â”‚
â”œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¤
??? T1 ?? SINGLE WORKSTATION, MID-RANGE GPU  ??? ??? THE DEMO TIER (criterion #1) ???
│   6–8 GB: fast lane resident, code/vision swapped on demand              │
â”œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¤
│ T0 · CPU-ONLY FALLBACK (venue insurance)                                 │
│   ≤4B models, batch-only, honest degraded-mode banner                    │
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
        â–² every tier runs the SAME control plane â–¼
  Router (capacity-aware) · Agent loop · Tool registry · Skill/Role compiler
  Sandbox · Memory · Audit chain · Egress witness · Registry (models + roles)
```

### 4.1 Capacity-aware router (the control plane)

Extends the existing L0→L1→L2 cascade with a **fourth dimension: where the work
runs**. Decision = (task class) × (model capability) × (**placement**).

| Stage | Question | Output |
|---|---|---|
| L0 rules | Attachment/verb signal? | task class |
| L1 classifier | Keyword/embedding score | task class + confidence |
| L2 judge | Ambiguous? ask the tiny model | task class |
| **L3 placement** | Does a model with this capability fit the *current* free VRAM / queue / node? | `{node, model, quant, ctx, lane}` |
| L4 policy | Is this role allowed to use this model/tool, and is it interactive or async? | allow / downgrade / queue |

The **interactive vs async** split is the single most important design decision:
- **Interactive lane** (judge-facing): resident small/mid models only. Budget: first token < 5 s.
- **Async lane** (overnight batch): streaming frontier MoE from NAS; progress UI; resumable.

**The two-stage doctrine (added 2026-09-20):** *no stage ever chooses from more
than ~8 options.* Coarse, cheap shortlisting (L0 rules, BM25, per-role tool
lists) always precedes model judgment. This is why the tool registry stays at 5
families, why role lists are scoped per designation, and why the T3 story
(hundreds of roles) works: BM25 shortlists, the model picks from the shortlist.
It is also why the guard-before-tool gate (§6) is deterministic policy first and
model judgment only as escalation. Borrowed shape from decision-systems
literature (the "System One" pattern: a model supplies typed, calibrated fuzzy
judgments; code owns thresholds, permissions and side effects) — re-implemented
locally, never via a cloud decision API such as TypeSafe's Jev, which would
violate the zero-egress red line.

### 4.2 Why pooling + NAS is a legitimate architecture, not a gimmick

Three real mechanisms, in increasing order of PSU credibility:
1. **Streaming / memory hierarchy** (colibri, Edge0): model lives on NAS/SSD,
   experts fault into RAM/VRAM per token. Evidence: 744B on 25 GB RAM; 35B-A3B at
   **15-20 tok/s with 2.9 GiB peak**; 2.78T on 8.24 GB RSS. Trade: disk
   throughput and page-cache warmth dominate.
2. **Serving pool** (vLLM/SGLang + Ray, or llama.cpp RPC): aggregate several GPUs
   across machines for one logical endpoint. Trade: network latency; needs Linux.
3. **Queue + scheduler**: a job queue that pins each task to the node with the
   capability, VRAM headroom and priority. This is what makes 1 and 2 usable by
   humans, and it is cheap to build.

**Correction from earlier draft:** `sarvamai/sarvam-30b` and `sarvamai/sarvam-105b` are now **real, downloadable, Apache-2.0** (verified 2026-09-20). The earlier claim that "Sarvam has no open weights" was wrong. These are the IndiaAI Mission sovereign models ? see ?4.3.2.

| Slot | T1 (6–8 GB, demo) | T2 (24 GB) | T3 (pool) | Why |
|---|---|---|---|---|
| Fast lane / router judge | **`Qwen3-4B-Instruct-2507`** (`qwen3:4b-instruct`, ~3 GB Q4; natively non-thinking, strict JSON/tool calls) | **Qwen3.8-27B** (native VLM) | same | routing must be sub-second; **DECISION 2026-09-21: Qwen3-4B-Instruct chosen over Qwen3.5-4B** — the L2 judge lives on reliable strict-JSON, and Qwen3.5's hybrid thinking mode is a failure mode we don't need at the venue. Registry is the source of truth |
| Mid reasoner / planner | Qwen3-30B-A3B or R1-distill-14B (swapped) | **Gemma-4-26B-A4B** (~15 GB Q4, MoE) or Qwen3.8-27B resident | pooled 32B | planning needs real reasoning — agenticSeek says <14B fails; Gemma-4 licence is Apache-2.0 but not pure OSI — legal check before registry entry |
| Code | `qwen2.5-coder:7b` (ctx ≤8K) | Coder 14–32B | pooled | verify in sandbox |
| Vision / OCR-doc | **`Qwen3-VL-4B-instruct`** (3.3 GB Q4; `2B-instruct` = 1.9 GB is the 4 GB fallback) | `qwen3-vl:8b`+ | `qwen3-vl:32b` | P&IDs, handwriting, scans; 256K ctx. Qwen3-VL supersedes 2.5-VL |
| OCR specialist | **`PaddleOCR-VL-1.6`** (0.9B, 0.94 GB GGUF — exists on official repo) | same | same | single-model OCR+layout+tables+handwriting; **CPU/llama.cpp speed NOT yet validated — validate before T0 depends on it; fallback = Qwen3-VL-4B as sole OCR**; see §4.3.3 |
| Heavy async | — | **Sarvam-30B** (Apache-2.0, Q4 ≈ 19.6 GB, needs 24 GB + short ctx) via llama.cpp sidecar | **DeepSeek-V4.1-Flash** (MIT, 552B, vision + tool calling, 510 GB fp16) or **DeepSeek-V4-Flash** / **Sarvam-105B** streamed | board decks, bulk scans. *All verified downloadable (2026-09-20); see §4.3.1–4.3.2* |
| Tiny router (optional) | **Gemma-4-E2B** (2.3B eff., ~2.6 GB Q4) — near-zero-latency L0 classification | — | — | native function calling; candidate only — evaluate before adopting |
| Embeddings | **Qwen3-Embedding-0.6B** (CPU) | Qwen3-Embedding-0.6B GPU | GPU | multilingual incl. Indic; replaces bge-m3 |
| Indic ASR/TTS (optional) | faster-whisper small / AI4Bharat | medium | larger | only if you claim an Indic lane — **on-prem weights only** |

### 4.3.1 HuggingFace audit (2026-09-20) ? verified licenses, sizes, and GGUF availability

Verified via the HuggingFace API on this date. Every row is a confirmed, downloadable, licensed model. Any model not listed here is **not** approved for the registry until its license is checked per-weights.

| Slot | Model (HF ID) | License | Size | GGUF? | Notes |
|---|---|---|---|---|---|
| Fast lane / router judge | `Qwen/Qwen3-4B-Instruct-2507` | Apache-2.0 | ~3 GB Q4 | yes, official + unsloth | **DECISION 2026-09-21: this is the fast lane** (natively non-thinking; stricter JSON/tool calls). `Qwen/Qwen3.5-4B` (hybrid thinking, ~2.5 GB Q4) evaluated and **rejected for the demo** — thinking/non-thinking chat-template flags are one more failure mode on judge day; reconsider post-SIH |
| Mid reasoner / planner | `deepseek-ai/DeepSeek-R1-Distill-Qwen-14B` | **MIT** | ~14 GB Q4 | yes, unsloth + bartowski | DeepSeek reasoning on Qwen base; the "DeepSeek primary" you asked for |
| Code | `Qwen/Qwen2.5-Coder-7B-Instruct` | Apache-2.0 | ~4.7 GB Q4 | yes, official | verify in sandbox |
| Vision / OCR-doc | `Qwen/Qwen3-VL-4B-Instruct` | Apache-2.0 | ~3.3 GB Q4 | yes, Qwen official + unsloth | 256K ctx; demo-tier vision lane |
| OCR specialist | `PaddlePaddle/PaddleOCR-VL-1.6` | **Apache-2.0** | **0.94 GB GGUF** (exists on official repo — verified) | yes, official GGUF | 0.9B; OCR/layout/tables/formulas/handwriting; **CPU/llama.cpp speed unvalidated — validate before the T0 tier depends on it; official serving stack is vLLM + CUDA 12.6; fallback = Qwen3-VL-4B as sole OCR** |
| Heavy async (T2/T3) | `deepseek-ai/DeepSeek-V4.1-Flash` | **MIT** | **510.3 GB** fp16 (552B) | via colibri | 482K downloads; MoE **with vision + tool calling** — the preferred NAS-streamed exhibit; V4-Flash (159.6 GB) is the lighter alternative |
| T2 reasoner candidates | `google/gemma-4-26b-a4b` · `Qwen/Qwen3.8-27B` | Apache-2.0 · Apache-2.0 | 51.6 GB / 55.6 GB fp16 (~15 GB / ~16 GB Q4) | GGUF community | Gemma-4: 26B MoE, ~4B active; Qwen3.8-27B: native VLM, 7.4M downloads — both fit T2 (24 GB) |
| Tiny router (optional) | `google/gemma-4-E2B` | Apache-2.0 | 10.3 GB fp16 (~2.6 GB Q4) | GGUF community | 2.3B effective; native function calling; L0/L1 latency candidate |
| T0 CPU fast lane (optional) | `microsoft/Phi-4-mini-instruct` | **MIT** | 7.7 GB fp16 (~2.2 GB Q4) | yes | 3.8B; cleanest PSU licence for the CPU-only degraded mode |
| Embeddings | `Qwen/Qwen3-Embedding-0.6B` | Apache-2.0 | ~1.2 GB | N/A (CPU) | 8.6M downloads; multilingual incl. Indic |
| Indic ASR | `ai4bharat/indicconformer_stt_hi_hybrid_ctc_rnnt_large` | MIT | ~0.6 GB | yes | per-language; Hindi covered |
| Indic translation | `ai4bharat/indictrans2-en-indic-dist-200M` | MIT | ~0.8 GB | yes | 200M distilled; CPU-fast |
| Indic TTS | `ai4bharat/IndicF5` | MIT | ~0.5 GB | yes | voice cloning |

**Avoid:** `Qwen/Qwen2.5-VL-3B-Instruct` (no license tag), `Qwen/Qwen3.8-Flash-Next` ("other" license ? check before use), `ai4bharat/Airavata` (llama2 license ? restricted use), `sarvamai/sarvam-translate` (GPL-3.0 ? viral).

**Correction from earlier draft:** `sarvamai/sarvam-30b` and `sarvamai/sarvam-105b` are now **real, downloadable, Apache-2.0** (verified 2026-09-20). The earlier claim that "Sarvam has no open weights" was wrong. These are the IndiaAI Mission sovereign models ? see ?4.3.2.

**Correction from consultant report:** the claim that `DeepSeek-V4-Flash` and `Qwen3.6` are "speculative or pre-release" is **wrong**. Both are real, downloadable, licensed (MIT), and heavily downloaded (V4-Flash: 1.6M downloads, 159.6 GB fp16 checkpoint). See table above.

**Re-verification 2026-09-21** (HF + Ollama library + r/LocalLLaMA + Ollama issue tracker):
- `PaddlePaddle/PaddleOCR-VL-1.6-GGUF` confirmed live: Apache-2.0, 936 MB total (GGUF + mmproj vision encoder), 131K ctx, llama.cpp architecture `paddleocr`. Community Ollama tag exists (`MedAIBase/PaddleOCR-VL:0.9b`, 14.5K pulls) but there is **no official Ollama tag** — we stage via `ollama create` from the official HF GGUF (see `docker/offline-bundle.md`).
- **Community risk note (Ollama issue #13976, reddit threads):** llama.cpp support for the `paddleocr` arch is new — strict structured prompts are required (hallucination/looping reported with loose prompts), and CPU speed is unvalidated. Mitigation already planned: validate on the demo tier this week (IMPLEMENTATION_PLAN 1.1), rehearsed fallback = `qwen3-vl:4b-instruct` as sole OCR. This risk does **not** change the pick — it changes the test plan.
- Code lane re-verified: `Qwen2.5-Coder-7B-Instruct` remains the best ≤8 GB coder in 2026 (HumanEval 88.4% pass@1, Apache-2.0). No change.
- Embeddings re-verified: `Qwen3-Embedding-0.6B` over bge-m3 (32K vs 8K ctx, Apache-2.0, MTEB-multilingual-leading family; EmbeddingGemma-308M is the phone-tier alternative, bge-m3 only wins if we later want one-model hybrid dense+sparse+ColBERT retrieval — roadmap, not demo). No change.
- Registry updated to match this audit: `paddleocr-vl:0.9b` (new `ocr` capability) and `qwen3-embedding:0.6b` added; duplicate `qwen3:4b` disabled (saves ~3 GB on the venue SSD).

### 4.3.2 Sarvam open weights ? the IndiaAI storyline (verified 2026-09-20)

Sarvam has shipped open weights. `sarvamai/sarvam-30b` (304K downloads, Apache-2.0) and `sarvamai/sarvam-105b` (17K downloads, Apache-2.0) are on Hugging Face with GGUF quantizations. These are the IndiaAI Mission sovereign models ? built end-to-end in India, Indic-language focused, and licensed for PSU deployment.

**Deck line:** "Our workbench is model-agnostic. Tomorrow MRPL can drop in India's own sovereign model ? Sarvam-30B or Sarvam-105B ? by adding one line to the registry. Indian weights, Indian machine, no cloud. That is what 'add a model without redesign' means in practice."

**Caveat:** Sarvam-30B at Q4 needs ~16-20 GB ? it fits T2 (24 GB), not the 6-8 GB demo tier. Sarvam-105B needs ~55 GB Q4 ? it fits T3 (pooled/streamed), not T1/T2. Do not claim it runs on the demo laptop.

### 4.3.3 OCR lane simplified (verified 2026-09-20)

The field has converged on single vision-language OCR models that beat the old multi-engine pipeline. **PaddleOCR-VL-1.6** (0.9B, Apache-2.0, 0.94 GB GGUF) handles printed text, handwriting, tables, stamps, and formulas in one model. It runs on CPU or a small GPU.

**Before (over-engineered):** Tesseract + PaddleOCR + Surya + cross-check ? three engines, complex disagreement logic, dependency bloat.

**After (one model):** PaddleOCR-VL-1.6 as primary. Qwen3-VL-4B-Instruct as fallback for specific scans. ILLEGIBLE honesty rule preserved ? now "low confidence ? ILLEGIBLE."

**Action:** Replace `ocr_vision.py` internals with PaddleOCR-VL. Remove Tesseract/Surya from requirements. The "dual-method verification" idea from the original docs is obsolete ? the VLM **is** the OCR now.

### 4.3.4 Why-not-Open-WebUI answer (verified 2026-09-20)

Open WebUI is the closest general-purpose sovereign stack. It has official offline/air-gapped deployment docs, an enterprise tier, RBAC, tools, functions, and pipelines. It markets itself as "built to run entirely offline." A judge asking "why not Open WebUI?" is the most likely cross-examination question.

**The honest answer:** Open WebUI is a chat console with RAG. It does not produce signable deliverables (Word/Excel/PPT), does not compile org-owned roles from SOPs, does not prove egress per-process, and does not gate autonomy. It is a tool for people who already know how to talk to an LLM. We are a workbench for people who do not.

**What we do that Open WebUI does not:**
- Role/Skill Compiler (onboarding ? compiled, evaluated, versioned role bundles)
- Deliverable generation (docx/pptx/xlsx with templates and verification)
- Evidentiary sovereignty (hash-chained audit + per-process witness + integrity certificate)
- Autonomy gates (L1?L2?L3 ladder with verifier-earned promotion)
- Refusal + citation enforcement as defaults, not prompt suggestions

**Say it with the demo as proof, not the slide.**

**Rule:** the demo tier must satisfy every acceptance criterion without the async
lane. If a criterion only works on T3, it is not demonstrated.

---

## 5. The differentiator: Onboarding → Role/Skill Compiler

Instead of shipping fixed agents, the product **compiles an organisation's own
roles** from its own documents. This is your best answer to "why not use
odysseus/Dify/Open WebUI?".

### 5.1 Onboarding inputs (a guided, resumable wizard)

1. **Org map** — departments, designations, approval hierarchy (from the persona
   table: unit heads, section officers, PRO, engineers, IT, procurement).
2. **Document corpus** — SOPs, manuals, circulars, past approval notes, past
   correspondence, templates.
3. **Constraints** — what each role may read/write, which tools it may call,
   which actions require human sign-off, retention/redaction rules.
4. **Interview** — the compiler *asks* the human: "who signs this?", "what makes
   a note acceptable?", "what must never be guessed?".

### 5.2 Output: versioned role bundles (data, not code)

Follow the Anthropic skill format (frontmatter + body + progressive disclosure),
extended with governance fields:

```yaml
role: maintenance-approval-drafter        # folder name = role id
version: 1.3.0
description: Draft SOP-cited approval notes from inspection findings. Use when
  a scanned inspection report must become a signable note.
owner: Unit Head, Mechanical Maintenance   # human accountable
tools_allowed: [kb_search, ocr_vision, extract_findings, gen_approval_note, fs_read]
tools_denied:  [exec_sandbox, fs_write_outside_outputs]
models: {prefer: mid_reasoner, fallback: fast_lane, forbid: [tiny]}
citations: required            # every claim carries [source, page]
refusal_policy: strict         # if not in KB → refuse, never guess
escalation: human_sign_required_before_send
output_template: templates/approval_note.docx
evals: evals/maintenance-approval-drafter.jsonl   # from skill-creator loop
```

**Roles also carry a `workstation.yaml` (added 2026-09-20)** — the layout half of the
bundle: home title, quick actions, upload kinds, aside panels, artifact types, task-board
defaults, plan-gate behaviour. Layout can never widen permissions: the guard-before-tool
gate reads `role.yaml` only. Three major seed roles ship in `sovereign-workbench/roles/`
(approval drafter · inspection & drawing reviewer · internal tools engineer); the full
user-facing flow — first-run onboarding, hardware-aware model provisioning, workstations,
the task board, and the plan → approve → act loop — is specified in
`ONBOARDING_AND_WORKSTATIONS.md`.

### 5.3 The compile → eval → approve loop

1. **Draft** — compiler proposes the role from corpus + interview.
2. **Test** — auto-generate test prompts from the corpus; run the role; capture
   outputs.
3. **Human review** — a review page (skill-creator's `eval-viewer` pattern) where
   the domain user marks each output accept/reject with a reason.
4. **Iterate** — compiler revises the skill; a **grader** subagent scores
   assertions; a **comparator** does blind A/B between versions.
5. **Freeze & register** — the role bundle is versioned and signed; the registry
   now lists models *and* roles. Adding a role = dropping a folder. **No code
   change** — the same trick that satisfies "new models addable without redesign".

**Demo value:** onboard "Maintenance Approval Drafter" live in ~3 minutes from a
seed SOP + two past notes, then run the PS's exact task with it. That is a
capability no competitor video showed.

---

## 6. Loop governance (what "AI harness" should mean here)

Borrowed from loop-engineering, implemented on our own loop:

| Concept | Our implementation |
|---|---|
| Design the loop, not the prompt | Loop spec per role: objective, allowed tools, step budget, stop conditions, verifier |
| `STATE.md` | Human-readable run state on disk (resumable, auditable) — survives crashes mid-demo |
| **L1 → L2 → L3 autonomy gate** | L1 *report-only* (draft, no writes) → L2 *assisted* (writes to `outputs/`, human signs) → L3 *unattended* (only after the verifier has been right for a week) |
| Loop budget | Max steps, max tokens, max wall-clock, max tool calls **per role** — enforced, not advisory |
| Verifier before autonomy | Independent check (schema/assertion/grader model) that must pass before a loop is allowed to L2/L3 |
| Loop audit | Every iteration logged to the hash-chained audit log with the reason for each stop |
| **Guard-before-tool gate** | Deterministic `policy_check(role, tool, args)` runs between "the model wants this tool" and "the tool runs": role tool denials, filesystem write-root confinement, L1 autonomy → human-sign flag. Blocked actions never crash the loop — they become an observation the agent must route around — and every allow AND block is logged with role id + version. Enforced in code, not prompted |
| Failure modes first-class | Explicit loop-failure taxonomy: no-progress, tool-thrash, citation-miss, hallucinated-citation, budget-exhausted |

This turns "we built an agent" into "we built a **governed** agent", which is what
a PSU evaluator actually needs to approve deployment.

---

## 7. Technology stack specification (justified)

```yaml
MODELS:
  Primary_Reasoning:
    Name: [Qwen3.6-35B-A3B (demo/T1-T2), DeepSeek-V4-Flash 284B MoE (async/T2-T3),
           Qwen3:14B-class reasoner (interactive/T1-T2)]
    Quantization: [Q4_K_M / MXFP4-class 4-bit; keep packed, never dequantize]
    Hardware_Target: [T1: 6-8GB swapped on demand | T2: 24GB resident |
                      T3: streamed from NAS, 25GB+ RAM & 12+ cores]
    Use_Cases: [multi-step planning, verification, drafting, engineering reasoning]
    Justification: The PS's "120B won't be at the venue" clause sanctions smaller
      models; the ladder keeps one code path across tiers. Streaming (colibri/
      Edge0) makes frontier MoE feasible on-prem but is restricted to the ASYNC
      lane (evidence: 26.5 s/token for a 2.78T model, ~15-18 tok/s for 35B-A3B)
    License_Check: verify per-weights (prefer Apache-2.0/MIT); never ship AGPL-3.0

  Specialized_Workers:
    Vision: {Model: Qwen3-VL-4B/8B-Instruct, Tasks: [OCR fallback, P&ID reading, handwriting,
             stamped/scanned report pages]}
    Fast_Routing: {Model: Qwen3-4B-Instruct (qwen3:4b-instruct), Tasks: [task classification,
                   L2 judge, extraction, summarisation of short text]}
    Code_Execution: {Model: Qwen2.5/3-Coder 7B-32B, Tasks: [internal tools,
                    pandas/engineering scripts, tests]}
    OCR_Specialist: {Model: PaddleOCR-VL-1.6, Notes: [0.9B single model for OCR, layout,
                     tables, formulas, handwriting; CPU-capable]}
    Embeddings: {Model: Qwen3-Embedding-0.6B, Notes: [multilingual incl. Indic; CPU-capable so
                 it never fights the chat model for VRAM]}
    Indic_Speech_Optional: {Model: faster-whisper / AI4Bharat IndicConformer,
                            Constraint: on-prem weights only}
    NOT_USED: [any cloud API (Groq/Gemini/OpenAI/Anthropic/Sarvam-API) — violates
               "no external calls at any point"]

  Fine_Tuning_Strategy:
    Base_models: [Qwen3-4B (fast lane), Qwen2.5-Coder-7B (code), VL-3B (vision)]
    Onboarding_data: [public SOP proxies, CSB/NRC inspection reports, synthetic
                      approval notes built from a public template]  # no MRPL data
    Method: [QLoRA 4-bit, r=16..32, adapter-only; full FT explicitly out of scope]
    Deliverable: [dataset builder -> adapter -> eval delta -> registry entry]
    Honesty_rule: fine-tuning is a SEPARATE, clearly-labelled capability; the
      grounding requirement is met by the local KB connector + skills + citations

INFERENCE_ENGINE:
  Backend: [llama.cpp/Ollama — single-node T0/T1; vLLM or SGLang — T2/T3 serving;
            colibri or Edge0 — NAS-streamed async lane]
  Justification: Ollama wins on one workstation (CPU fallback automatic, model
    swap handled, zero config at a venue with no internet). vLLM/SGLang are the
    throughput answer once there is a real server. colibri/Edge0 are the only
    credible ways to touch 744B-2.8T on-prem without a datacentre.
  Rejected: [TGI, Triton, TensorRT-LLM — more setup, no PS-criterion gain;
             any hosted inference endpoint — disqualifying]

AGENTIC_ORCHESTRATION:
  Framework: [own ReAct loop (kept), governed by loop-engineering concepts]
  Tool_Registry: [fs_read, fs_write(outputs/ only), exec_sandbox, run_tests,
    kb_search, ocr_vision/extract_findings, pdf_ingest, gen_docs(docx/pptx/xlsx),
    calc, memory_read/write]
  Planning_Method: [role-scoped plan templates + ReAct; verifier-gated]
  Skills: [Anthropic SKILL.md format, extended with governance fields]
  Reference_only: [OpenHarness (patterns), LangGraph/CrewAI (edu only)]
  Rejected: [OpenHarness ohmo runtime — needs Claude/Codex cloud subscription]

KNOWLEDGE_BASE:
  Curated_Layer: [Google Open Knowledge Format (OKF, v0.1, Jun 2026) — one concept
    per markdown file + YAML frontmatter, index.md progressive disclosure; holds
    metric rules, templates, runbooks, schemas; deterministic file reads, git-
    versioned, inside the hash-chained audit; convention-level adoption only
    (spec is v0.1 — not a runtime dependency)]
  Raw_Layer:
    Vector_DB: [Qdrant (default) | LanceDB/SQLite (laptop tier)]
    Retrieval: [hybrid BM25 + dense + reranker; citations mandatory: source + page]
    Embedding_Model: [Qwen3-Embedding-0.6B, local]
  Routing_Policy: [curated questions -> OKF index first (deterministic, always-
    current); raw evidence -> hybrid retrieval; kb_search stays the fallback lane.
    Pair, never replace: OKF alone loses long-tail queries over uncurated corpora;
    RAG alone re-retrieves stale/duplicated facts with no currency metadata]
  Why: [chunking destroys currency/structure metadata no reranker can recover;
    curation does not scale to the long tail — the two layers cover disjoint
    failure modes (local n=7 benchmark: RAG 2/7, OKF 3/7, hybrid 4/7 correct)]
  Chunking_Strategy: [structure-aware for SOPs/manuals (clause-level with heading
    paths); table-aware for inspection sheets; page-aware for scans so page
    numbers survive into citations]
  Memory_Layer: [PRIMARY: EverOS (Apache-2.0, Markdown source-of-truth, auditable)
    | ALT: ai-memory (MIT, airgapped-install + local embeddings + SSO docs)
    | ALT: Supermemory (MIT, runs against local Ollama)]

MULTIMODAL_PIPELINE:
  OCR: [PaddleOCR-VL-1.6 primary (0.9B, single model); Qwen3-VL-4B as fallback]
  Vision_Language: [Qwen3-VL-4B/8B-Instruct]
  Preprocessing: [PDF -> per-page raster (PyMuPDF) -> deskew/enhance ->
    PaddleOCR-VL-1.6; VLM fallback for stubborn scans; low confidence -> ILLEGIBLE]
  Honesty: [unreadable fields emit "ILLEGIBLE" — never guessed]

SANDBOX:
  Demo_Tier: [OpenSandbox on Docker — Apache-2.0, laptop-friendly, MCP + SDKs]
  Production_Tier: [CubeSandbox — KVM microVM + eBPF CubeVS + CubeEgress L7
    audited egress gateway; E2B-compatible]
  Isolation_Level: [T1: container, --network none, mem/cpu/pids caps.
    T2/T3: microVM. Egress default-deny with LOG at every tier]
  Verification: [generated code must ship its own tests; run_tests must PASS
    before the loop may return "final"; failure -> one repair iteration]

DOCUMENT_GENERATION:
  Word_Excel: [python-docx, openpyxl (live formulas)]
  PPT: [python-pptx, org-template driven]
  PDF_Calc: [LibreOffice headless for PDF export (offline); sympy for step-shown math]
  Verification: [schema check on the data model + reopen-and-diff the artefact
    (paragraph/table/sheet counts, key field presence) before handover]

NETWORK_ISOLATION_PROOF:
  Monitor: [Falco (eBPF, per-process connect() alerts) preferred; Zeek conn.log
            as the flow-witness alternative; CubeEgress L7 audit at T2/T3]
  Topology: [Docker internal:true network; only a loopback-bound edge proxy published]
  Firewall: [default-deny + LOG with a greppable marker; dmesg witness on stage]
  Logging: [SHA-256 hash-chained append-only audit (prev_hash in each record) +
            a UI "Verify chain" button that turns RED on tampering]
  Stage_demo: [radar green from t=0; trigger a deliberate egress attempt; red
    per-process event appears; then verify the audit chain live]

DEPLOYMENT:
  Containerization: [Docker Compose (T1 demo) -> Kubernetes (T3 pool)]
  Hardware_Abstraction: [4 tier profiles selected by config/registry, not code;
    CPU-only degraded mode always available]
  Storage: [NAS mount for model store, KB snapshots, artifact store, audit store;
    streaming engines read weights directly from NAS with a local hot cache]
  Offline_Bundle: [docker save images + model tarballs + vendored wheels +
    pre-seeded KB + sample docs on one SSD; install with zero internet]
```

### Rejected-by-design (and why)

| Rejected | Reason |
|---|---|
| Any cloud LLM or hosted memory | Violates the absolute zero-egress criterion |
| Browser/web automation (ego-lite) | Requires egress; irrelevant to refinery docs |
| odysseus / agenticSeek as components | AGPL-3.0 viral licence; using them = building nothing |
| OpenHarness ohmo as runtime | Depends on a Claude/Codex subscription (cloud) |
| vLLM/SGLang on the demo tier | No PS criterion gained; big setup cost on a laptop |
| Distributed inference as the *demo* | Criterion #1 is a single-workstation demo |

---

## 8. Build phases (aligned to the seven-phase structure)

Each phase lists its **PS criterion** and its **exit proof**. Phase 0 is the only
irreversible one: sovereignty is the foundation, not a feature.

| Phase | Content | PS criterion served | Exit proof |
|---|---|---|---|
| **0 · Core infrastructure** | Egress default-deny topology + firewall LOG; hash-chained audit; model **and role** registry; inference engine per tier; health/registry APIs | "no external calls at any point" | A deliberate egress attempt produces a red per-process event **and** an audit record; `Verify chain` returns green, and RED after a manual edit |
| **1 · Agentic loop** | Governed ReAct loop (budgets, stop conditions, verifier gate); tool registry; capacity-aware router L0–L4; `STATE.md` checkpointing | "act like an agent… plan, call local tools, iterate" | One multi-step task runs to completion with a visible step trace; budget exhaustion and tool-thrash are handled, not crashed |
| **2 · Multimodal pipeline** | PDF→page raster→PaddleOCR-VL-1.6 (single model) + VLM fallback→structured findings with page citations; P&ID + handwriting paths; low-confidence fields → ILLEGIBLE | "scanned PDFs, handwritten notes, drawings, photographs" | A multi-page public scanned report yields a findings table with per-page citations and explicit `ILLEGIBLE` markers |
| **3 · Knowledge grounding** | Hybrid retrieval + mandatory citations + refusal policy; memory layer (Markdown source-of-truth); **Role/Skill Compiler + eval loop**; fine-tune pipeline as a labelled extra | "ground itself in the organization's own manuals… through a local knowledge base connector" | An off-KB question triggers a refusal, an on-KB question cites `[source, page]`; a new role is compiled, evaluated, approved and used **without code changes** |
| **4 · Document generation** | docx/pptx/xlsx generators from org templates; step-shown calculations; artifact verification | "real deliverables… approval notes, PPT/Word/Excel, working code, calculations with steps shown" | The PS's headline artefact — a signed-ready Word approval note citing an SOP clause — is produced and re-opened for verification |
| **5 · Demo scenarios** | Three reference roles seeded; the four scripted demo flows; async-lane showcase (NAS-streamed heavy model) as a separate, labelled beat | "model auto selection across at least two task types" + end-to-end agentic + coding-in-sandbox + multimodal | All four flows run twice consecutively at the demo tier, unattended, inside one 7-minute script |
| **6 · Hardening & venue** | Offline bundle on SSD; CPU-only degraded mode; failure drills (model missing → reroute; agent loop → MAX_STEPS; Docker absent → declared dev mode); backup recording; eval numbers | criterion #1 (deployable on one workstation) | Restore-from-SSD rehearsed on a clean machine; 7-minute script completes at the demo tier **and** in CPU-only mode |

### What is *demoed* vs what is *claimed* (never blur this)

| Demoed live, on one workstation | Claimed on a slide, with config shipped |
|---|---|
| Router auto-selection with visible reasons, across ≥3 task classes | GPU pooling / multi-node serving at MRPL scale |
| Scanned report → findings → **Word approval note** | NAS-streamed 744B–2.8T async lane (overnight batch) |
| Coding task written, run and **verified** in a sandbox | CubeSandbox microVM + CubeEgress L7 auditing |
| Image/P&ID understanding with disagreement flagging | Fine-tune pipeline at corpus scale |
| Live egress witness + hash-chained audit verification | Multi-tenant RBAC, SSO/LDAP, retention policy |
| Role compiled from SOPs during onboarding | Hundreds of roles across departments |

Judges reward this split. Blurring it — claiming pooled inference is running when
it is not — is how teams lose on the "show me it running" question, which is the
single most common jury ask.

---

## 9. Open risks (ranked)

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| 1 | **Demoing nothing that runs** — the T3/T2 story is beautiful but criterion #1 is a running single-box demo | **critical** | Freeze the demo tier first; everything else is config + slides. If no GPU is available at all, borrow one for the finale or run the CPU-only profile with an honest degraded-mode banner |
| 2 | **Budget/latency blow-up from streaming engines in an interactive path** | high | Streaming lives only in the async lane; interactive lane is resident models only |
| 3 | **Tiny-model planning failure** (agenticSeek: 7B/8 GB → planner agents fail) | high | Small models never own planning or verification; L4 policy forbids it |
| 4 | **Role compiler produces plausible-but-wrong roles** | medium | Verifier gate + human approve step + evals per role (skill-creator loop) — a role cannot reach L2/L3 without passing |
| 5 | **Licence contamination** (AGPL, non-commercial model weights) | medium | Apache-2.0/MIT for all code; per-weights licence review before any model enters the registry |
| 6 | **Scope explosion** — 20 links, 6 phases, 3 tiers, fine-tuning, pooling, roles | high | The "Rejected-by-design" and demo/claim tables are the scope contract. Anything not in the demo column is a slide |
| 7 | **Sarvam/Indic lane** | low | **RESOLVED (2026-09-20):** Sarvam open weights now exist (30B/105B, Apache-2.0, GGUF) — keep as T2/T3 registry candidate + IndiaAI deck storyline; never claim it runs on the demo laptop; Ollama has no Sarvam entry so it needs a llama.cpp sidecar |

---

## 10. Recommended next three actions

1. **Freeze the demo tier and the four demo flows** (Phase 5 content) before
   writing any T2/T3 code. Everything else is then configuration.
2. **Build the Role Compiler spec into a real file format** (role bundle YAML +
   eval file), because it is the differentiator and it is cheap: it is data,
   not infrastructure.
3. **Stand up Phase 0 sovereignty independently** (topology + firewall LOG +
   hash-chained audit + verify button). It is the one subsystem that must be
   provable on day one and cannot be retrofitted convincingly.
