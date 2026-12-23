# 04 — Gap-to-Task Map (every weakness → a task ID + a "done when")

**Rule:** every weakness found in OUR plan maps to an existing `IMPLEMENTATION_PLAN.md` task ID, or is proposed as a **new numbered task** with a "done when" criterion. Nothing recommends changing a `registry.yaml` decision without a CONFLICT entry.

Evidence for the "our plan" weaknesses: `PS26117_AUDIT_REPORT.md` (2026-09-20), `IMPLEMENTATION_PLAN.md`, `ARCHITECTURE.md`, `REQUIREMENTS.md`, and the competitor teardown in this package.

> **Status note:** the audit report was written against an **earlier revision**; two of its highest-priority items are already fixed in the current `IMPLEMENTATION_PLAN.md` (team size → line 282 reads "6-member … min. 1 female"; release gate → line 46 reads "6 GB profile is the release gate"). Those are marked **RESOLVED** below. The rest are open.

## A. Gap-to-task table

| # | Gap / weakness in our plan | Source | Existing task ID | or NEW task | "done when" | Hackathon blocker? |
|---|---|---|---|---|---|---|
| G1 | Team size was 4 (SIH requires exactly 6, ≥1 female) | PS26117_AUDIT_REPORT §3.1 / IMPLEMENTATION_PLAN:282 | 5.4 | **RESOLVED** — current file already says 6 | 6 named members, ≥1 female assigned across 4 workstreams | was blocker; now closed |
| G2 | Release-gate contradiction (8 GB vs own 6 GB) | AUDIT §3.2 / IMPLEMENTATION_PLAN:46 | 0.1–0.7 | **RESOLVED** — file now says 6 GB | all tests pass at `VRAM_BUDGET=6` | was blocker; now closed |
| G3 | Cold model-swap latency (30–90 s/lane) can kill the "twice in 7 min" criterion | AUDIT §3.10 | 4.3, 4.5 | add to **5.2** demo-script budget | worst-case swap timeline measured and pre-warm order rehearsed; 7-min script passes twice | YES |
| G4 | PaddleOCR-VL-1.6 CPU/GGUF speed unvalidated but on the critical demo path | AUDIT §3.5 / IMPLEMENTATION_PLAN:295 | **1.1** | (extend) | CPU path measured on the demo tier, or rehearsed fallback = Qwen3-VL-4B as sole OCR | YES |
| G5 | Falco/single-point dependency for the sovereignty proof; demo OS = Windows | AUDIT §3.11 | **2.3**, 4.2 | (extend) | firewall-LOG layer-2 rehearsed on the actual deploy OS; bootable Ubuntu is primary | YES |
| G6 | Evaluations (routing, extraction, latency) not built | AUDIT; REQUIREMENTS NFR-EVAL | **1.5.5**, **2.4** | (extend) | `eval/report.md` reproducible by a judge, with the honesty header | no (but a jury magnet) |
| G7 | Tiled high-res OCR and double-read verification are **NOT built** | this package (honest matrix) | — | **NEW-T1**: tiled OCR + double-read verifier | a dense P&ID yields per-tile findings with a second independent read and a disagreement flag | no |
| G8 | KPI/evidence **agreement-score** beat is missing (KRYPTO shows 96.8%) | 08-deep-dives §8 | — | **NEW-T2**: cross-model agreement score card | OCR-vs-VLM agreement % shown per scan; disagreement routes to `ILLEGIBLE` | no (demo win) |
| G9 | **Tamper-sim button** not built (AIRGAP wins the security narrative) | 01-teardown Video 7 | **2.1** | (extend 2.1 with `POST /api/audit/tamper-drill`) | clicking it turns a row red; restore returns green; audited | no (demo win) |
| G10 | **Validate Graph / Simulate Pre-Run** pre-flight not built (INFINOVA) | 01-teardown Video 11 | — | **NEW-T3**: pre-flight plan validator | plan shows a validated acyclic graph + a simulated critical path before execution | no |
| G11 | **RBAC-rejected approval** demo beat not built (INFINOVA) | 01-teardown Video 11 | FR-ADM / **1.5.2** | (extend 1.5.2) | an operator account is blocked at the approval gate; supervisor sign-off recorded in the chain | no |
| G12 | `.pptx` deliverable not built though the PS names PPT | PS D4; ARCHITECTURE §7 | Phase 4 | (extend Phase 4) | one session emits `.docx` + `.xlsx` + `.pptx` | no |
| G13 | First-run wizard / hardware detection / provisioning not built | ONBOARDING §1–2 | 1.5.x, 3/5 | (already planned) | a stranger completes Day-0 + first task from the onboarding guide alone | no |
| G14 | Role Foundry not built (our #1 differentiator) | PRODUCT §2, ARCHITECTURE §5 | **FR-ROLE**, ONBOARDING §6 | (already planned) | compile → eval → approve → use a role from an SOP with no code | no (but the pitch hinges on it) |
| G15 | Task board + back-office (storage/admin/audit) not built | ONBOARDING §4; REQUIREMENTS §22 | FR-TASK, FR-ADM | (already planned) | every flow has schema + admin view + immutable audit (see backend checklist §J) | no |
| G16 | `frontend/` landing page loads GSAP from a CDN (zero-egress defect) | REQUIREMENTS:372,379,608 (FR-LAND-1, R6) | — | **NEW-T4**: vendor GSAP locally | landing page loads zero external assets | no |
| G17 | KB page numbers do not survive PDF ingest (breaks citations) | AUDIT §3; REQUIREMENTS FR-KB-3/R2 | **3.3** | (extend) | a citation resolves to the exact page in the source PDF | no |
| G18 | Bundle size (20–40 GB) vs 17.6 GB free disk on the dev box | AUDIT §3.9 / USER_GUIDE:46,63 | 0.0b, 4.1 | (extend) | device with ≥60 GB free or SSD attached; bundle restore rehearsed on a clean machine | YES |
| G19 | Borrowed/stale numbers still in docs (kimi-k3, Edge0, Steam table) | AUDIT §3.3–3.4/3.7 | 5.1 | (extend) | every number on the deck re-sourced; stale ones replaced or dropped | no |
| G20 | PS wording rests on a third-party aggregator | AUDIT §3.12 | 5.1 | **NEW-T5**: official-source re-verification | PS text confirmed against `sih.gov.in`/official PDF; aggregator caveat removed | YES (submission integrity) |
| G21 | Heavy-lane latency can make us look slow vs 7B rivals | 03-synthesis §C | 4.3, 5.2 | (extend) | no judge-facing question routes to a cold lane; worst-case < 5 s first token | no |
| G22 | "One generic `blocked` card" may be too coarse for a governance story | 01-teardown Video 4/11 | 1.5.2 | (extend) | blocked events carry role id + version + reason, rendered as a red card | no |

## B. Proposed NEW tasks (numbered, with done-when)

- **NEW-T1 — Tiled OCR + double-read verifier.** Slice dense scans into tiles, run OCR/VLM per tile, then a second independent read; flag disagreement. *Done when:* a dense P&ID produces per-tile findings with a disagreement flag and no silent merges.
- **NEW-T2 — Cross-model agreement-score card.** OCR vs VLM agreement %, shown per scan; below-threshold → `ILLEGIBLE`. *Done when:* the badge renders a real % and routes low-agreement fields to `ILLEGIBLE`.
- **NEW-T3 — Pre-flight plan validator.** Validate acyclic graph + simulate critical path before execution. *Done when:* an invalid plan is blocked pre-run and a valid one shows a simulated path.
- **NEW-T4 — Vendor GSAP locally.** *Done when:* the landing page loads zero external assets (grep for `http` in `frontend/` returns only local paths).
- **NEW-T5 — Official PS re-verification.** *Done when:* the PS text is confirmed against `sih.gov.in`/official PDF and the aggregator caveat is removed from the deck.

## C. CONFLICTS (no silent contradictions with existing docs)

1. **CONFLICT: `sovereign-workbench/models/registry.yaml` is cited as the non-overridable source of truth (`IMPLEMENTATION_PLAN.md:308`, `ARCHITECTURE.md §4.3`) but the file is ABSENT from the workspace.** This package therefore mirrors `ARCHITECTURE.md §4.3` for all model rows. *Resolution required:* ship the registry file, or remove the "source of truth" claim.
2. **CONFLICT: the official problem-statement page is a third-party aggregator.** `IMPLEMENTATION_PLAN.md` already flags that `sihone.pages.dev` is unaffiliated; this package's `00-problem-statement-brief.md` inherits that caveat and cannot close it. *Resolution:* NEW-T5.
3. **CONFLICT: `frontend/` loads GSAP from a CDN** (`REQUIREMENTS.md:372,379,608`, FR-LAND-1/R6) while red line C1 (`REQUIREMENTS.md:58`) forbids "no CDN". The doc is honest about it; the artefact is not yet compliant. *Resolution:* NEW-T4.
4. **CONFLICT (resolved upstream):** `PS26117_AUDIT_REPORT.md §3.1` says the plan staffs **4 people**; the current `IMPLEMENTATION_PLAN.md:282` says **6**. The audit is stale on this point — noted, not re-raised.
5. **CONFLICT (resolved upstream):** `PS26117_AUDIT_REPORT.md §3.2` says the release gate is **8 GB**; `IMPLEMENTATION_PLAN.md:46` now says **6 GB**. Stale audit point.
6. **CONFLICT: our Qwen3.5-4B rejection** (`ARCHITECTURE.md:206/222`, decision 2026-09-21) is a deliberate registry decision. **Nothing in this package recommends changing it**; where NEW-T2 (agreement scoring) or NEW-T1 (tiling) touch the vision/OCR lanes, no registry change is implied. Any future change must add its own CONFLICT entry.
7. **CONFLICT: CPU-only tier depends on `PaddleOCR-VL-1.6`** whose CPU speed `IMPLEMENTATION_PLAN.md:295` marks **unvalidated**, while the T0 profile lists it as the OCR lane. This is a documented internal tension, not a correction — G4 resolves it by test.

## D. Blocker summary for the hackathon timeline

**True blockers (must close before the finale):** G3 (cold-swap latency), G4 (PaddleOCR CPU), G5 (witness on the real OS), G18 (disk/SSD), G20 (official PS source).
**High-value, non-blocking (close if time):** G6/G7/G8/G9/G10/G11/G12/G16/G19.
**Differentiator, must ship to win:** G14 (Role Foundry), G15 (task board + back-office).
