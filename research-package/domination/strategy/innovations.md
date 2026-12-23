# Innovation Solutions (what is actually ours)

**Honest starting point (from `USER_GUIDE §7.1`):** the basics in this PS are already taken. Competitors already claim a model router, a live network monitor, Word generation, a step trace, low-confidence flagging, refusal on missing evidence, and tamper alerts. **None of the following is claimed as new:** multi-model routing, agents, RAG, citations, sandboxing, OCR, `.docx` generation, a network monitor.

Our claim is narrower and harder to copy:

> **Everyone else built an AI that does tasks. We built an organisation that can own, govern and prove its own AI workforce.**

Status vocabulary: **[DEMO]** (specified for the live demo tier) · **[ROADMAP]** (architecture + shipped config, never claimed as running).

---

## The eight things that are ours

| # | Innovation | What it is | Why it matters | Status |
|---|---|---|---|---|
| 1 | **The Role Foundry** — roles compiled from the org's own documents | Onboarding reads SOPs, interviews an officer, and **compiles a versioned role bundle** (tools allowed/denied, models preferred/forbidden, citation policy, refusal policy, escalation, output template, eval file). Adding a role = dropping a folder | Competitors ship agents *they* invented; when the refinery's real workflow differs, the product dies. Ours is authored by the customer, so it fits by construction — auditable, diffable, transferable | **[DEMO]** |
| 2 | **Evidentiary sovereignty, not asserted** | Three independent layers (topology, logged firewall, per-process witness) **plus** a hash-chained audit **plus** a one-click deliberate-failure test **plus** an exportable integrity certificate | The PS says the proof *is* the claim. A slide saying "air-gap" is a statement; a red blocked-egress event and a verified chain root is evidence a CISO can file | **[DEMO]** |
| 3 | **Onboarding as the front door** | The first-run wizard is where the org's structure, corpus, policy and roles are authored, then **sealed** as a signed, versioned configuration | Every other tool treats onboarding as paperwork; here it is the mechanism that makes the system the org's own — deployable twice in one company and useful both times | **[DEMO]** |
| 4 | **Hardware-aware auto-selection** | Extends "auto-selection across task types" to **placement**: which model, at what quantization, on which node, in which lane (interactive/async), given real VRAM/queue/priority at that moment | Makes one codebase span a laptop and a pooled plant server; the honest answer to *"what if 120B hardware isn't there?"* | **[DEMO]** T0/T1 · **[ROADMAP]** pooled |
| 5 | **Interactive/async split with streaming frontier models** | Interactive lane = resident models, sub-5 s first token. Async lane = NAS-streamed large MoE for overnight batch, resumable, with progress | Frontier-scale models become usable on-prem without a datacentre (measured: a 35B-class MoE ~15–18 tok/s in ~3 GB; 744B on ~25 GB RAM). Putting them in the chat path would be a latency lie | **[ROADMAP]** + config |
| 6 | **Honest extraction with confidence scoring** | PaddleOCR-VL-1.6 reads scanned pages; low-confidence fields are **flagged**, unreadable regions marked `ILLEGIBLE` | On 40-year-old scanned drawings, "I can't read this" beats a guess — and the flag tells the reviewer where to look | **[DEMO]** |
| 7 | **Governed loops with autonomy gates** | Loop budgets (steps/tokens/tools/wall-clock) per role; `STATE.md` checkpoints; explicit failure taxonomy; promotion **L1 report-only → L2 assisted → L3 unattended**, granted only after the verifier has been right | Autonomy is what a PSU cannot approve casually; making it *earned, bounded, reversible* is how the system reaches production | **[DEMO]** gates · **[ROADMAP]** full policy engine |
| 8 | **Refusal and citation as enforced defaults** | A verifier checks citation coverage and unsupported-claim presence before a role may return `final`; no evidence → structured refusal | In a refinery, a confident wrong answer on a safety clause is worse than no answer. Turns "please cite sources" into an invariant | **[DEMO]** |

## Two supporting innovations worth naming

- **Honesty engineering as a feature.** `ILLEGIBLE` instead of guessed fields; a degraded-mode banner when CPU-only; and an egress endpoint that **reports that it succeeded** if enforcement is off ("not enforced on this host") rather than a fake green tick. Every competitor demo shows guaranteed success; ours sometimes shows failure **on purpose**, because that is what makes the successes credible.
- **Configuration as a first-class artefact.** Hardware tier, knowledge sources, guardrails, roles and the model ladder all live in versioned, human-readable files. A plant can diff its AI configuration between quarters the way it diffs a procedure.

## Innovation → white-space ledger (from the competitor teardown)

| White space (nobody in the 11 shows it) | Our innovation that fills it |
|---|---|
| Org-owned role compiler | #1 Role Foundry |
| `ILLEGIBLE` honesty on damaged scans | #6 + supporting "honesty engineering" |
| Files + hash-chained audit + sandbox in one system | #2 + #7 (and Phase 4 generators) |
| Live kernel egress witness while connected | #2 |
| `.pptx` board deck from a session | Phase 4 generator (Roadmap→Demo) |

## The strategic wedge, in one line each

- **Others sell a capability. We sell a capability plus the paperwork that lets a PSU say yes.** Procurement doesn't fail on features; it fails on approvals.
- **Others demo a task. We demo an organisation configuring itself.**
- **Others claim sovereignty. We hand over evidence, then invite you to break it.**
- **Others hard-code agents. We ship a compiler.**

## Proposed NEW innovations to add (from the gap map)

- **NEW-T2 Cross-model agreement score** — OCR-vs-VLM agreement % per scan, low agreement → `ILLEGIBLE`. (Adopts KRYPTO's best beat and improves it with honesty.)
- **NEW-T1 Tiled OCR + double-read verifier** — independent second read of dense drawings; disagreement flagged, never silently merged.
- **NEW-T3 Pre-flight plan validator** — validate the acyclic plan graph + simulate the critical path before execution (adopts INFINOVA's best beat).
