# PS 26117 Documentation Audit — Validation, Anomalies & Actionable Insights
**Date:** 2026-09-20 · Audited: PRODUCT.md, USER_GUIDE.md, IMPLEMENTATION_PLAN.md, ARCHITECTURE.md
**Against:** PS 26117 official text (via sihone.pages.dev aggregator — re-verify on sih.gov.in before the deck, as the plan itself correctly warns)

---

## 1. Verdict summary

The four documents are unusually honest for a hackathon submission. The scope contract (demo vs roadmap),
the refusal to fake sovereignty, the licence hygiene table, and the "honesty engineering" sections are
genuinely strong. The external technical claims are ~90% verified real. The problems found are:
**3 factual discrepancies in borrowed numbers, 2 unverified load-bearing claims, 1 SIH rule violation
(team size), and several stale model choices that newer 2026 releases have made suboptimal.**
*(As written on 2026-09-20. Status as of 2026-09-26: the team-size / SIH rule violation is
RESOLVED — see anomaly 3.1 and the Amendments table. The remaining findings in this report are
still open unless individually marked otherwise; the counts above are the auditor's original
tally and are deliberately left unrevised so the original assessment stays legible.)*

Overall grade: **B+ / A- architecture, with specific fixable defects.**

---

## 2. Claim-by-claim validation (external facts)

