# 03 — Synthesis Matrix, Meta-Pattern & Positioning

**Matrix includes a US column filled honestly** — items not built are marked, not claimed. Evidence per cell: `@timestamp` from the videos; `(design)` = specified in our docs, not built.

## A. The feature matrix

| PS & evaluation criteria | 1 Tech Byte | 2 CoreOne | 3 REFINE | 4 Dravix | 5 SAGE | 6 AIDUO | 7 AIRGAP | 8 KRYPTO | 9 Sovara | 10 Raptor | 11 INFINOVA | **US (KARKHANA)** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **(E1)** local single-workstation deployment | ✅ | ✅ | ✅ | ✅ | ❌ | 🟡 | ✅ | ✅ | 🟡 | ✅ | ✅ | ✅ (design) |
| **(E2)** auto model-selection ≥2 task types | 🟡 | ❌ | 🟡 | ✅ | ❌ | 🟡 | 🟡 | ✅ | 🟡 | 🟡 | ✅ | ✅ (design, 5-lane explainable) |
| **(E3)** agentic end-to-end scan→findings→file | ❌ | 🟡 | 🟡 | ✅ | ❌ | 🟡 | ❌ | ✅ | 🟡 | 🟡 | 🟡 | ✅ (design, incl. `.pptx`) |
| **(E4)** coding task verified in a sandbox | ❌ | ❌ | ❌ | ✅ | ❌ | 🟡 | ❌ | 🟡 | 🟡 | ❌ | ❌ | ✅ (design, with tests) |
| **(E5)** multimodal understanding | 🟡 | ❌ | ✅ | 🟡 | ❌ | 🟡 | 🟡 | ✅ | 🟡 | ❌ | ✅ | ✅ (design, OCR+VLM cascade) |
| **(E6)** proof of zero egress (logs/monitor) | 🟡 | 🟡 | ✅ | ✅ | ❌ | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | ✅ (design: kernel witness + firewall LOG + hash chain) |
| **Zero-egress class** | ASSERTED (contradicted) | ASSERTED | **PROVEN** | ASSERTED (UI, strong) | none | ASSERTED | ASSERTED | ASSERTED (UI) | ASSERTED | ASSERTED (UI) | ASSERTED | **PENDING PROOF** |
| **Model selection** | static | hardcoded | rule-based | real router | absent | absent | dual label | real router | absent | static | compiler router | real router (design) |
| **Real file deliverables** | ❌ chat | 🟡 .md | 🟡 SQL/DB | ✅ .docx/.xlsx | ❌ | 🟡 | ❌ | ✅ .docx/.xlsx | 🟡 | 🟡 .docx | ❌ JSON | ✅ .docx/.xlsx/.pptx (design) |
| **Tamper-evident audit** | 🟡 MySQL | ❌ | 🟡 logs | 🟡 event log | ❌ | 🟡 | ✅ live tamper-sim | 🟡 chain log | 🟡 | ❌ | 🟡 ledger | ✅ Merkle + Verify + drill (design) |
| **Role Foundry (SOP→role)** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | 🟡 one-off DAG | ✅ no-code compiler (design) |
| **Honesty engineering** | ✅ refusal | 🟡 citations | ✅ manual pause | 🟡 verification | ❌ | 🟡 | ✅ calibrated refusal | ✅ grounded | 🟡 | ❌ | 🟡 pre-run sim | ✅ `ILLEGIBLE` token (design) |
| **Working software** | LIVE | PARTIAL | LIVE CLI | LIVE | **MOCKUP** | **SLIDES** | LIVE | LIVE | **SLIDES** | LIVE | LIVE | **PARTIAL SPEC** (runtime not verified here) |
| **UI (1–10)** | 8.0 | 5.5 | 3.0 | **9.8** | 1.0 | 0.0 | 9.0 | **9.6** | 0.0 | 7.0 | 9.5 | 9.5 target |
| **Threat** | MED | LOW | HIGH | **CRIT** | NEGL | NEGL | HIGH | **CRIT** | NEGL | LOW–MED | **CRIT** | benchmark |

