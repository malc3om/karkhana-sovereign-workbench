# domination/ — SIH 2026 PS 26117 Research & Strategy Package

**Problem statement:** SIH 26117 — *Sovereign On-Premise Agentic AI Workbench using Open-Weight Multimodal LLMs for Confidential Industrial Work* — **Mangalore Refinery and Petrochemicals Ltd (MRPL)**, Theme **Smart Automation**.
**Source:** <https://sihone.pages.dev/ps/26117> (third-party aggregator; **must be re-verified against sih.gov.in** — see CONFLICT 2).
**Purpose of this folder:** an **evidence-validated competitive-intelligence and gap-analysis package** that attacks and extends the existing project plan, plus the build/onboarding/architecture/strategy documentation the team asked for.
**Date built:** 2026-09-21 · **Language:** English.

---

## How to read this package (recommended order)

1. **`research/00-problem-statement-brief.md`** — what the PS actually asks (decode + criteria E1–E6 + design reqs D1–D6).
2. **`competitors/06-competitor-inventory.md`** → **`competitors/01-competitor-teardown.md`** → **`competitors/08-competitor-deep-dives.md`** — the 11 competitors, video by video.
3. **`competitors/07-competitor-feature-matrix.csv`** → **`competitors/03-synthesis-matrix.md`** — the matrix, meta-pattern, and how we lose/win.
4. **`competitors/04-gap-to-task-map.md`** — every weakness mapped to a task ID (with the **CONFLICTS** section).
5. **`competitors/02-landscape.md`** — the six landscape dimensions.
6. **`research/01-domain-research-report.md`** (six dimensions) → **`03-market-and-landscape-data.md`** → **`04-opportunities-risks-register.md`** → **`05-future-trends-watchlist.md`**.
7. **`validation/user-findings-validation.md`** — your own findings, graded.
8. **`build/`** — what to build (backend/frontend checklists), the tech stack, the onboarding guide, the product usage guide.
9. **`architecture/00-architecture-and-process-flows.md`** + **`architecture/diagrams/`** — every flow and every model lane.
10. **`strategy/`** — innovations, differentiation/moat, MVP/MMP/MOOT.
11. **`competitors/05-jury-QA-prep.md`** — the 12 jury questions and answers.
12. **`scorecard/final-grading.md`** — the final grade.

---

## File index (every artifact + status)

Legend: **DONE** = complete and self-consistent · **DONE\*** = complete but carries an open caveat (see §Caveats).

### research/
| File | Purpose | Status |
|---|---|---|
| `00-problem-statement-brief.md` | decoded PS 26117: definition, background, mandate, E1–E6 criteria, constraints, source ledger | DONE* |
| `01-domain-research-report.md` | the full **six-dimension** report | DONE |
| `02-source-validation-ledger.csv` | every load-bearing claim → source URL/type/date/confidence/contradiction (27 rows) | DONE* |
| `03-market-and-landscape-data.md` | market sizing, named players, funding/tech signals, dated | DONE |
| `04-opportunities-risks-register.md` | opportunities/challenges/risks/limitations with likelihood·impact·mitigation·blocker | DONE |
| `05-future-trends-watchlist.md` | trends with horizon + leading indicator + implication | DONE |

### competitors/
| File | Purpose | Status |
|---|---|---|
| `01-competitor-teardown.md` | per-video schema for **all 11** competitors (timestamped evidence, threat tiers) | DONE |
| `02-landscape.md` | the six landscape dimensions (a)–(f) | DONE* |
| `03-synthesis-matrix.md` | feature matrix incl. **US**, meta-pattern, top-5 loss scenarios, counter-positioning | DONE |
| `04-gap-to-task-map.md` | 22 gaps → task IDs + NEW-T1..T5 + **CONFLICTS** | DONE |
| `05-jury-qa-prep.md` | 12 likely questions + hard-edge answers + demo beats | DONE |
| `06-competitor-inventory.md` | one row per competitor (name, link/ID, stage, what was analysed) | DONE |
| `07-competitor-feature-matrix.csv` | capability-by-capability matrix (12 cols incl. US), timestamped cells | DONE |
| `08-competitor-deep-dives.md` | per-competitor product surface/workflow/tech/business model/strengths/gaps/learnings | DONE |

### build/
| File | Purpose | Status |
|---|---|---|
| `backend-build-checklist.md` | what to build in the backend, mapped to FR IDs + task IDs, with schema + back-office + error paths | DONE |
| `frontend-build-checklist.md` | what to build in the front end (tabs, panels, wizard, states, a11y) | DONE |
| `tech-stack.md` | the justified stack (models, engine, KB, sandbox, docs, isolation, deployment) | DONE |
| `product-usage-guide.md` | how to use the product, screen by screen | DONE |
| `onboarding-guide.md` | domain primer, glossary, entity/role map, setup, first tasks, day-by-day ramp | DONE* |

