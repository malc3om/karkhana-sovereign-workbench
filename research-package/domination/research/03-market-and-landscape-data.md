# 03 — Market & Landscape Data (quantified, dated)

**Rule:** every number carries a source + access date. Where analysts disagree (definitional differences), the **range is shown** rather than a single figure. All figures retrieved **2026-09-21**. Numbers are analyst projections, not audited facts — treat as directional.

## 1. Sovereign-AI / on-prem AI infrastructure market

| Metric | Value | Source | Accessed |
|---|---|---|---|
| Sovereign AI infrastructure market | **USD 24.8B (2026) → USD 301.6B (2040), CAGR 19.54%** | rootsanalysis.com | 2026-09-21 |
| Sovereign AI infrastructure market (2nd estimate) | **USD 19.20B (2026)** | precedenceresearch.com (citing Zoting) | 2026-09-21 |
| Sovereign cloud market | **USD 143.3B (2026) → USD 648.9B (2033)** ($117.5B in 2025) | grandviewresearch.com | 2026-09-21 |
| Sovereign AI market | **CAGR 20.2% (2026–2035) → ~USD 258.7B by 2035**; segment includes on-premises deployment | market.us | 2026-09-21 |
| AI infrastructure market (broader) | **USD 112.67B (2025) → USD 936.60B (2035)** | snsinsider.com | 2026-09-21 |

**Range to quote on a slide:** the "sovereign AI" market is **~USD 19–25B in 2026**, growing at **~20% CAGR**; sovereign *cloud* is far larger (~USD 140B+) because it includes all national cloud capacity. **Caveat:** definitions vary wildly — always name the analyst and the definition.

## 2. Intelligent Document Processing (IDP) / Document AI market

| Metric | Value | Source | Accessed |
|---|---|---|---|
| IDP market | **USD 13.33B (2026) → USD 88.91B (2034), CAGR 26.8%** | fortunebusinessinsights.com | 2026-09-21 |
| IDP market (2nd) | **USD 3.9B (2026) → USD 29.7B (2033), CAGR 33.8%** ($3.0B 2025) | grandviewresearch.com | 2026-09-21 |
| IDP market (3rd) | **USD 4.3B (2026) → USD 32.9B (2033), CAGR 33.7%** | persistencemarketresearch.com | 2026-09-21 |
| IDP market (4th) | **USD 4B (2026) → USD 12.37B (2030), CAGR 32.6%** | thebusinessresearchcompany.com | 2026-09-21 |
| Document AI market | **USD 17.51B (2026) → USD 35.34B (2031), CAGR 15.1%** | marketsandmarkets.com | 2026-09-21 |

**Range to quote:** IDP is **~USD 3.9–13.3B in 2026**, growing **~27–34% CAGR** — extremely definition-sensitive (some include "Document AI", some don't). **Takeaway:** the document-understanding segment is growing faster than the sovereign-AI segment, and it is exactly where PS 26117's deliverables live.

## 3. Model & tooling technology signals (2025–2026)

| Signal | Value / fact | Source | Accessed |
|---|---|---|---|
| Qwen3-Embedding-0.6B | ~8.6M downloads; multilingual incl. Indic; Apache-2.0 | ARCHITECTURE §4.3 (HF API audit 2026-09-20) | 2026-09-20 |
| PaddleOCR-VL-1.6 | 0.9B, SOTA 96.33 on OmniDocBench v1.6; Apache-2.0; 0.94 GB GGUF | ARCHITECTURE §4.3.3 (arXiv 2606.03264 quote) | 2026-09-20 |
| Qwen3.8-27B | 7.4M downloads; native VLM; Apache-2.0 | ARCHITECTURE §4.3.1 | 2026-09-20 |
| DeepSeek-V4.1-Flash | 482K downloads; MIT; 552B MoE with vision + tool calling | ARCHITECTURE §4.3.1 | 2026-09-20 |
| Sarvam-30B / 105B | Apache-2.0 open weights; GGUF available; no official Ollama entry | ARCHITECTURE §4.3.2 | 2026-09-20 |
| Steam laptop-GPU share (Aug 2026) | 4060L 3.63%, 5060L 2.50%, 3060L 1.76%, 4050L 1.66%, 4070L 0.91%, 3050-6G 0.67% | IMPLEMENTATION_PLAN (Steam HW survey) | 2026-09-20 |
| 16 GB system RAM | most common config (41.2%, Steam Aug 2026) | IMPLEMENTATION_PLAN | 2026-09-20 |

> **Source-quality caveat:** the model-tech rows above are quoted from the project's own `ARCHITECTURE.md` HF audit (2026-09-20), which itself cites HuggingFace. Re-pull these directly from HF before putting them on a slide.

## 4. Named players & categories (competitive landscape — quantified where possible)

| Category | Named players | Relevance to PS 26117 |
|---|---|---|
| **Sovereign / on-prem AI platforms (global)** | HPE Sovereign AI Factory, IBM watsonx.gov, Red Hat OpenShift AI, NVIDIA AI Enterprise, Microsoft Azure Government | Adjacent; enterprise/cloud-scale, not a single-laptop workbench |
| **India sovereign AI** | Sarvam AI (open weights + services), BharatGen, Ola Krutrim, Bhashini/CoRover, IndiaAI Mission | Policy tailwind + potential model supply; none is a PS-26117-style workbench |
| **Self-hosted AI workspaces (OSS)** | Open WebUI, Dify, odysseus, Onyx, PrivateGPT, AnythingLLM, LM Studio | Nearest "why not just install X?" competitors; chat/RAG-centric; AGPL in two cases |
| **Document AI / IDP vendors** | (broad market above) | Overlap on OCR/extraction; none produce a governed, air-gapped, role-compiling workbench |
| **The 11 SIH competitor videos** | Tech Byte, CoreOne, REFINE, Dravix.AI, SAGE, AIDUO, AIRGAP, KRYPTO, Sovara, Cortex/Raptor, INFINOVA | Direct field for this PS (see `../competitors/`) |

## 5. What the numbers imply for PS 26117

1. **The regulatory/sovereignty tailwind is real and large** (~USD 19–25B sovereign-AI; ~USD 140B+ sovereign cloud in 2026), and India-specific (DPDP, IndiaAI) adds procurement pull.
2. **The deliverable segment (IDP/Document AI) is the fastest-growing slice (~27–34% CAGR)** — which is precisely what the workbench produces (approval notes, registers, decks).
3. **The hardware field is 6–8 GB laptops**, so a design that runs on them (T1/T0) is not a compromise — it is the market.
4. **Open-weight adoption is mainstream** (millions of downloads for the models we pick), so there is no scarcity argument for cloud.

**Gaps:** no credible India-specific "on-prem industrial AI workbench" market-size figure was found in this run; the numbers above are global. Any India-only TAM claim must be marked `[UNVERIFIED]` until a dedicated source is found.
