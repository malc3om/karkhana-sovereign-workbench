# 02 — Landscape Analysis (six dimensions)

Exactly the six requested dimensions. Each section compares the field **to our choice** and ends with a verdict. Sources are dated; unsourced claims are `[UNVERIFIED]`.

---

## (a) Open-weight model landscape vs our registry picks

**Our picks** (from `ARCHITECTURE.md §4.3`; registry file itself is absent — CONFLICT 1): fast lane `Qwen3-4B-Instruct-2507`; code `Qwen2.5-Coder-7B`; vision `Qwen3-VL-4B`; OCR `PaddleOCR-VL-1.6` (0.9B); embeddings `Qwen3-Embedding-0.6B`; T2 reasoners `Gemma-4-26B-A4B` / `Qwen3.8-27B`; heavy async `DeepSeek-V4.1-Flash`; IndiaAI `Sarvam-30B/105B`; T0 CPU `Phi-4-mini` (MIT).

**Landscape.** The field has converged on the **Qwen family** for small-to-mid local work — confirmed by the competitor set (7/11 use Qwen2.5/Qwen3 via Ollama). Sub-10B models now deliver strong multimodal and coder behaviour; 2026 has seen aggressive releases (Qwen3.x, Gemma 4, Phi-4-mini, DeepSeek-V4.x, Sarvam-30B/105B). For OCR specifically, capability has moved into **single VL models** (PaddleOCR-VL, Qwen3-VL) away from Tesseract/Surya pipelines.

**Vs our picks.** Our choices are **size-appropriate and licence-clean** (Apache-2.0/MIT), matching the field. The most contestable picks: (i) fast lane — **Qwen3-4B-Instruct over Qwen3.5-4B** is a deliberate *reliability* decision (non-thinking → strict JSON), defensible; (ii) OCR — PaddleOCR-VL is SOTA but its **CPU path is unvalidated** (G4); a single-VLM alternative (Qwen3-VL-4B as sole OCR) is the rehearsed fallback; (iii) mid-reasoner — evaluate Gemma-4-26B-A4B vs Qwen3.8-27B at T2 before committing.

**Verdict: KEEP the picks.** Only change after a CONFLICT entry. The landscape confirms both the family choice and the *tiered* approach.

`[UNVERIFIED]` specific 2026 benchmark rankings beyond those in `ARCHITECTURE.md §4.3` — re-pull from HF/leaderboards before a slide.

---

## (b) Agent frameworks vs our custom orchestrator

**Our choice:** a **hand-rolled governed ReAct loop** + deterministic **guard-before-tool gate**; no framework migration (freeze: Ollama + hand-rolled loop).

**Landscape:** LangGraph (state machines/graphs — used by Dravix; recommended by the PS aggregator), CrewAI (role-based multi-agent), AutoGen/AG2 (conversational multi-agent), OpenAI Agents SDK, LlamaIndex Workflows, smolagents, Pydantic-AI (typed), Semantic Kernel, and plain ReAct.

| Framework | Fit for a zero-egress, single-box, explainable, deterministic design | Risk |
|---|---|---|
| LangGraph | Strong graphs/checkpointing; but adds a dependency and its "agent" is still model-driven | framework sprawl vs freeze; a graph ≠ enforcement |
| CrewAI / AutoGen | Multi-agent choreography; heavier, harder to audit deterministically | multi-agent nondeterminism; hard PSU story |
| Pydantic-AI / smolagents | Lightweight typed agents; good fit for strict-JSON tool calls | less mature ops story |
| Plain ReAct (ours) | Maximum control; enforcement in code; easiest to audit | you build what a framework gives you |

**Vs our choice.** Frameworks accelerate building but **do not provide the deterministic enforcement** the PS's sovereignty/governance story needs. Our thesis — *"keep control in code; let the model supply only fuzzy judgments"* — is best served by a hand-rolled loop with a deterministic gate. Dravix proves a framework *can* demo well, but also that its audit is a mutable event log.

**Verdict: KEEP the custom orchestrator**; adopt *concepts* (STATE.md, budgets, verifier gates, graph validation = NEW-T3), not runtimes.

---

## (c) Document/OCR pipeline options vs PaddleOCR-VL + Qwen3-VL cascade

**Our choice:** PDF→per-page raster (PyMuPDF) → **PaddleOCR-VL-1.6** primary → **Qwen3-VL-4B** fallback → structured findings with page citations; low confidence → `ILLEGIBLE`. Tesseract/Surya removed.

**Landscape:** multi-engine pipelines (Tesseract + PaddleOCR + Surya + cross-check) are now **obsolete** for our use case; single VL-OCR models (PaddleOCR-VL, Qwen3-VL, dots.ocr, olmOCR, MinerU, Docling, marker) dominate. Competitor evidence: REFINE still uses Tesseract-with-fallback and handles crumpled receipts well; **KRYPTO runs Tesseract AND Qwen-VL and computes a 96.8% agreement score** — the field's best multimodal idea.

**Vs our choice.** Our single-model-plus-fallback is the modern default and simpler than REFINE's cascade. KRYPTO's **agreement score** is a genuine improvement we lack: it turns two independent reads into a confidence signal. Our `ILLEGIBLE` adds *safety semantics* on top.

**Verdict: KEEP the cascade; ADD NEW-T2 (agreement score) and NEW-T1 (tiled OCR + double-read)**. The dual-read approach adds real value specifically on the *disagreement* cases, where a single read would guess.

`[UNVERIFIED]` dots.ocr / olmOCR / MinerU benchmark comparisons — not retrieved in this run.

---

## (d) Sovereignty / egress-proof approaches vs our witness + audit chain