### architecture/
| File | Purpose | Status |
|---|---|---|
| `00-architecture-and-process-flows.md` | all system flows + a **process-flow diagram per model lane** (editable Mermaid source) | DONE |
| `diagrams/*.mmd` (16) | editable Mermaid source for every flow | DONE |
| `diagrams/*.png` (16) | rendered diagrams (mermaid-cli, 1500 px) | DONE |
| `diagrams/process-flows.html` | all diagrams rendered in one HTML page (offline shows source) | DONE |

### strategy/
| File | Purpose | Status |
|---|---|---|
| `innovations.md` | our innovation list (the 8 + 2 supporting + NEW-T1..T3) | DONE |
| `differentiation-and-moat.md` | how we're different + what is defensible vs copyable | DONE |
| `scope-mvp-mmp-moot.md` | **MOOT / MVP / MMP** scope tiers + roadmap + demo scope | DONE |

### validation/ · scorecard/
| File | Purpose | Status |
|---|---|---|
| `validation/user-findings-validation.md` | your findings, graded confirmed/partial/refuted | DONE |
| `scorecard/final-grading.md` | weighted rubric + grades (current 6.7/10; projected 8.5/10; package 9.1/10) | DONE |

---

## The 6 PS criteria (E1–E6) → where each is proven

| Criterion | Live proof we show | Where documented |
|---|---|---|
| E1 local single-workstation | app on one laptop, local Ollama, cable pulled | `build/backend-build-checklist.md`, `architecture/00…` §1 |
| E2 model auto-selection ≥2 types | Router card (task class · model · reason · lane) | `architecture/00…` §2/§8.1–8.2 |
| E3 scan→findings→Word | scan → findings → `.docx` approval note | `architecture/00…` §8.4–8.5 |
| E4 coding verified in a sandbox | code + tests PASS in the sandbox | `architecture/00…` §4 |
| E5 multimodal | P&ID/handwriting → OCR+VLM, `ILLEGIBLE` on low confidence | `architecture/00…` §8.4–8.5 |
| E6 proof of no external calls | kernel witness + firewall LOG + hash chain + drills | `architecture/00…` §7 |

---

## Caveats & open items (read before quoting anything)

1. **CONFLICT 1 — the model registry file is absent.** `sovereign-workbench/models/registry.yaml` is cited as the *non-overridable source of truth* (`IMPLEMENTATION_PLAN.md:308`, `ARCHITECTURE.md §4.3`) but does not exist in the delivered workspace. All model rows here mirror `ARCHITECTURE.md §4.3`. Ship the file or drop the claim.
2. **CONFLICT 2 — the PS page is a third-party aggregator.** `sihone.pages.dev` self-declares it is not affiliated with MoE/AICTE. All PS quotations rest on it; the official `sih.gov.in` listing was **not retrieved** in this run. Re-verify before the deck (NEW-T5 / G20).
3. **Subagent dispatch failed.** Four background research Agents were spawned and **all four failed** before returning output (context/token blow-up); the mainline completed the package solo. See `.cluster/domination-26117/plan.md`.
4. **Our solution is in design mode.** Per `IMPLEMENTATION_PLAN.md`, no code is being executed locally; the matrix marks our unbuilt items honestly (evals, tiling, double-read are **not built**).
5. **Competitor teams are labels from videos.** They are hackathon submissions with no public product pages; internal claims stay tagged *inference* unless shown on screen.
6. **Market numbers are analyst projections**, definition-sensitive; ranges are shown, not single figures.

## Consolidated CONFLICTS

All contradictions with existing project docs are listed in one place — **`competitors/04-gap-to-task-map.md §C`** (7 entries, incl. 2 already resolved upstream).

## Acceptance self-check

| Requirement | Where satisfied |
|---|---|
| Every competitor has a full per-video schema | `competitors/01-competitor-teardown.md` (11/11) |
| Every claim dated or `[UNVERIFIED]` | `research/02-source-validation-ledger.csv` + inline tags |
| Zero silent contradictions; one CONFLICTS section | `competitors/04-gap-to-task-map.md §C` |
| Matrix includes US, filled honestly | `competitors/03-synthesis-matrix.md`, `07-…csv` |
| No registry change without a CONFLICT entry | `competitors/04…` §C item 6 |
