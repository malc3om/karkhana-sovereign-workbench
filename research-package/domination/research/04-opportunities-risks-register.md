# 04 — Opportunities, Challenges, Risks & Limitations Register

**Register convention:** each row has **Likelihood** (H/M/L), **Impact** (H/M/L), an **owner-level mitigation/response**, and a **Hackathon-blocker** flag (Y/N). Items are drawn from the project's own risk tables (`IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md §9`, `REQUIREMENTS.md R1–R15`) plus the competitor teardown. Where a row depends on an external number, it is marked `[UNVERIFIED]` until a dated source exists (see `02-source-validation-ledger.csv`).

## A. Opportunities

| # | Opportunity | Likelihood | Impact | Response | Blocker |
|---|---|---|---|---|---|
| O1 | **Role Foundry is unclaimed** across all 11 competitors — a genuine white space | H | H | Lead the pitch with it; ship compile→eval→approve→use | N |
| O2 | **Evidentiary sovereignty** can beat asserted badges (only REFINE proves it; only via CLI) | H | H | Ship the full evidence package + cable-pull + chain verify | N |
| O3 | **Real deliverables (`.docx`/`.xlsx`/`.pptx`) + hash-chained audit** in one box is unique in the field | M | H | Ship all three generators + provenance sidecar | N |
| O4 | **`ILLEGIBLE` honesty** beats agreement-scoring on safety semantics | M | H | Adopt agreement score **and** `ILLEGIBLE` (NEW-T2) | N |
| O5 | **IndiaAI / DPDP narrative** (Sarvam open weights, data residency) gives a policy tailwind | M | M | Deck storyline only; never claim the demo laptop runs them | N |
| O6 | **One codebase, tiered by config** answers the "120B won't be at the venue" clause elegantly | M | M | Document 4 tier profiles; demo on the smallest | N |

## B. Challenges

| # | Challenge | Likelihood | Impact | Response | Blocker |
|---|---|---|---|---|---|
| C1 | **Cold model-swap latency** on a 6 GB card (30–90 s/lane) can kill the "twice in 7 min" criterion | H | H | Pre-warm every lane; rehearse swap order; measure worst-case (G3) | **Y** |
| C2 | **PaddleOCR-VL CPU path unvalidated** but on the critical demo path | M | H | Validate this week; rehearse Qwen3-VL-4B as sole OCR (G4) | **Y** |
| C3 | **Egress proof is a single point of failure** (Falco needs Linux; venue OS may be Windows) | M | H | Bootable Ubuntu primary; firewall-LOG layer-2 rehearsed on the deploy OS (G5) | **Y** |
| C4 | **Disk/SSD** (17.6 GB free vs 20–40 GB bundle; guide says 100 GB) | H | H | Free ≥60 GB or attach the SSD; bundle restore rehearsal (G18) | **Y** |
| C5 | **PS wording rests on a third-party aggregator** | H | M | Re-verify on sih.gov.in/official PDF before the deck (G20/NEW-T5) | **Y** |
| C6 | **Registry file absent** (cited as source of truth) | H | M | Ship `registry.yaml`; reconcile docs (CONFLICT 1) | N |
| C7 | **Small models cannot plan** (agenticSeek: 7B/8 GB → planner fails) | M | H | Small models never own planning/verification; L4 policy forbidden | N |
| C8 | **Evals not built** — "numbers are real" criterion unmet | H | M | Build routing/extraction/latency eval; honesty header (G6) | N |
| C9 | **Framework freeze vs generic SIH advice** (many teams use LangGraph) | M | L | Justify: deterministic enforcement + one-box demo; the freeze is a feature | N |

## C. Risks (with owner + response)

| # | Risk | Type | Likelihood | Impact | Mitigation / response | Blocker |
|---|---|---|---|---|---|---|
| R1 | Demoing nothing that runs (the T3 story is beautiful; criterion #1 is a running box) | Technical | M | **Critical** | Freeze the demo tier first; everything else is config + slides | Y |
| R2 | Budget/latency blow-up from streaming engines in an interactive path | Technical | M | H | Streaming only in the async lane; interactive = resident models | N |
| R3 | Role compiler produces plausible-but-wrong roles | Technical | M | H | Verifier gate + human approve + per-role evals | N |
| R4 | Licence contamination (AGPL/non-commercial weights) | Legal/Compliance | M | H | Apache-2.0/MIT for code; per-weight licence review | N |
| R5 | Scope explosion (20 links, 6 phases, 3 tiers, fine-tuning, pooling, roles) | Delivery | H | H | The demo/claim tables are the scope contract | N |
| R6 | Landing page loads GSAP from a CDN (zero-egress defect) | Compliance | H | M | Vendor GSAP locally (NEW-T4) | N |
| R7 | Venue Wi-Fi dies / no internet; nothing pre-staged | Delivery | H | H | Everything on the SSD; demo needs zero internet | Y |
| R8 | Venue provides no computers/GPUs (confirmed by SIH FAQ guides) | Delivery | H | H | BYOD laptop (Profile A) + Profile F CPU-only rehearsal | Y |
| R9 | Model licence tags missing (e.g. Qwen2.5-VL-3B) | Legal | M | M | Only registry-approved, licence-tagged weights | N |
| R10 | Audit-chain writer changed carelessly (breaks immutability) | Technical/Governance | L | H | Chain writer is one of the four "never quietly changed" items | N |
| R11 | Judge latency perception (heavy lane 35 s vs rivals' 3 s) | Presentation | M | M | Never route a judge question to a cold lane; sub-5 s first token | N |
| R12 | Over-claiming roadmap items as running | Reputation | M | H | The "what we do NOT claim" disclosure, said proactively | N |

## D. Limitations (honest, by design)

| # | Limitation | Implication |
|---|---|---|
| L1 | **No model training** — our contribution is the workbench, not the weights | Fine — the PS asks for a workbench |
| L2 | Demo data must be **public** (no MRPL documents) | Show the pipeline on CSB/NRC scans, open P&IDs, synthetic logs |
| L3 | **Single-workstation demo** (pooling is roadmap) | Criterion #1 is one machine; say the tier explicitly |
| L4 | Not yet built: **evals, tiled OCR, double-read** | Mark ❌ in the matrix; propose NEW-T1/G6 |
| L5 | `sovereign-workbench/models/registry.yaml` **absent** from this workspace | CONFLICT 1 — reconcile before build |
| L6 | Official `sih.gov.in` PS listing **not retrieved** in this run | CONFLICT 2 — G20/NEW-T5 |
| L7 | Competitor internals (exact model/cloud/pricing) are **inference** where not on screen | Keep labelled inference; never state as fact |

## E. Blockers for the hackathon timeline (summary)

**Must close:** C1, C2, C3, C4, C5, R1, R7, R8 (see `../competitors/04-gap-to-task-map.md §D`).
**Strategic must-ship to win:** Role Foundry (G14), task board + back-office (G15).
