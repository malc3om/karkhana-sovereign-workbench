# User Findings — Independent Validation

**Purpose:** restate every headline finding the user supplied (in the uploaded `analysis.txt` synthesis) and grade it **CONFIRMED / PARTIALLY CONFIRMED / REFUTED**, with the deciding evidence. Refuted items include the corrected version. Evidence basis: the same `analysis.txt` (the videos), the project docs, and public sources where available (see `../research/02-source-validation-ledger.csv`).

> **Method note:** the videos are the primary evidence; they are screen recordings and could not be independently published, so "CONFIRMED" here means *confirmed against the video evidence itself* (timestamps), not against a public product. Anything resting on a competitor's *internal* claim stays tagged inference in the teardown.

## A. Findings the user supplied

| # | User finding (restated) | Verdict | Deciding evidence | Corrected version (if needed) |
|---|---|---|---|---|
| U1 | The material contains **10–11 competitor videos** | **CONFIRMED** | `analysis.txt` contains exactly **11** video teardowns (Videos 1–11) | — |
| U2 | **Meta-pattern:** everyone uses **Qwen2.5-family + Ollama + RAG + "air-gapped" branding** | **PARTIALLY CONFIRMED** | True for 7 of 11 live teams (Qwen2.5-3B/8B/14B, Qwen2.5-Coder/VL). **Exceptions:** KRYPTO/INFINOVA use Qwen3; Raptor uses Qwen3:1.7B; Sovara/AIDUO name Node/Express + Chroma. | Say "**Qwen family (2.5 and 3), Ollama, RAG, air-gap branding**" — not only 2.5. |
| U3 | **White space #1: nobody has a Role Foundry (SOP→role)** | **CONFIRMED** | No competitor compiles an org-owned versioned role; INFINOVA compiles a **one-off DAG** (distinct). | Keep, but add the nuance that INFINOVA's compiler is *adjacent* — the differentiator is "org-owned, reusable, versioned", not "a compiler exists". |
| U4 | **White space #2: nobody engineers `ILLEGIBLE` honesty on damaged scans** | **CONFIRMED** | KRYPTO scores OCR-vs-VLM agreement (96.8%) but still guesses on disagreement; no team emits an `ILLEGIBLE` token. | Keep; note KRYPTO is the nearest miss and the honest framing is "agreement is evidence; `ILLEGIBLE` is safety". |
| U5 | **White space #3: nobody has a tamper-evident hash-chained audit + real files** | **PARTIALLY CONFIRMED** | AIRGAP **does** show a live SHA-256 tamper simulation (so "nobody has tamper-evidence" is false); but no competitor combines **hash-chained audit + real files + sandbox**. | Correct to: "**nobody unites all three**" — AIRGAP has the chain but no files; Dravix/KRYPTO have files but mutable/standard logs. |
| U6 | **Threat ranking:** Dravix & KRYPTO = CRITICAL; INFINOVA = CRITICAL; AIRGAP & REFINE = HIGH | **CONFIRMED (with a nuance)** | Video evidence supports all five. Nuance: Dravix is **CRITICAL** but shows a **curated/zero-latency** run (possible scripted prototype); KRYPTO's E4/E6 are only 🟡. | Keep tiers; add the confidence caveats (Dravix scripted-feel; KRYPTO sandbox/egress claimed). |
| U7 | **SAGE = mockup; AIDUO & Sovara = slides-only** (non-runners) | **CONFIRMED** | SAGE is an AI-generated concept video with hallucinated gibberish UI text; AIDUO and Sovara are slide decks. | — |
| U8 | The **"Agent Workflow" drawer, "Simulate Tamper", "Developer Inspect", dual OCR agreement score, `ollama ps` proof** are worth adopting | **CONFIRMED** | All five appear in the videos with timestamps and are net-new demo beats for us. | Fold into `../strategy/innovations.md` (NEW-T1..T3 + demo beats). |
| U9 | **Our solution is the "BENCHMARK SOLUTION"** (as the analysis matrix labels it) | **REFUTED (as stated)** | Our project is in **design mode** ("no code is being executed on local machines for now" — `IMPLEMENTATION_PLAN.md`); registry file absent; Role Foundry, evals, tiling, double-read **not built**. Competitor leadership is *observed*; ours is *specified*. | Correct to: "**Our design is the intended benchmark; the running `BENCHMARK` claim is aspirational** until the demo tier runs the 6 criteria twice." Carried as CONFLICT 1 in `04-gap-to-task-map.md`. |
| U10 | **Top-5 loss scenarios** (aesthetics, agreement-score, tamper-sim, systems bias, latency/RBAC) | **CONFIRMED** | Each maps to a specific competitor beat (Dravix 9.8, KRYPTO 96.8%, AIRGAP tamper, REFINE CLI, INFINOVA RBAC). | Added a 6th (latency on a cold heavy lane). |
| U11 | **Counter-positioning lines** (mutable logs, hardcoded roles, static badges, vaporware) | **CONFIRMED** | Each is supported by the videos and is safe (does not name teams). | Tightened to avoid over-claiming "nobody has tamper-evidence" (see U5). |
| U12 | Implied: **"there is a single meta-stack"** (Ollama + Qwen + FastAPI + PyMuPDF/Tesseract/OpenPyXL) | **PARTIALLY CONFIRMED** | True for the Python teams; **Raptor & Sovara** use Node/Express; **INFINOVA** adds a JSON-DSL compiler; KRYPTO adds an agreement scorer. | Say "the Python majority converge on that stack; two teams are Node-based." |

## B. What the user did **not** cover (added by this package)

| Added | Where |
|---|---|
| A per-cell **evidence matrix with timestamps** | `../competitors/07-competitor-feature-matrix.csv` |
| **Confidence tags** (confirmed/probable/unverified) per competitor claim | `../competitors/01-competitor-teardown.md` |
| Six **landscape dimensions** beyond the video set | `../competitors/02-landscape.md` |
| **Gap-to-task map** with CONFLICTS | `../competitors/04-gap-to-task-map.md` |
| **Jury Q&A prep** incl. "why not Open WebUI" | `../competitors/05-jury-QA-prep.md` |
| Onboarding, build checklists, tech stack, flows, MVP/MMP/MOOT, grading | `../build/`, `../architecture/`, `../strategy/`, `../scorecard/` |

## C. Validation verdict summary

- **Confirmed:** 7 findings (U1, U3, U4, U6, U7, U8, U10, U11 → counted within).
- **Partially confirmed:** 3 findings (U2, U5, U12) — all corrected above.
- **Refuted:** 1 finding (U9 — the unqualified "BENCHMARK" label), corrected to "intended benchmark, unproven until it runs".
- **Net:** the user's competitive read is **accurate and well-calibrated**; the only material correction is the honesty about *our own* maturity, which this package enforces throughout.
