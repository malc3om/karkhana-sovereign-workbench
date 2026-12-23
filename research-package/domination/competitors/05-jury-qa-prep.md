# 05 — Jury Q&A Prep (PS 26117)

**How to use:** every answer leads with the PS criterion it serves, then the live proof the judge can see, then the honest limit. Nothing here claims a roadmap item as running. Companion: `04-gap-to-task-map.md` (what is still unbuilt).

## A. The 6 criteria → the live proof (the pitch spine)

| Criterion | Live proof we show | Honest limit |
|---|---|---|
| E1 local single-workstation | app on one laptop, local Ollama, cable pulled | pooling is roadmap |
| E2 auto model-selection ≥2 lanes | Router card: task class · model · reason · lane (text→fast, image→vision = 2 live classes) | 5 lanes are specified; ≥2 are demoed |
| E3 end-to-end scan→findings→file | scan → findings table → **`.docx` approval note** opened live | — |
| E4 coding verified in sandbox | agent writes `test_*.py`, `run_tests` PASS in the sandbox | microVM is roadmap |
| E5 multimodal | P&ID / handwriting → OCR + VLM, `ILLEGIBLE` on low confidence | tiling/double-read = NEW-T1 |
| E6 proof of zero egress | kernel witness + firewall LOG + hash-chained audit + Verify button; cable pull | layer-2 rehearsed on the deploy OS = G5 |

## B. The 12 most likely jury questions

**Q1 — "How do we know nothing is going to OpenAI?"**
*"Don't trust us or a green badge. We run inside an air-gapped namespace with a live per-process egress witness; we'll unplug the network now and run the whole pipeline; then we'll open the hash-chained audit and press Verify. Every token was generated on this GPU."* (E6)

**Q2 — "Why not just install Open WebUI / Dify / odysseus?"**
*"Those are chat consoles with RAG. They don't emit signable Word/Excel, don't compile org-owned roles from SOPs, don't prove egress per-process, and don't gate autonomy. We're a workbench for people who don't know how to talk to an LLM."* (E2–E6; see `02-landscape.md`)

**Q3 — "Why a multi-model router instead of one big 14B model?"**
*"On one workstation, compute is the constraint. A 14B for OCR layout and short classification wastes VRAM and throttles the queue. Our router puts OCR/layout on a specialist, classification on a ~3 s fast lane, and reserving reasoning for the hard step — higher concurrency on one card."* (E2)

**Q4 — "Most LLMs hallucinate numbers in tables. How do you guarantee accuracy?"**
*"Honesty engineering. Damaged or low-confidence fields are emitted as `[ILLEGIBLE]`, never guessed; extraction is separated from compilation into a structured matrix with page citations before the `.docx` is written."* (E3/E5)

**Q5 — "How does the plant adapt when an SOP changes next month?"**
*"Our Role Foundry. Upload the new SOP, answer a short interview, and the workbench compiles a new versioned role in minutes — no code. Everyone else hardcodes roles."* (layer: Ownership)

**Q6 — "Competitors also show `.docx` and sandboxes. What's strictly different?"**
*"Each solves half: Dravix generates files but hardcodes roles and uses mutable logs; AIRGAP shows a chain but generates no files; INFINOVA compiles a one-off graph but emits JSON. We unite files + sandbox + a hash-chained audit + a reusable role compiler in one box."* (E3/E4/E6)

**Q7 — "Can an insider tamper with your logs?"**
*"Our audit is a SHA-256 hash chain; edit one record and the chain breaks. Watch — we'll click Verify, turn it red, restore it, and export the certificate."* (E6)

**Q8 — "What if the demo machine's GPU dies / Docker is missing?"**
*"We ship four tier profiles and a CPU-only degraded mode with an honest banner; if Docker is absent the sandbox falls back to a declared dev mode with an audit record — never silently."* (E1)

**Q9 — "Is this just a wrapper around open-weight weights you didn't train?"**
*"Correct — our contribution is the workbench, not the weights. The PS asks for a workbench, not a model. We use open-weight models precisely so a PSU can own and audit every layer."*

**Q10 — "How is `ILLEGIBLE` better than a confidence score?"**
*"It's an action, not a number: low confidence stops the pipeline and forces human adjudication instead of a plausible guess. In a refinery, admitting illegibility is safer than being wrong."* (E5)

**Q11 — "Your heavy lane could be slower than a rival's 7B. Why not just be fast?"**
*"We never route a live judge question to a cold heavy lane; the interactive lane is resident and sub-5-s. Heavy work is an explicit async lane for overnight batch."* (E1/E2)

**Q12 — "Prove the role compiler isn't a slide."**
*"Watch: we upload an SOP, run the interview, compile, run the eval, approve, and then run the PS's exact task under the new role — in one sitting, no code."* (Ownership)

## C. Hard-edged questions (prepare a crisp, honest answer)

| Question | Answer |
|---|---|
| "Is the router just rules?" | No — L0 rules → L1 classifier → L2 tiny-model judge → L3 placement → L4 policy; the card shows the reason and calibrated confidence. |
| "Is your sandbox a real sandbox?" | Fresh container, `--network none`, caps, only `workspace/` mounted, disposed after the run; generated code that phones home cannot. |
| "Does the audit chain survive a restart?" | Yes — append-only on disk; Verify re-walks from genesis. |
| "Where is the model list defined?" | `models/registry.yaml` (versioned); adding a model = one row + admin approval, no code. *(Caveat: that file is absent from the delivered workspace — G1/CONFLICT 1.)* |
| "Why Qwen3-4B and not Qwen3.5-4B?" | Decision 2026-09-21: Qwen3.5's hybrid thinking mode risks strict-JSON reliability in the router judge; Qwen3-4B-Instruct is natively non-thinking. |
| "Did you copy someone's demo?" | No. We list, in our own teardown, the beats we adopted from competitors (agreement score, tamper-sim, Developer Inspect) and the two we don't (their role rigidity, their unproven egress). |
| "Any known defects?" | Yes: `frontend/` loads GSAP from a CDN (must be vendored, NEW-T4); KB page numbers need a fix (G17); evals not yet built (G6). |

## D. Demo-script beats to rehearse (7-minute spine)

1. **t=0** witness already green (proof from the first second).
2. Coding ask → router picks the **code lane** and says why → sandbox **PASS** on screen.
3. Drop a scanned report → **vision lane** → findings table with `[source p#]` + `ILLEGIBLE`.
4. Ask for the approval note → real **`.docx`** opened live.
5. **Cable pull** → pipeline continues → witness shows 0 external flows.
6. **Tamper drill** → Verify chain turns **red** → restore → green → export certificate.
7. **ONBOARD** → compile a 4th role from an SOP in ~3 min → run the task as that role.
8. Close on the tier diagram: one laptop today → MRPL server tomorrow.

## E. "What we do NOT claim" disclosure (say it before a judge finds it)

Roadmap/spec only: GPU pooling, NAS-streamed 744B–2.8T async lane, CubeSandbox microVM + CubeEgress, corpus-scale fine-tuning, multi-tenant RBAC/SSO/LDAP. Not yet built: routing/extraction evals, tiled OCR, double-read verification. Naming this pre-empts the "show me it running" question and is itself a maturity signal.