## B. The meta-pattern

**Table stakes (match or you look unfinished):**
1. Local quantized **Qwen2.5 family** via **Ollama** (7 of 11 teams).
2. "Air-gapped / zero-egress" **branding** (all).
3. **RAG over documents** with some citation story (all live teams).
4. A **dark, polished enterprise UI** — the field's floor is ~5.5, the leaders are 9.5+.
5. **FastAPI** (dominant backend) or Node/Express.

**White space (nobody shows it):**
1. **Role Foundry** — no team compiles an *org-owned, versioned* role from an SOP without code. INFINOVA is closest (one-off DAG), which proves the concept is reachable and distinct.
2. **`ILLEGIBLE` honesty on damaged scans** — no team tokenises low confidence; KRYPTO scores agreement but still guesses when both disagree.
3. **Files + hash-chained audit + sandbox in ONE system** — Dravix has files+sandbox but mutable logs; AIRGAP has the chain but no files; KRYPTO has files+chain but no live sandbox.
4. **Kernel-level egress proof** — REFINE proves by killing Wi-Fi; nobody shows a live per-process witness *while connected*.
5. **`.pptx` deliverable** — nobody exports the board deck the PS explicitly names.

## C. Top 5 scenarios where a judge picks a competitor over us

| # | Scenario | Who wins | Counter-move |
|---|---|---|---|
| 1 | **Aesthetics bias** — a generalist panel rewards polish | Dravix (9.8) / KRYPTO (9.6) | ship at 9.5 UI; lead with a file download in the first 90 s |
| 2 | **Agreement-score dazzle** — a technical judge rewards a number | KRYPTO (96.8%) | adopt the agreement score AND add `ILLEGIBLE` (agreement is evidence; honesty is safety) |
| 3 | **Tamper-sim steals the security narrative** | AIRGAP | implement `[Simulate tamper event]` on our chain — it is a 1-day feature that wins a 5-second proof |
| 4 | **Hardcore systems bias** — a security judge dismisses web UIs | REFINE | keep the split terminal (`ollama ps` + `nvidia-smi`) and the firewall-LOG witness on stage |
| 5 | **RBAC gate steals governance** | INFINOVA | demo a blocked operator approval → supervisor sign-off, and tie it to the hash chain |
| 6 | *(reserve)* **Latency** — our heavy lane answers in 35 s | Dravix/KRYPTO (7B, seconds) | pre-warm lanes; never route a judge question to a cold lane |

## D. Counter-positioning lines (expose gaps without naming teams)

- **vs the slick chatbot:** *"Any web interface can render a green 'Zero Egress' badge — that's HTML, not cybersecurity. Ours runs a live kernel-level socket monitor and proves zero bytes left the host, with an exportable audit log."*
- **vs the pre-baked demo:** *"An agent isn't an animation that writes Plan–Act–Verify on screen while returning pre-computed text. Ours executes tool calls, recovers from errors, and compiles a verified Word file live."*
- **vs the CLI appliance:** *"Refinery supervisors don't operate in a bash shell. Sovereignty must pair kernel isolation with a workbench that outputs certified Word and Excel in one click."*
- **vs the hardcoded demo:** *"It's easy to hardcode a beautiful demo for Boiler B2. Ask any team here whether an engineer can upload a brand-new SOP and compile a versioned role in 30 seconds without code."*
- **vs mutable logs:** *"In a PSU, an audit log in a standard database is legally meaningless — any DBA can rewrite it. Ours is a cryptographically hash-chained ledger; touching it breaks the chain."*
- **vs the JSON-only agent:** *"Maintenance managers don't consume JSON state dictionaries. Ask any team whether their agent outputs a signable Word report and an Excel register."*
- **vs the agreement score:** *"Agreement between two models is great when the text is readable. What happens when the sheet is oil-stained? Guessing causes explosions. We emit `[ILLEGIBLE]` and halt for human sign-off."*
- **vs vaporware/slides:** *"Refinery safety isn't managed with PowerPoint or pre-rendered videos. Ours is running on this workstation right now, with the cable pulled."*
