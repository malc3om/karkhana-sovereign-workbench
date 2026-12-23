# Scope Tiers — MOOT · MVP · MMP (and what's roadmap)

**Why define these:** the PS's single most common jury question is *"show me it running, not the slides."* The scope contract prevents blurring demo vs roadmap. Four tiers, each a superset of the last, all on **one codebase** (tier = config/registry, never a code fork).

**Definitions used here** (stated because "MOOT" is not standard):
- **MOOT — Minimum Operationally-Obvious Tier.** The *deliberately minimal survivable scope*: just enough to satisfy all six PS criteria and survive the venue (no internet, one laptop), and nothing more. If a feature isn't needed to clear a criterion on stage, it is not in MOOT.
- **MVP — Minimum Viable Product.** MOOT **plus** the white-space differentiators that make us win rather than merely qualify (Role Foundry, honesty engineering, evidentiary audit).
- **MMP — Minimum Marketable Product.** MVP **plus** what a PSU would actually pilot/buy (governance, admin/back-office, packaging, tier profiles, offline bundle).
- **ROADMAP.** Named, architected, config-shipped — **never claimed as running**.

---

## 1. MOOT — the survivable demo tier (criterion-by-criterion)

| PS criterion | MOOT scope (the minimum to clear it live) | Where |
|---|---|---|
| E1 local single-workstation | app runs on one laptop + local Ollama; CPU-only degraded mode as insurance | T1/T0 |
| E2 auto model-selection ≥2 types | L0→L2 router with a *visible* reason; ≥2 live classes (text→fast, image→vision) | router card |
| E3 end-to-end scan→findings→file | scanned report → findings table → **`.docx` approval note** | R1 flow |
| E4 coding verified in sandbox | agent writes `test_*.py`; `run_tests` PASS in the sandbox | R3 flow |
| E5 multimodal | scanned page / handwriting / P&ID → OCR+VLM; low confidence → `ILLEGIBLE` | R2 flow |
| E6 proof of no external calls | kernel witness + firewall LOG + hash-chained audit + **Verify** button; deliberate-egress drill | witness pane |
| Venue survival | offline SSD bundle; 7-minute script runs twice | hardening |

**MOOT deliberately excludes:** Role Foundry, task board, first-run wizard, admin back-office, `.pptx`, evals, autonomy ladder, tier configs beyond T1/T0. These are not needed to clear a criterion — they are needed to *win*.

## 2. MVP — MOOT + the differentiators

| Add | Why it moves us from "qualified" to "winning" | Criterion served |
|---|---|---|
| **Role Foundry** (compile→eval→approve→use) | the #1 white space; nobody else has it | Ownership + E2 |
| **Honesty engineering** (`ILLEGIBLE` + calibrated refusal + not-grounded banner) | matches/beats KRYPTO's agreement beat, with safety semantics | E5, D5 |
| **Hash-chained audit + tamper drill + certificate** | matches AIRGAP's best beat *and* keeps our files | E6 |
| **Governed loop** (guard-before-tool + budgets + failure taxonomy) | "we built a governed agent" | E2/E4 |
| **Provenance sidecar** on every artefact | auditable deliverables | D4 |
| **`.xlsx` + step-shown calc** | the PS names calculations with steps | D4 |

## 3. MMP — MVP + what a PSU would buy

| Add | Why | 
|---|---|
| **Task board + workstations** (roles as data) | the org's real workflow |
| **Admin/back-office**: audit viewer, model approval, role approval, policy snapshot/history | procurement/security sign-off |
| **First-run wizard + hardware detection + sealed config** | deployable by MRPL IT without us |
| **Tier profiles 4/6/8/16/24 GB + CPU-only** | one artefact, many machines |
| **Offline install bundle + failure drills + backup recording** | survives the venue *and* the plant |
| **Role evals + review page** | a role cannot reach autonomy without passing |
| **`.pptx` board deck** | the PS names PPT |

## 4. ROADMAP — architected, config-shipped, never claimed live

GPU pooling / multi-node serving (T3) · NAS-streamed 744B–2.8T async lane (colibri/Edge0) · CubeSandbox microVM + CubeEgress L7 audited gateway · corpus-scale QLoRA fine-tuning · multi-tenant RBAC, SSO/LDAP, retention policy · hundreds of roles · Sarvam-30B/105B IndiaAI lane (needs a llama.cpp sidecar). Also **not yet built**: routing/extraction **evals** (G6), **tiled** OCR (NEW-T1), **double-read** verification (NEW-T1).

## 5. The 7-minute demo = MOOT + two MVP beats (the actual stage scope)

1. Witness green at t=0.
2. Code task → code lane → sandbox **PASS**.
3. Scanned report → vision lane → findings + `ILLEGIBLE` → **`.docx`** opened.
4. **Cable pull** → pipeline continues → 0 external flows.
5. **Tamper drill** → Verify red → restore green → certificate.
6. **Role Foundry** → compile a 4th role → run the task under it.

**Success threshold (from `PRODUCT.md §8`):** all four demo flows complete unattended, twice consecutively, at the demo tier, inside 7 minutes; router explainable to a non-ML judge; sovereignty evidentiary; grounding checkable; a role created without code; survives the venue; numbers reproducible.

## 6. Scope-contract rule

Anything outside MOOT/MVP/MMP-demo is a **slide with shipped config**. Blurring that line is how teams lose the "show me it running" question. When in doubt, cut scope and keep the demo bulletproof.