| Claim in docs | Verdict | Evidence |
|---|---|---|
| colibri (JustVugg) pure-C streaming MoE engine, Apache-2.0, runs GLM-5.2/5.3 744B, Kimi K3 2.8T, DeepSeek V4 Flash 284B, Qwen3.6 35B-A3B | ✅ VERIFIED | github.com/JustVugg/colibri — all 9 families confirmed incl. Vulkan/CUDA/Metal tiers. Star count ~30k (doc says 36.3k — plausible drift, minor) |
| colibri caveat: cold-cache 0.05–0.1 tok/s on 25 GB laptop | ✅ VERIFIED (third-party) | oflight.co.jp audit, 2026-09-14 — docs' "async lane only" placement is correct |
| Edge0: 35B-A3B at 14.9–17.7 tok/s, 2.9 GiB peak, Mac mini M4 Pro | ⚠️ MOSTLY TRUE, numbers stale | arXiv 2609.18063 (Sep 2026) reports **≈20 tok/s** in 2.9 GiB; quality gap 3.9 pts (35B) / 2.8 (8B); AIME hit −6.1. Use paper numbers. Apple-Silicon-only confirmed → unusable on the Acer demo laptop |
| kimi-k3-in-c: 8.24 GB peak RSS, "26.5 s/token @ 8 GB, 19.8 @ 64 GB, ~5 s @ 128 GB" | ⚠️ PROJECT REAL, NUMBERS WRONG | kingy.ai audit: 8 GB figure was a cgroup on a 228 GiB server, not a physical 8 GB machine; 32.69 s/token (8-token avg incl. first step); ~10.7 s/token at 128 GB; requires 1.67 TB disk; no chat template. "REFERENCE only" verdict is right; replace numbers |
| PaddleOCR-VL-1.6: 0.9B, SOTA 96.33 OmniDocBench v1.6, Apache-2.0 | ✅ VERIFIED | arXiv 2606.03264 + HF repo + GitHub. Beats Qwen3-VL-235B on seals (NED 0.119 vs 0.382) |
| PaddleOCR-VL-1.6 "0.94 GB GGUF, CPU-capable" | ❌ UNVERIFIED — load-bearing risk | Official path is PaddlePaddle/vLLM/SGLang/FastDeploy, **CUDA 12.6+** for GPU serving. No official GGUF on the HF repo. CPU story exists via PaddlePaddle but is NOT proven in the docs. Must validate before T0/CPU tier depends on it |
| CubeSandbox: KVM microVM + CubeVS eBPF + CubeEgress L7 audited egress | ✅ VERIFIED | github.com/tencentcloud/CubeSandbox — architecture matches doc exactly |
| OpenSandbox: Apache-2.0, Docker+K8s, MCP, CNCF Landscape | ✅ VERIFIED | github.com/opensandbox-group/OpenSandbox (Alibaba, Mar 2026, 12k+ stars — doc says 15.4k, minor) |
| Sarvam-30B/105B open weights, Apache-2.0, GGUF exists (docs' correction) | ✅ VERIFIED | sarvamai/sarvam-30b-gguf official repo, Q4_K_M ~19 GB, 6 shards, llama.cpp sidecar needed, no Ollama entry. Ollama PRs unmerged as of Mar 2026 — docs' caveat stands |
| Qwen3-VL-4B-Instruct: Apache-2.0, ~3.3 GB Q4, 256K ctx, DocVQA ~91% | ✅ VERIFIED | HF model card + benchmark roundups |
| Qwen3.5-4B: real, Apache-2.0, multimodal, 3.4 GB Q4 | ✅ VERIFIED | HF Qwen/Qwen3.5-4B (Mar 2026). ⚠️ Naming nit: Qwen3.5 is a hybrid thinking model (non-thinking via chat_template_kwargs); "qwen3.5:4b-instruct" is not the official variant name |
| DeepSeek-V4-Flash: real, MIT, ~160 GB fp16 | ✅ VERIFIED | colibri docs + Thunder Compute Sep 2026. ⚠️ "Neither Ollama nor llama.cpp can load the architecture in a stable release yet" (promptquorum) — heavy lane must go through colibri, which the docs do say |
| Qwen3-Embedding-0.6B, R1-Distill-Qwen-14B (MIT), Qwen2.5-Coder-7B (Apache-2.0) | ✅ VERIFIED | All real and correctly licensed |
| Steam survey laptop table (4060L 3.84%, 5060L 2.66%, 3060L 1.85%, 4050L 1.74%, 4070L 0.96%, 3050-6G 0.70%) | ⚠️ STALE BY ~1 MONTH | Aug 2026 actuals: 3.63 / 2.50 / 1.76 / 1.66 / 0.91 / 0.67. Doc figures match June–July. Conclusion (6–8 GB laptop band dominates) unchanged — 16 GB VRAM passed 8 GB in July 2026, worth one slide update |
| SIH venue gives no computers; 36-h offline finale Dec 2026; flaky internet | ✅ PARTIALLY VERIFIED | 36-h offline Dec 2026 finale at nodal centres confirmed by two guides; "no computers provided" traces to official FAQ per the plan's own citation — re-confirm on sih.gov.in |
| **Team roles "4 people" (Phase 5.4)** | ❌ **SIH RULE VIOLATION** | SIH 2026: **exactly 6 members per team, minimum 1 female** (reskilll guide, Aug 2026). Fix the staffing plan |
| Measured local numbers (Qwen3-4B Q4: ~41 tok/s on 4050 6 GB, ~64 on 4060; 2B ~96 tok/s on 3050 Ti) | ✅ PLAUSIBLE | Consistent with community measurements of the same class; marked as team-measured, which is the right epistemics |
| "agenticSeek GPL-3.0, 7B planner fails" warning | ✅ VERIFIED | Widely documented; correct licence flag |
| odysseus AGPL-3.0 competitor baseline | ✅ VERIFIED | Simular AI odysseus; AGPL confirmed |
| Falco (eBPF per-process), Zeek, PyMuPDF, python-docx/pptx, Qdrant/LanceDB | ✅ VERIFIED | Standard, mature components; no concerns |

---

## 3. Anomalies, assumptions and soft spots (internal consistency)

1. **Team size 4 vs SIH rule of exactly 6** (IMPLEMENTATION_PLAN Phase 5.4). Highest-priority administrative fix. — **RESOLVED 2026-09-26 (verified against the plan, not the narrative):** `IMPLEMENTATION_PLAN.md` §5.4 now reads *"Team roles for the build: the **6-member SIH team (exactly 6, min. 1 female — SIH rule)** is organised into **4 build workstreams**… Assign two members per workstream with a named lead each."* The rule-violation finding is therefore closed on the document that carried the defect. Two caveats, recorded rather than smoothed over: (a) the amendment fixes the *plan text*, not the roster — the plan now describes a 6-member team split two-per-workstream, but nothing in this repo is an attendance record, so headcount itself remains **unverified from code**; (b) the wording that caused the confusion may persist elsewhere, so the "4" here refers to build *workstreams*, not team size. Finding retained for the audit trail; see the Amendments table at the end.
2. **Release gate contradiction:** Guiding constraint #3 says "The 8 GB profile is the release gate", but Profile A (the team's actual 3050 6 GB) is labelled "primary", and all tests say VRAM_BUDGET=8. Decide: gate at 6 GB (your hardware) or 8 GB (borrowed). Recommend gating at 6 GB so the demo runs on your own machine.
3. **kimi-k3-in-c numbers are wrong** (see table). Replace with audited figures or drop the numbers and keep only the architectural point.
4. **Edge0 numbers stale** — update to ≈20 tok/s / 2.9 GiB from the Sep 2026 paper; keep "Apple-only" caveat prominent (it does NOT run on the Acer demo machine).
5. **PaddleOCR-VL-1.6 GGUF/CPU claim is unverified** and the official serving stack wants CUDA 12.6 + vLLM. This sits on the critical demo path (scanned-report flow) and the T0 CPU tier. Action: run it this week; if CPU is too slow, document the fallback (Qwen3-VL-4B only) honestly.
6. **Qwen3.5 naming:** ~~use `qwen3.5:4b` (Ollama)~~ → **RESOLVED 2026-09-21 (decision): the fast lane / L2 router judge is `qwen3:4b-instruct` (Qwen3-4B-Instruct-2507, Apache-2.0, natively non-thinking). Qwen3.5-4B is rejected for the demo** precisely because of the thinking/non-thinking JSON-reliability risk this item raised — the fix was to pick the model that doesn't have the problem, not to manage the flags. Registry (`sovereign-workbench/models/registry.yaml`) is the source of truth; ARCHITECTURE §4.3/§4.3.1, IMPLEMENTATION_PLAN 0.1/4.3/profiles, and USER_GUIDE updated to match.
7. **Steam table stale** (June vs Aug 2026). Refresh; add the "16 GB VRAM crossed 8 GB in July 2026" datapoint — it actually strengthens the tiering story.
8. **OpenSandbox/CubeSandbox star/commit counts slightly inflated** — cosmetic.
9. **Bundle size vs disk reality:** USER_GUIDE promises 20–40 GB bundle; the plan's own machine has 17.6 GB free. Internally acknowledged (Phase 0.0b) but the guide's "20–40 GB" and "100 GB free minimum" should be reconciled with the recovery plan.
10. **Assumption to flag:** the 7-minute demo budget assumes model-swap latency on the 6 GB machine is hidden by pre-warming. With 4–5 lanes swapping on one 6 GB card, a single cold load (vision lane, ~3.3 GB from SSD) can take 30–90 s. The plan mentions OLLAMA_KEEP_ALIVE but not the cold-load cost. Budget it explicitly in the demo script.
11. **Single point of failure:** the whole "evidentiary sovereignty" claim rests on Falco or firewall LOG working at the venue on the demo OS. The plan's layered fallback (dmesg + firewall LOG) is right; make sure layer 2 (firewall LOG) is rehearsed on the *actual* deploy OS, not just documented.
12. **PS source caveat:** all PS wording currently flows from sihone.pages.dev (third-party aggregator, self-declared unaffiliated). The plan already flags this; keep the flag until verified against sih.gov.in or the official PS PDF.

---

## 4. 2026 landscape scan — smaller architectures with outsized results (switch-worthy?)

| Tech | Result | Fits your tiers? | Recommendation |
|---|---|---|---|
| **PaddleOCR-VL-1.6 (0.9B)** | 96.33 SOTA OmniDocBench; beats 235B VLMs on seals/tables | ✅ Already adopted | KEEP. Validate CPU path (see anomaly 5) |
| **Edge0 (35B-A3B streaming)** | ~20 tok/s in 2.9 GiB from SSD | ❌ Apple-Silicon-only — not your Acer | Keep as REFERENCE + async-lane architecture story; do not demo |
| **colibri (+Vulkan/CUDA tier)** | Qwen3.6 35B-A3B 7× faster with VRAM expert tier; DeepSeek V4.1 Flash 552B **with vision + tool calling** now runs | ✅ T2/T3 async | UPGRADE the async-lane exhibit from V4-Flash to **V4.1-Flash (vision + tool-calling)** — a stronger board-deck/bulk-scan story |
| **Qwen3.5-4B / 9B** | 4B: multimodal, 3.4 GB; **9B: 6.6 GB, multimodal, sub-10B SOTA-class** | ✅ T1 | **Qwen3.5-9B should replace the 8 GB-tier juggling act** — one resident multimodal model instead of swapping 4B + VL-4B; directly attacks your own finding "model swaps cost, not tokens" |
| **Gemma 4 26B-A4B (MoE)** | 89% AIME 2026, ~4B-active speed, ~15 GB | ✅ T2 resident reasoner | SWAP IN as the T2 "mid reasoner" — better than R1-Distill-14B for the same footprint; Apache-style terms (not pure OSI — legal check) |
| **Phi-4-mini (3.8B, MIT)** | Best CPU-only model, 30–50 tok/s, 74.4% HumanEval | ✅ T0 | **Replace `qwen3:1.7b` in the CPU-only profile** — MIT licence is the cleanest possible for a PSU story |
| **Gemma 4 E2B (2.3B eff.)** | Native function calling, Raspberry-Pi class | ✅ Tiny router/L0 judge | Consider as L0/L1 router to cut routing latency to near-zero |
| **Qwen3.8-27B** | 89.2% GPQA, **native VLM**, 24 GB, Aug 2026 | ✅ T2 | Replace "Qwen3.8-27B optional" with a concrete T2 ladder entry |
| **Kimi K3 / GLM-5.3-Flash (colibri)** | 744B–2.8T on NAS + 25 GB RAM | T3 only | Slide + config only, as the docs already (correctly) scope it |

---

## 5. Ten actionable insights

1. **Fix the team plan to exactly 6 members (min 1 female)** before internal hackathon nomination — Phase 5.4's 4-person staffing is a rules violation that could disqualify you at nomination time. — **ACTION CLOSED 2026-09-26:** `IMPLEMENTATION_PLAN.md` §5.4 has been amended to the 6-member wording; see anomaly 3.1 above. The nomination-time risk this action was raised to prevent is addressed in the plan.
2. **Gate the release at 6 GB VRAM (your own 3050), not 8 GB.** Every test, eval and rehearsal should pass on the machine you actually own; treat 8 GB as a stretch profile. This de-risks the "borrowed laptop didn't arrive" scenario.
3. **Verify PaddleOCR-VL-1.6's CPU/offline deployment path within one week** — it is on the critical demo path and its official stack (vLLM, CUDA 12.6) contradicts the "CPU-capable, 0.94 GB GGUF" claim. If it fails, the fallback (Qwen3-VL-4B as sole OCR) must be rehearsed, not improvised.
4. **Correct three sets of numbers before they reach the deck:** kimi-k3-in-c (32.7 s/tok @ 8 GB-cgroup; ~10.7 s/tok @ 128 GB; 1.67 TB disk; no chat template), Edge0 (≈20 tok/s in 2.9 GiB, Apple-only), and the Steam survey table (Aug 2026: 4060L 3.63%, 5060L 2.50%…). Judges check numbers; wrong borrowed numbers are worse than no numbers.
5. **Adopt Qwen3.5-9B as the 8 GB single-resident lane** and Phi-4-mini as the T0 CPU model. Both are 2026 releases that directly reduce your swap-frequency problem and upgrade the CPU-only degraded mode from "barely works" to "honestly usable."
6. **Upgrade the async-lane exhibit to DeepSeek-V4.1-Flash via colibri** (552B, vision + tool calling, native fp4 checkpoint) — it makes the NAS-streaming roadmap slide strictly stronger than the current V4-Flash pick, at zero demo risk since it stays in the roadmap column.
7. **Budget cold-model-load time explicitly in the 7-minute script.** With 4–5 lanes sharing one 6 GB card, each cold swap costs 30–90 s from SSD. Pre-warm everything, rehearse the swap order, and measure the worst-case timeline; criterion #1 ("twice consecutively inside 7 minutes") dies here if untested.
8. **Rehearse sovereignty layer 2 (host firewall default-deny + LOG) on the exact deploy OS** and treat Falco as a bonus layer. The audit-chain verify and deliberate-failure buttons are your two highest-leverage demo moments — they must survive a venue where Docker/Falco misbehave.
9. **Fix Qwen3.5 usage semantics before evals:** it thinks by default; non-thinking and JSON/tool modes need explicit chat-template flags. Re-run the router-judge and tool-calling eval suite against the actual modes you will demo, and record numbers per mode.
10. **Re-verify all PS wording against sih.gov.in (or the official PS PDF) before printing the deck, and refresh the "16 GB VRAM overtook 8 GB in July 2026" datapoint** — it converts your stale Steam table into a forward-looking tiering argument (T1 laptops today, T2 16–24 GB workstations tomorrow) that matches how jury members' own machines are actually configured.

---

## Appendix — primary sources checked (2026-09-20)
- PS text: sihone.pages.dev/ps/26117 (aggregator; re-verify officially)
- colibri: github.com/JustVugg/colibri · oflight.co.jp colibri audit (2026-09-14)
- Edge0: arXiv 2609.18063 · github.com/Edge0-AI/edge0
- kimi-k3-in-c: github.com/FareedKhan-dev/kimi-k3-in-c · kingy.ai claim audit (2026-08-02)
- PaddleOCR-VL-1.6: arXiv 2606.03264 · github.com/PaddlePaddle/PaddleOCR · huggingface.co/PaddlePaddle/PaddleOCR-VL-1.6
- Sarvam: huggingface.co/sarvamai/sarvam-30b-gguf · mtrajan.substack.com "Sarvam. Open is not sovereign"
- CubeSandbox: github.com/tencentcloud/CubeSandbox · OpenSandbox: github.com/opensandbox-group/OpenSandbox
- Qwen3.5/Qwen3-VL: huggingface.co/Qwen/Qwen3.5-4B · huggingface.co/Qwen/Qwen3-VL-4B-Instruct
- Small-model landscape: promptquorum.com Best Local LLMs 2026 · localaimaster.com SLM guide · tech-insider.org Gemma4/Phi4/Qwen3.5 comparison · magazine.sebastianraschka.com
- SIH 2026 rules: reskilll.com SIH 2026 guide · firstvidya.com SIH 2026 guide
- Steam HW survey: store.steampowered.com/hwsurvey (Aug 2026) · tech-insider.org VRAM crossover (Jul 2026)

---

## Amendments (appended; the 2026-09-20 findings above are not rewritten)

Findings are never deleted from this report. Each row records a dated re-check, what was
verified, and what remains unverified. The original text, verdicts and grade are left as the
auditor wrote them.

| Date | Finding | Status | Evidence checked | Notes |
|---|---|---|---|---|
| 2026-09-26 | §3.1 / §5.1 — team size 4 vs SIH rule of exactly 6 ("SIH RULE VIOLATION", the highest-priority administrative fix) | **RESOLVED in the plan text** | `IMPLEMENTATION_PLAN.md` §5.4 (line 282) now reads: *"the **6-member SIH team (exactly 6, min. 1 female — SIH rule)** is organised into **4 build workstreams**… Assign two members per workstream with a named lead each"* | Verified by reading the amended section, not by trusting a changelog. **Still unverified:** actual team headcount — no file in this repo is a roster or attendance record, so the rule is satisfied *on paper* and the real roster must be confirmed by the team lead before nomination. Note also that the surviving "4" in §5.4 is the number of *workstreams*, which is a plausible source of the original misreading. |
| 2026-09-26 | Overall grade (B+ / A- architecture) and §1 problem tally | **UNCHANGED — author's judgement, not re-audited** | n/a | Deliberately not touched. The §1 tally is annotated in place as of 2026-09-26 so a reader can see one finding closed without the original count being silently rewritten. |
| 2026-09-26 | All other §3 and §5 findings (borrowed numbers, PaddleOCR-VL GGUF, Edge0, kimi-k3-in-c, Steam table, release-gate contradiction, cold-swap budget, bundle size, PS source caveat) | **NOT RE-AUDITED in this pass — treat as open** | n/a | Out of scope for this documentation pass, which covered the SIH finding only. They are not marked resolved because no one has re-checked them against the code. Do not read the single resolved row as partial credit for the rest. |
