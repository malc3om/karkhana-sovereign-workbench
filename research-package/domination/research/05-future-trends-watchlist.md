# 05 — Future Trends Watchlist

**Purpose:** trends that matter to PS 26117, each with a **time horizon** (now / 1–2 years / 3–5 years), a **leading indicator** that would confirm it, and the **implication** for this problem statement. Analytic; where a numeric claim is used it must carry a source in `02-source-validation-ledger.csv`.

| # | Trend | Horizon | Leading indicator to monitor | Implication for PS 26117 |
|---|---|---|---|---|
| T1 | **Frontier-class capability at small sizes** (sub-10B models approaching previous-generation frontier) | Now → 1–2 y | A <10B model topping MMLU/GPQA/OmniDocBench for its class; new Qwen/Gemma/Phi releases | The on-prem argument strengthens every quarter; the T1 laptop tier keeps getting more capable — our tiered design ages well |
| T2 | **Single-VLM OCR convergence** (one model for text+layout+tables+handwriting) | Now | OmniDocBench SOTA shifting to ≤1B VL OCR models (e.g. PaddleOCR-VL) | Drop multi-engine OCR; keep one OCR model + a VLM fallback + `ILLEGIBLE` |
| T3 | **Sovereign-AI / data-residency mandates** (India DPDP Act, IndiaAI Mission; PSU procurement clauses) | Now → 1–2 y | PSU tenders requiring on-prem/air-gapped AI; IndiaAI model adoption | Direct tailwind: our whole thesis is the compliance answer; keep the IndiaAI (Sarvam) lane as a storyline |
| T4 | **Agentic reliability engineering** (governed loops, evals, verifiers) displacing "just prompt it" | Now → 2 y | Enterprise agent-eval standards; procurement asking for agent audit trails | Our governed loop (budgets, guard-before-tool, verifier gate) is already ahead; ship evals to prove it |
| T5 | **Egress attestation & confidential computing** (TDX/SEV/SGX attestation in on-prem stacks) | 1–3 y | PSU stacks adopting hardware attestation; "attested inference" features | Upgrade path from software witness → hardware-attested proof; keep the audit chain compatible |
| T6 | **Streaming MoE on consumer hardware** (colibri/Edge0-style SSD-streamed experts) | 1–2 y | Stable tok/s improvements at fixed RAM; CUDA-tier shipping | Makes the async frontier lane real for MRPL; keep it strictly async (latency-bound) |
| T7 | **Edge/NPU inference** (consumer NPUs >40 TOPS, unified memory) | 1–2 y | NPUs shipping in mainstream laptops; Ollama/NPU backends | Widens the T1 tier; may let OCR/VLM run without a dGPU |
| T8 | **Skills/tool standardisation** (MCP, Anthropic `SKILL.md` format) | Now → 1 y | MCP adoption in enterprise tools; SKILL.md ecosystems | Our role bundle format aligns with the skill spec — keep it portable and versioned |
| T9 | **Auditable "markdown-native" memory** (local-first memory runtimes) | Now → 1 y | Adoption of Markdown-as-source-of-truth memory (EverOS-class) | A PSU reviewer can read the memory — a governance win; adopt as the memory layer |
| T10 | **The multi-agent → governed-single-agent pendulum** | Now → 2 y | Enterprise deployments consolidating to fewer, governed agents | Validates "keep control in code; let the model supply only fuzzy judgments" — our thesis |
| T11 | **Model-licence tightening / per-weight licensing enforcement** | 1–3 y | More models moving to non-commercial or gated licences | Registry must verify **per-weights**, not per-repo; Apache-2.0/MIT preference is future-proofing |
| T12 | **"Prove-it" procurement** (agents must show evidence, not dashboards) | Now → 2 y | Buyers requiring tamper-evident logs + egress certificates | Our evidenced-sovereignty package becomes a procurement requirement, not a nicety |
| T13 | **Open Knowledge Format (OKF)** — Google Cloud, Jun 2026, v0.1: curated org knowledge as markdown + YAML frontmatter, one concept per file, linked graph, progressive disclosure (the "LLM wiki" pattern) | Now → 1 y | Google Cloud spec releases past v0.1; enterprise agent stacks shipping OKF bundles; OKF-aware tooling | Validates our two-lane KB: OKF-first for curated knowledge (deterministic, auditable, hash-chainable file reads) + hybrid retrieval for raw corpora; adopt as a format convention, not a runtime (freeze respected); pair, never replace — OKF alone loses long-tail retrieval |

## The three trends to actually bet on (for the deck)

1. **T3 + T12 (sovereignty + prove-it procurement):** the regulatory and procurement wind is behind the entire thesis.
2. **T1 + T2 (small frontier + single-VLM OCR):** the technical cost of the demo tier keeps falling.
3. **T4 + T10 (governed agents):** the market is moving toward exactly the discipline our design already encodes.

## Honesty note

Horizons are judgement-based, not measured. Each trend's **leading indicator** is the test — monitor it, and update this watchlist rather than asserting the trend as fact. Any quantified trend claim must be added to the source ledger with a dated URL before it reaches a slide.