**Our choice:** three layers (Docker `internal:true` topology · host firewall default-deny + LOG · per-process witness via Falco eBPF or Zeek `conn.log`) **plus** a SHA-256 hash-chained audit + a deliberate-egress drill + a verify button + an integrity certificate.

**Landscape (ranked by demoability on a laptop):**

| Technique | Strength | Demoable on a laptop | Notes |
|---|---|---|---|
| Disable Wi-Fi / unplug cable | Very high (binary proof) | Yes | REFINE's approach; undeniable but crude |
| Firewall default-deny + LOG | High | Yes (Linux) | greppable witness line |
| eBPF per-process (Falco/Tetragon/Cilium) | High, granular | Linux only (weaker on Windows) | our preferred layer |
| Network namespace / `internal:true` | High | Yes (Docker) | blocks by construction |
| Hash-chained tamper-evident audit | High (for records) | Yes | AIRGAP demos it; we extend with certificate |
| Hardware attestation (TDX/SEV/SGX) | Highest | No (roadmap) | the eventual PSU-grade upgrade |
| Confidential computing / attested inference | Highest | No | 3–5 y horizon (T5) |

**Vs our choice.** Our package is **the strongest software-only combination** and the only one that pairs proof with *real files*. The gap vs REFINE is **demo OS**: Falco needs Linux, so layer-2 (firewall LOG) must be rehearsed on the deploy OS (G5). The gap vs AIRGAP is only the *button* — we already plan the tamper drill (G9).

**Verdict: our chain is sound; harden layer-2 on Linux, ship the drill + certificate, and keep hardware attestation on the roadmap.**

---

## (e) Existing sovereign / on-prem AI products (incl. govt/PSU vendors)

| Product | Country | Type | On-prem/air-gap | Files? | Roles? | Audit? | Threat to us |
|---|---|---|---|---|---|---|---|
| **Open WebUI** | OSS | chat console + RAG + tools | yes (offline docs, enterprise tier) | ✗ | ✗ | basic | **ADJACENT (the "why not?" question)** |
| **Dify** | OSS | LLMOps/app builder | yes | partial | app-level | basic | ADJACENT |
| **odysseus** | OSS (AGPL) | self-hosted AI workspace | yes (docker) | partial | ✗ | basic | ADJACENT (AGPL → not a component) |
| **Onyx / PrivateGPT / AnythingLLM / LM Studio** | OSS | chat/RAG/desktop | yes | ✗ | ✗ | basic | ADJACENT |
| **Sarvam AI** | India | sovereign platform + open weights | yes | doc digitisation | ✗ | yes | **MODEL SUPPLIER / adjacent** |
| **BharatGen** | India | sovereign foundation models | research | ✗ | ✗ | — | adjacent |
| **Ola Krutrim** | India | models + cloud | partial | ✗ | ✗ | — | adjacent |
| **HPE Sovereign AI Factory** | US | infra appliance | yes (appliance) | ✗ | ✗ | enterprise | adjacent (infra, not a workbench) |
| **IBM watsonx.gov** | US | gov AI | yes (gov cloud) | partial | governance | yes | adjacent |
| **Red Hat OpenShift AI / NVIDIA AI Enterprise / Azure Government** | US | platform/infra | yes | ✗ | ✗ | yes | adjacent |
| **The 11 SIH competitors** | India | workbench prototypes | mixed | some | ✗ | some | **direct** |

**Read.** No listed commercial/OSS product does **all three** of: signable deliverables + org-owned role compilation + evidentiary sovereignty on one box. The nearest direct threats are the SIH prototypes (Dravix, KRYPTO, INFINOVA, AIRGAP), not the big vendors. The big vendors are *platforms*; we are a *workbench*.

**Verdict: the "why not Open WebUI/Dify/odysseus?" answer stands** — they are chat consoles with RAG; they don't emit signable files, compile roles, prove egress per-process, or gate autonomy.

`[UNVERIFIED]` pricing/business-model specifics for the commercial vendors — not retrieved.

---

## (f) What SIH judges historically reward in "Smart Automation"

**Evidence found:** SIH 2026 runs at scale (226 problem statements across ~30 organisations/18 themes; finale Dec 2026, 36-hour non-stop; teams of exactly 6 including ≥1 female) — reskilll/whereuelevate/firstvidya/codehuntersacademy (accessed 2026-09-21). SIH's public framing rewards **innovation + feasibility + impact + a working prototype**, with demo clarity decisive (PS firstvidya: readers prioritise "innovation + feasibility"; reddit winner advice: "explain what you're building, why it is needed"). The official judging rubric text was not retrieved.

**Implied priorities (from the field + PS language):**
1. **A running demo** of the exact PS scenarios (not slides) — the field's biggest differentiator (3 of 11 teams had no software and are non-contenders).
2. **Problem fidelity** — hits each Expected-Solution sentence.
3. **Novelty that is visible** — first INNOVATION weight; the PS aggregator's own card rates Innovation 4.6/5 for this PS.
4. **Feasibility on the venue's hardware** — hence "use a smaller open weight model".
5. **PPT/pitch clarity** — the idea slide still matters for the internal round.

**Verdict:** build to **demo clarity + problem fidelity + visible novelty**, exactly our MOOT+MVP scope. Trend toward "prove-it" evaluation (T12) favours evidentiary sovereignty.

`[UNVERIFIED]` SIH's exact published scoring weights — not retrieved; PS aggregator's 4.2/5 editorial score is not an official rubric.

---

## Landscape verdict (one line)

Our architecture is **at or ahead of the field on every dimension**, with two concrete additions worth making (agreement score NEW-T2, plan validator NEW-T3) and two hardenings (layer-2 witness on Linux G5, OCR CPU validation G4). Nothing here justifies changing a `registry.yaml` pick without a CONFLICT entry.
