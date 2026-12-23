# Differentiation & Moat (how we are different)

**Purpose:** a defensible answer to "why you and not them?", plus an honest read of what is *copyable* (feature) vs *defensible* (moat). Evidence: the 11-competitor teardown (`../competitors/01-competitor-teardown.md`) and our docs.

## A. The differentiation table

| Dimension | What the field does (from the 11 videos) | What WE do | Copyable? | Verdict |
|---|---|---|---|---|
| **Roles / agents** | Hardcoded roles or dropdowns (Dravix, KRYPTO, AIRGAP); one-off DAG compiler (INFINOVA) | **Role Foundry**: SOPs + interview → versioned, org-owned role bundles (data) | Hard — needs a compiler + eval loop + governance | **MOAT** |
| **Sovereignty** | Badges (most); Wi-Fi-off CLI (REFINE); UI socket panel (Dravix) | **3 layers + hash-chained audit + deliberate-failure button + integrity certificate** | Medium — each piece is copyable, the *evidence package* is not | **MOAT (eroding)** |
| **Deliverables** | Chat text (1,2); SQL (3); `.docx`/`.xlsx` (4,8,10); JSON (11) | **`.docx` + `.xlsx` + `.pptx` from one session, with a provenance sidecar** | Easy for docx/xlsx; pptx + provenance harder | feature |
| **Model selection** | Static/rule-based/one real router | **Capacity-aware L0–L4 router** with explainable reason + calibrated confidence | Medium | feature (edge: placement) |
| **Honesty** | Refusal (1,7); agreement score (8) | **`ILLEGIBLE`-first + agreement + refusal + not-grounded banner** | Medium | **MOAT (eroding)** |
| **Autonomy** | Manual gates (4,8,11) | **Earned L1→L2→L3 with verifier gate + budgets + failure taxonomy** | Medium | **MOAT** |
| **Onboarding** | A setup screen, at most | **Onboarding as the authoring surface, sealed into versioned config** | Hard | **MOAT** |
| **Deployability** | Laptop demos | **4 tier profiles, offline SSD bundle, CPU-only degraded mode** | Medium | feature |
| **UI** | 0–9.8 | 9.5 target, evidence-first (Fathom) | Easy to copy aesthetics; not the point | parity |

## B. "How are we different" — the three-line answer

1. **Ownership:** they ship agents; we ship a compiler the org uses to build its own workforce.
2. **Evidence:** they assert sovereignty; we produce a red blocked-egress event, a verified hash chain, and a tamper drill you can run yourself.
3. **Governance:** they show an approval button; we make autonomy *earned* (L1→L3), *bounded* (budgets), and *reversible* (one-click demotion), with refusal/citation as enforced invariants.

## C. What is NOT a moat (be honest in the pitch)

- Multi-model routing, RAG, citations, sandboxing, OCR, `.docx` generation, a network monitor — **already claimed by competitors** (`USER_GUIDE §7.1`).
- A pretty UI — copyable in a weekend.
- Open-weight model choice — free to everyone.

## D. Moat durability & erosion

| Moat | Why defensible | How it erodes | Mitigation |
|---|---|---|---|
| Role Foundry | Customer-authored data + eval loop + governance; switching cost compounds as roles accrue | A rival copies "compile a role" shallowly | Go deeper: role **evals**, **versioning/diffing**, per-role corpus scoping, org-owned ownership records |
| Evidentiary sovereignty | The *package* (topology + firewall LOG + per-process witness + chain + drill + certificate) | A rival builds a tamper-sim (AIRGAP already shows one) | Ship the full package + certificate; rehearse layer-2 on the deploy OS (G5) |
| Autonomy governance | Earned autonomy + budgets + failure taxonomy is a design discipline, not a button | A rival adds a budget slider | Tie autonomy to the verifier's track record (data), not a config |
| Honesty engineering | `ILLEGIBLE` as a first-class token | KRYPTO already scores agreement | Combine agreement + `ILLEGIBLE` + refusal + not-grounded banner into one coherent protocol |

## E. Segment-level differentiation (who we beat where)

| Judge type | They might prefer | Our counter |
|---|---|---|
| Generalist / business jury | Dravix (polish) | lead with a live file download + the Role Foundry story in the first 90 s |
| Technical / ML jury | KRYPTO (agreement score) | show agreement **and** `ILLEGIBLE`; show the router rationale card |
| Security / CISO jury | REFINE (air-gap rigor) | kernel witness + firewall LOG + hash chain + cable-pull, on a real UI |
| Governance / compliance jury | INFINOVA (RBAC gate) | RBAC-rejected approval → supervisor sign-off → chain record |
| Academic / rigor jury | Sovara (citations) | ship real eval numbers with an honesty header (G6) |

## F. The one-sentence pitch

> **KARKHANA is the sovereign AI workbench for confidential industrial work — it does the whole job and hands you the file, it never touches the internet, and your own people build its workforce from your own SOPs.**

*(Name pending team ratification — `PRODUCT.md §6` recommends KARKHANA; alternates: Karya, Pehredaar, Sankalan. This package uses KARKHANA consistently.)*
