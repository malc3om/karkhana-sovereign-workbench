# PS 26117 — Sovereign Workbench: Implementation Plan (v1.0, frozen 2026-09-19)

**Target:** Smart India Hackathon 2026, PS 26117 (MRPL) ? Sovereign On-Premise
Agentic AI Workbench using Open-Weight Multimodal LLMs for Confidential
Industrial Work. Category: Software ? Theme: Smart Automation.

**Official PS text:** cross-checked on 2026-09-19 against the user-provided form
and the community catalog page `https://sihone.pages.dev/ps/26117`.

> **⚠️ CITATION CORRECTION (2026-09-20):** an earlier revision of this file cited
> **?? CITATION CORRECTION (2026-09-20):** an earlier revision of this file cited
> `sih.pages.dev/ps/26117`. **That URL is unrelated to SIH** ? it serves a
> (note the "one"). `sihone.pages.dev` is a **third-party aggregator** and states
> it is *"not officially affiliated with MoE/AICTE"*, so before the deck: re-verify
> the wording against the official `sih.gov.in` catalog or the original PS
> document. The official "Expected Solution" text is **five sentences**; we track
> **six** criteria by splitting the first sentence into two (working local
> deployment ▪ model auto-selection across ≥2 task types).

> **⚠️ DIRECTION CHANGE (2026-09-19):** the team has moved to an
> **architecture-and-demo-design** effort — no code is being executed on local
> machines for now. Target design: DeepSeek-class heavy reasoner + small models
> for small tasks, CPU/GPU tiering, quantization, GPU pooling, NAS-backed
> storage, fine-tuning on company manuals, and an **onboarding flow where users
> create their own roles** rather than predefined agents.
>
> **Read `PRODUCT.md` first** (what we are building, and the scope contract),
> then **`ARCHITECTURE.md`** (link audit, rules/compliance verdict, 4-tier
> architecture, Role/Skill Compiler design, loop governance, justified stack).
> Those two supersede the hardware-centric sections below.
>
> This file is retained as the **build + venue checklist** for when
> implementation resumes. Phase 0 below is therefore **deferred**, not cancelled:
> the runtime bring-up belongs to whoever hosts the demo machine.

**Hardware baseline:** the **demo tier must still be a single workstation with a
mid-range GPU** (PS criterion #1). Tiered profiles (CPU-only → 6 GB → 8 GB →
16 GB → 24 GB → pooled) are **registry/config switches, never code forks**.

---

## Guiding constraints (do not violate)

1. Every change must map to a verbatim PS "Expected Solution" criterion.
2. Never fake sovereignty: if egress control isn't enforced, the UI says so.
3. The **6 GB profile is the release gate** — every test, eval and rehearsal must pass on the team's own RTX 3050 6 GB. 8 GB is a stretch profile (borrowed machine); 16/24 GB are free upgrades, not features.
4. No framework migrations (no vLLM/LangGraph/Firecracker). Ollama + hand-rolled
   loop stays. Time goes into proof, reliability, and numbers.
5. Zero reuse from CORREL-AI / Void Hacks material. Fresh identity for SIH.
6. Demo data: open-source models + public document samples only (per the PS
   Dataset Link: "no proprietary data required") — CSB/NRC scanned reports,
   Roboflow P&ID datasets, synthetic pump logs.

---

## Venue & Hardware Reality (researched 2026-09-19)

### What SIH actually gives you at the venue

| Question | Finding | Source |
|---|---|---|
| Are computers/GPUs provided? | **No.** No official SIH document offers computers, workstations or GPU servers to teams. Nodal centres are college campuses (e.g. QIS College of Engg & Tech Ongole; IIT Kharagpur) that provide rooms, power, hospitality, volunteers and round-the-clock help — teams set up **their own** dev environment. | sih.gov.in FAQ; CEM Kolaghat official SIH-2025 nodal-centre report ("team rapidly deployed their development environment, setting up local servers and version control") |
| Is internet reliable? | **No — assume flaky/saturated.** SIH strategy guides warn to "verify package installation before venue Wi-Fi saturates" and carry a "Wi-Fi crash protocol"; the SIH 2025 winner reports internet dying during the **final evaluation** and judges briefly treating it as a broken demo. | SIH ONE playbook; Kartikay Singh, "How I Won SIH 2025" (Hyderabad finale) |
| Does the PS anticipate weak hardware? | **Yes, explicitly.** "…use a smaller open weight model if 120B class hardware isn't available at the venue." This means: BYOD laptop with a mid-range GPU is the expected setup. | Official PS 26117, Expected Solution |
| Format | 36-hour offline finale, ~Dec 2026, ministry officer + industry evaluator as jury; demo-first, slides only if asked. | SIH FAQ; Zaid Sayyed winner playbook |

**Consequences locked into this plan:**
1. Everything (models, wheels, Docker images, datasets) must be **pre-staged on an external SSD** — you cannot download anything at the venue.
2. Our air-gapped design turns the venue's bad Wi-Fi into an **advantage** on stage; but the build tooling must still install offline.
3. Demo must be **demo-first** and run in <7 minutes with no live typing.
4. No reliance on any machine other than the team's own laptop.

### What hardware teams realistically have (India, 2026)

Steam Hardware Survey (Aug 2026) laptop-GPU share — the realistic field you are competing in:

| GPU | Share | VRAM |
|---|---|---|
| RTX 4060 Laptop | 3.84% | 8 GB |
| RTX 5060 Laptop | 2.66% | 8 GB |
| RTX 3060 Laptop | 1.85% | 6 GB |
| RTX 4050 Laptop | 1.74% | 6 GB |
| RTX 4070 Laptop | 0.96% | 8 GB |
| RTX 3050 6GB Laptop | 0.70% | 6 GB |

Most student laptops are **integrated-graphics only**; among dGPU machines the **6–8 GB band dominates**. Verified datapoint for the deck: **16 GB is the most common system-RAM config (41.2% of surveyed systems, Steam Aug 2026)** ? the field is migrating *up* toward our T2 tier, which strengthens the tiering story (T1 laptop today, T2 workstation tomorrow).


| Hardware | Model | Result |
|---|---|---|
| RTX 4050 6 GB | Qwen3-4B Q4_K_M | ~41 tok/s decode, TTFT ~4.8 s, safe context ~15K (weights 2.4 GB + KV 2.2 GB) |
| RTX 4060 8 GB | Qwen3-4B Q4_K_M | ~64 tok/s |
| RTX 3050 Ti 4 GB (measured, Ubuntu) | Qwen2.5/Qwen3 2B Q4 | ~96 tok/s, ~2.4 GB, fully on GPU — the 4 GB sweet spot |
| RTX 3050 Ti 4 GB (measured) | 4B | ~25 tok/s, a third spills to CPU |
| RTX 3050 Ti 4 GB (measured) | 9B | ~8.6 tok/s, mostly CPU — unusable for a live agent loop |

Two operational lessons from those measurements that shape our design:
- **Fewer tools.** Small models degrade at tool *selection* when many tools are offered — our 5 tool families are correct; do not add more.
- **Model swaps cost, not tokens.** On tight VRAM the embedder and chat model cannot co-reside; a swap is one load per RAG turn, not per token. Pre-warm before judging.

### Our team's actual machine (inspected on this workstation)

| Component | Value |
|---|---|
| Model | Acer ALG AL15G-53 |
| CPU | Intel Core i5-13420H (8C/12T) |
| RAM | 16 GB |
| dGPU | **NVIDIA GeForce RTX 3050 6 GB Laptop GPU** (PCI 10DE:25AC) |
| iGPU | Intel UHD Graphics (currently the only active adapter) |
| Free disk | **17.6 GB of 475.7 GB — insufficient** |

**Two blockers found — fix before Phase 0:**
1. 🔴 The RTX 3050 reports **CM_PROB_PHANTOM (Code 45, "not connected")** and `nvidia-smi` fails. Windows is currently running everything on the Intel UHD iGPU, which means Ollama would fall back to **CPU-only** (roughly 5–20× slower). Fix: check Device Manager → Show hidden devices, Acer/BIOS graphics mode (hybrid vs iGPU-only), then reinstall the NVIDIA driver. Verify with `nvidia-smi` showing the RTX 3050 6 GB and `--query-gpu=memory.total`.
2. 🔴 **Disk:** the model pool + Docker images do not fit in 17.6 GB. Clean up C: or (better) buy the external SSD early — it doubles as the required offline bundle.

**Demo machine: Lenovo LOQ with RTX 4050 6 GB Laptop GPU.** The 4050 is a current-gen Ada Lovelace card — measurably faster than the older RTX 3050 6 GB in the same VRAM class. The 6 GB profile below satisfies every acceptance criterion; a machine with *no* usable GPU still runs the CPU-only degraded profile.

---

## Phase 0 — Environment bring-up (DEFERRED · runs on the demo host, not your PC)

Goal: the demo flows actually complete **on whatever single machine will be
demoed**. Nothing else matters until this is green. Blocker evidence from the
last recorded run: `logs/audit.jsonl` ends in `model_error: WinError 10061`
(Ollama down); `python-docx` and `python-pptx` were not installed.

> Not required on the team's own laptops while we are in design mode. Hand this
> checklist to whoever provisions the demo workstation.

| # | Task | Done when |
|---|---|---|
| 0.0a | **Unblock the dGPU**: enable the RTX 3050 (Device Manager hidden devices / BIOS graphics mode / NVIDIA driver reinstall) | `nvidia-smi --query-gpu=name,memory.total --format=csv` returns `NVIDIA GeForce RTX 3050 6GB Laptop GPU, 6144 MiB` |
| 0.0b | **Free disk space**: reclaim C: to ≥60 GB free, or attach an external SSD for models + Docker + offline bundle | `Get-PSDrive C` shows ≥60 GB free; Ollama model dir on SSD |
| 0.1 | Pull minimum model pool for 8 GB: `qwen3:4b-instruct`, `qwen2.5-coder:7b`, `qwen3-vl:4b-instruct`, `qwen3-embedding:0.6b`, and stage `paddleocr-vl:0.9b` via `ollama create` from the official `PaddlePaddle/PaddleOCR-VL-1.6-GGUF` (see `docker/offline-bundle.md`; community fallback `MedAIBase/PaddleOCR-VL:0.9b`). Add `qwen3-vl:8b` + `qwen3:14b` only if 16 GB available. **Decision 2026-09-21: fast lane is `qwen3:4b-instruct` (Qwen3-4B-Instruct-2507), NOT Qwen3.5-4B — Qwen3.5's hybrid thinking mode risks strict-JSON reliability in the router judge. Registry is the source of truth** | `ollama list` shows pool; `/api/health` ok |
| 0.2 | `pip install -r orchestrator/requirements.txt` + `pymupdf` (for Phase 1) into the runtime env | imports succeed |
| 0.3 | Start uvicorn + run `python -m tests.test_router` | 8/8 router tests pass |
| 0.4 | Run demo flow A (code task) end-to-end with `SANDBOX_MODE=local` (dev) | sandbox exit=0 on screen |
| 0.5 | Run demo flow B (image → findings) with the VLM | findings markdown returned |
| 0.6 | Run demo flow C (approval note docx) | file opens in Word |
| 0.7 | Fix whatever breaks, re-run 0.4–0.6 twice consecutively without edits | stability |

**Exit criterion:** 3 green runs of flows A/B/C in a row. Record a timestamped
baseline screen capture as the "before" artifact.

## Phase 1 — Close the P0 honesty gaps (Days 3–6)

| # | Task | Files | Done when |
|---|---|---|---|
| 1.1 | **Real scanned-PDF lane**: PDF upload → render pages to images (PyMuPDF) → PaddleOCR-VL-1.6 per page → merged structured findings with page numbers; **validate PaddleOCR-VL's CPU/llama.cpp path this week — official serving stack is vLLM + CUDA 12.6, and the 0.94 GB GGUF's CPU speed is unproven; if CPU is too slow, rehearse Qwen3-VL-4B as sole OCR (not improvised)** | new `orchestrator/tools/pdf_pipeline.py`; `router/rules.py` PDF branch unchanged; `ocr_vision.py` delegates | a 3-page scanned CSB/NRC public PDF yields per-page findings with `p1/p2/p3` citations **on the actual demo tier** |
| 1.2 | **Sandbox verification made real**: implement `verify`; add pytest into `sandbox/Dockerfile`; agent convention: write `test_*.py`, call `run_tests`, iterate once on failure | `tools/exec_sandbox.py`, `sandbox/Dockerfile`, `agent/prompts.py` | code task ends with visible `pytest` PASS line; failing code is fixed by the loop at least once in rehearsal |
| 1.3 | **Agent-loop integration test** (hermetic, fake LLM): scripted model returns tool JSON → observation → final; asserts write→run→verify sequence and MAX_STEPS guard | new `tests/test_agent_loop.py` | test passes locally without Ollama |
| 1.4 | Router: add `qwen3-vl:4b-instruct` as vision rank-1 (8 GB), `qwen3-vl:8b` rank-2; verify `VRAM_BUDGET=8` selects correctly | `models/registry.yaml`, `tests/test_router.py` | test asserts 4B wins at budget 8, 8B at budget 16 |

**Exit criterion:** the PS headline demo (scanned report → findings →
`gen_approval_note` docx) runs unattended end-to-end, and the code task shows a
test passing inside the sandbox.

## Phase 1.5 — Governed-loop hardening: System One patterns, re-implemented locally (accepted 2026-09-20)

> **Provenance of this phase.** An external proposal (2026-09-20) adapted
> patterns from four public posts about TypeSafe AI's "Jev" / System One models
> (typesafe.ai, langchain.com, mindstudio.ai, axentia.in — all four URLs
> verified real on 2026-09-20). **Jev itself is a closed-weights cloud API in
> early access — calling it would violate red line #2 (zero egress), so it is
> never used.** What we adopt is the *shape* of its patterns — typed choices
> with calibrated confidence, guard-before-tool classification, decision
> logging with pinned model versions — re-implemented locally with
> deterministic code doing the enforcement and the model supplying only the
> fuzzy judgments. Design thesis: **keep control in code; let the model supply
> only the fuzzy judgments.** Zero new dependencies, zero new models, zero
> architecture changes. This phase runs before Phase 2 because 2.1
> (hash-chaining) and 2.4 (eval numbers) build on what it creates.

| # | Item | Files | Done when |
|---|---|---|---|
| 1.5.1 | **Decision-log conventions + registry version** (do first — 1.5.2, 1.5.4 and 2.1 all write into it): add a top-level `version:` to `models/registry.yaml`, expose it on `Registry`, and standardise the decision-event shape (task, task_class, model, confidence, alternatives, registry_version) so hash-chaining (2.1) can later be added in the log *writer* without touching any call site. **Correction applied vs the original proposal:** the routing decision is ALREADY logged as the `router` event in `main.py` — the delta is registry versioning + field conventions, not a new event | `models/registry.yaml`, `orchestrator/registry.py`, `main.py` | any flow's `audit.jsonl` shows the decision record carrying `registry_version` |
| 1.5.2 | **Guard-before-tool gate** — the enforcement point behind "denials are enforced, not advisory" (USER_GUIDE §8.B.3) and the L4 policy row in ARCHITECTURE §4.1: stdlib-only `policy_check(role, tool_name, args)` in a new `orchestrator/agent/policy.py`; deterministic rules first (role `tools_denied`, filesystem `write_roots` confinement on path-like args, L1 autonomy → human-sign flag), consulted by the loop between tool lookup and execution; blocked actions yield a `blocked` event + an OBSERVATION (never crash the loop — a blocked-then-rerouted agent is the demo beat), logged with role id + version; `run()` gains an optional `role` param seeded with `DEFAULT_ROLE`, which is v0 of the role-bundle schema from ARCHITECTURE §5.2 | new `orchestrator/agent/policy.py`, `agent/loop.py`, new `tests/test_policy.py` | hermetic tests pass without Ollama: denied tool blocked, `../../secrets` path blocked, allowed tool passes, L1 sign-off flag set; every allow AND block lands in the audit log |
| 1.5.3 | **One-pass structured extraction per page** — rewrite the `extract_findings` prompt to demand strict JSON only (metadata; findings with per-finding confidence, severity and page; `illegible[]`; `extraction_confidence`) with three hard rules: never invent a value, every finding carries confidence, JSON only; add a pure `render_findings_table()` that renders the markdown the pipeline already consumes, flagging fields with confidence < 0.6; **markdown fallback preserved** on JSON parse failure — degrade to markdown, never to an error | `orchestrator/tools/ocr_vision.py` | canned JSON renders correctly; malformed JSON falls back to raw text; live check against one real scanned page once the GPU works |
| 1.5.4 | **Pinned provenance in every artifact** — `approval_note()` gains an optional `provenance` param (backward compatible; `None` skips everything): a short "5. PROVENANCE" section in the docx + a `<name>.provenance.json` sidecar (sha256 of the docx, model id + quant + registry_version, role id + version, cited sources, created_utc); add `verify_provenance(path)` + a test. **Never called "C2PA"** in code, docs or deck — it is a provenance sidecar; C2PA is image/video-centric | `orchestrator/tools/gen_docs.py`, new test | generate → verify green → flip one byte → verify red |
| 1.5.5 | **Routing eval + calibration table** (concretises Phase 2.4(a); do it before 2.4): `eval/routing_cases.yaml` (~30 labeled cases, 3–4 per class across the 8 classes) + `eval/run_routing_eval.py` (hermetic, `USE_LLM_JUDGE=False`, no Ollama); report = overall accuracy, per-class confusion, **calibration table** (accuracy within confidence buckets), mean routing latency; the report sets the router's L2 confidence threshold from data, not vibes. Honesty header mandatory: *indicative, n≈30; threshold tuned and reported on the same set — a calibration smoke-test, not a benchmark* (per the axentia.in rule: never tune a threshold on the same examples you report on without saying so). UI: router card shows `choice · confidence (high/medium/low) · alternatives`, words first, numbers second | new `eval/`, `ui/index.html` | `eval/report.md` reproducible by a judge; router card shows calibrated confidence |
| 1.5.6 | **Two-stage doctrine (docs only)** — one paragraph in ARCHITECTURE §4.1: no stage ever chooses from more than ~8 options; coarse cheap shortlisting (L0 rules, BM25, per-role tool lists) always precedes model judgment | `ARCHITECTURE.md` | paragraph merged |
| 1.5.7 | **Deck sentences (attributed)** — "Keep control in code; let the model supply only the fuzzy judgments" (after axentia.in). The Jev-killer answer for judges: *"Jev is a cloud API — calling it would violate the PS's zero-egress requirement. We re-implemented its patterns locally: typed choices with calibrated confidence, guard-before-tool, cascade routing. Same ideas, on our box, verifiable."* Plus a "what we do NOT claim" disclosure box on the eval slide | deck | on slide |

**Sequencing:** 1.5.1 → 1.5.2 → 1.5.3 → 1.5.4 → 1.5.5 → 1.5.6/1.5.7. ≈ two
focused days; everything is testable without a working GPU except the live VLM
check in 1.5.3. **Non-goals:** no Jev/cloud calls, no MCP adoption, no C2PA
claims, no new models or runtimes — the freeze holds. **Risks, stated:** the
gate can false-block (rehearse with the permissive `DEFAULT_ROLE` and log every
block); small models will sometimes break the JSON schema (the markdown fallback
is mandatory, not optional); the n≈30 eval is indicative, not statistical (the
report says so on page one); confidence display can confuse a non-ML judge
(words first, numbers second).

### Front-end layout status (2026-09-20)

`ui/index.html` has been rebuilt as the full layout from `USER_GUIDE.md` §4 — single file,
no build step, served by `main.py` at `/` (previous minimal UI kept at
`ui/_legacy_index.html.bak`). Structure: WORK view (drop zone, quick tasks, step-trace feed,
artifact cards, composer) + aside panels (Router Decision with confidence words + bar,
Sovereignty Witness counts, recent events); bottom tabs FILES · ROLES ★ · MODELS · ONBOARD
(Role Foundry walkthrough) · JOBS · GOVERN · AUDIT (filters + chain buttons).

**Honesty rule implemented in the UI itself:** panels whose endpoints do not exist yet carry
a dashed `preview` chip naming the planned API, and their buttons answer "not built yet —
planned: &lt;endpoint&gt;" when clicked. No fake green ticks. Live-wired today: `/api/health`
(header chips, lane health), `/api/registry` (MODELS table + pulled/not-pulled status),
`/api/audit` (AUDIT tab, FILES derivation, witness counts, recent events), `/api/upload` +
`/api/chat` (work feed incl. the Phase 1.5.2 `blocked` event as a red card), and
`/api/demo/egress-attempt` (witness button). A `▶ Load sample trace` button injects a scripted
P-101 run, every card marked SAMPLE — for layout review and rehearsal, never on stage.

**Planned-endpoint contract the UI already expects** (the front end is the spec for these):
`GET /api/roles` · `POST /api/roles` · `POST /api/compile-role` · `POST /api/roles/…/evaluate` ·
`POST /api/roles/…/approve` · `GET /api/files?dir=outputs` / `?path=<f>` · `GET /api/sources?artifact=<f>` ·
`GET /api/policy` (+ `/snapshot`, `/history`) · `GET /api/jobs` (+ `POST …/resume|cancel`) ·
`GET /api/audit/verify` · `GET /api/audit/certificate` · `POST /api/audit/tamper-drill` (Phase 2.1).

*Validated 2026-09-20:* all 5 script blocks pass `node --check`; tag balance 210/210 divs;
served live via `uvicorn` — `/` returns 200 (60.6 KB) with tabs + witness present, and
health/registry/audit answer correctly (engine shown as unreachable while Ollama is down,
which is the honest state by design). Visual browser pass still pending.

**Update (2026-09-20, second pass):** role bundles created in `sovereign-workbench/roles/`
(3 majors + README contract: `role.yaml` governance + `workstation.yaml` layout); the
user-facing flow is specified in `ONBOARDING_AND_WORKSTATIONS.md` (first-run onboarding,
hardware detection + honest model provisioning, workstations, task board, model approval,
plan → approve → act, sandbox decision, KB grounding split). UI gained: workstation role
switcher in the header, role-driven quick tasks + upload hints, the TASKS tab (My tasks /
Team board), and role cards aligned to the three majors (Fourth non-major seed: vendor
summariser). Validation: 6/6 role YAMLs parse; JS re-checked after edits.

**Requirements spec (REQ v1.0):** the full numbered requirement set now lives in
`REQUIREMENTS.md` — 18 functional areas (FR-ENT/CORE/ONB/WS/ROLE/TASK/AGENT/TOOL/SB/KB/
MODEL/SOV/AUD/DOC/UI/ADM/LAND/DEMO) and 8 non-functional areas (NFR-PERF/HW/SEC/REL/COMP/
USE/MAINT/EVAL), each row with priority (M/S/C), honest status (BUILT/PARTIAL/PLANNED),
verification class (T/D/I/X) and a PS-traceability mapping (E1–E6, D1–D8), plus risks R1–R15,
acceptance gates A–F, the API contract (built + planned endpoints), data schemas/event
catalogue, and the verification/test plan. Notable findings recorded there: the `frontend/`
landing page loads GSAP from a CDN (zero-egress violation if ever served from the sovereign
box — R6/FR-LAND-1), and KB page numbers do not survive PDF ingest today (FR-KB-3/R2).

## Phase 2 — Outprove the competition (Days 7–13)

Differentiators no competitor video demonstrates with evidence.

| # | Task | Files | Done when |
|---|---|---|---|
| 2.1 | **Hash-chained audit log**: each record includes `prev_hash`, `hash` (SHA-256 over canonical record); `GET /api/audit/verify` re-walks the chain; UI "Verify chain" button → green/red | `orchestrator/audit.py`, `main.py`, `ui/index.html` | deleting/editing a line in `audit.jsonl` makes verify turn RED live on stage |
| 2.2 | **Refusal / grounding guardrail**: if `kb_search` max score < threshold and the agent answers anyway, inject a `grounding_warning` event; UI shows amber "NOT GROUNDED IN YOUR DOCUMENTS" banner; OCR prompt keeps `ILLEGIBLE` markers | `agent/loop.py`, `prompts.py`, `ui/index.html` | asking an off-KB question produces the banner; on-KB answers show `[source p#]` |
| 2.3 | **Real network witness**: Falco (preferred, per-process) or Zeek rule for non-RFC1918 `connect()` from workbench containers → file tail → `/ws/radar` websocket → UI radar with green internal flows and red blocked attempts; dev-host fallback: honest "DEV: enforcement off" badge | `monitor/`, `main.py` (activate ws stub), `ui/index.html` | on Linux+Docker: egress attempt produces a red per-process event on the radar within 2 s |
| 2.4 | **Eval harness + numbers slide**: (a) routing accuracy on ~30 labeled prompts (mix of the 8 classes) — **concretised by Phase 1.5.5, which adds the calibration table and honesty header; build on it, don't duplicate it**; (b) extraction accuracy vs ground truth on 2–3 public scanned reports (field-level match %); (c) latency per lane at VRAM_BUDGET=8 | new `eval/` (dataset YAML + runner + markdown report) | `eval/report.md` has real numbers; deck slide cites them |

**Exit criterion:** you can defend "sovereign" with: internal-network topology +
firewall LOG + per-process Falco event + hash-chained audit + verify button —
and every number on the eval slide is reproducible by a judge.

## Phase 3 — Retrieval upgrade (Days 14–16)

| # | Task | Files | Done when |
|---|---|---|---|
| 3.1 | Replace set-overlap scorer with **BM25** (pure-python, stdlib) keeping the same tool signature | `tools/kb_search.py` | gold queries from `demo/seed` rank the right SOP clause #1 |
| 3.2 | Optional toggle: Qwen3-Embedding-0.6B embeddings via Ollama `/api/embed`, hybrid fuse (BM25 + cosine), per-class prototype embeddings to replace KeywordClassifier L1 | `kb/ingest.py`, `router/classifier.py` | toggle on/off changes nothing in the UI contract; eval routing accuracy improves or is kept honest |
| 3.3 | Citations: every KB answer carries `source, page`; page numbers preserved by ingest chunking | `kb/ingest.py` | demo flow C's docx references the SOP clause it used |

## Phase 4 — Venue insurance (Days 17–19)

| # | Task | Done when |
|---|---|---|
| 4.1 | Offline bundle built: `docker save` (ollama, nginx, qdrant, sandbox, orchestrator) + model tars + wheels on USB SSD | restore rehearsed once on a clean machine |
| 4.2 | Bootable Ubuntu SSD + WSL2 fallback; `monitor/setup-firewall.sh` rehearsal on Linux | firewall + Falco run on the actual deploy OS |
| 4.3 | Full rehearsal at `VRAM_BUDGET=8` and CPU-only (`qwen3:4b-instruct` everything, VLM lane at 2B or skipped honestly) | 7-min script completes in both modes |
| 4.4 | Backup screen recording of the full demo (declared honestly if used) | recording saved offline |
| 4.5 | Failure-mode drill card rehearsed: model missing → registry `enabled:false` reroute; agent loop → MAX_STEPS; Docker blocked → `SANDBOX_MODE=local` with loud dev-mode banner | drill done twice |

## Phase 5 — Deck & delivery (Days 20–21)

| # | Task |
|---|---|
| 5.1 | Fresh deck, fresh project name. Slides: problem (persona table) → architecture → the 6 criteria mapped to live proof → **eval numbers slide** → sovereignty chain-of-custody → scale story (8 GB laptop today, refinery server tomorrow; DPDP/IndiaAI) |
| 5.2 | The 7-minute demo script stays as in `demo/demo_script.md` with two additions: hash-chain verify moment (5:45) and refusal-guardrail moment (6:00) |
| 5.3 | Jury defense prep: "why not Open WebUI/Dify/Dravix?" canned answer = task-aware routing + real deliverables + **evidentiary** sovereignty (per-process witness + tamper-evident audit) + reproducible numbers |
| 5.4 | Team roles for the build: the **6-member SIH team (exactly 6, min. 1 female — SIH rule)** is organised into **4 build workstreams**: (a) PDF/VLM + eval, (b) sandbox + agent loop, (c) witness/audit/UI, (d) deck/datasets/rehearsal. Assign two members per workstream with a named lead each |

---

## Model profiles by VRAM (registry-only switch, no code changes)

**Profile A — 6 GB (primary; our RTX 3050 6GB laptop). Load one model at a time; Ollama swaps.**

| Slot | Model | VRAM | Notes |
|---|---|---|---|
| fast / general / judge | `qwen3:4b-instruct` Q4_K_M (Qwen3-4B-Instruct-2507) | ~3 GB weights | also L2 router judge; keep resident; **decision 2026-09-21: natively non-thinking, chosen over Qwen3.5-4B for strict-JSON reliability** |
| code | `qwen2.5-coder:7b` Q4 | ~4.7 GB | set `num_ctx` ≤ 8K to fit; loads on demand |
| vision | `qwen3-vl:4b-instruct` Q4 | ~3.3 GB | scanned pages, handwriting, P&IDs |
| ocr specialist | `PaddleOCR-VL-1.6` (GGUF) | ~0.94 GB | **CPU speed unvalidated** — validate before T0 depends on it; fallback = Qwen3-VL-4B as sole OCR |
| embeddings (Phase 3) | `qwen3-embed:0.6b` | ~1.2 GB **or CPU** | on 6 GB, prefer CPU embeddings to avoid swaps |

**Profile B — 4 GB fallback (`VRAM_BUDGET=4`):** `qwen3:4b-instruct` fast lane (4B partially offloaded), `qwen2.5-coder:3b` code (smaller ctx), `qwen3-vl:2b-instruct` vision, embeddings on CPU. Demo still passes; expect ~20–25 tok/s on the 4B.

**Profile C — 8 GB** (the likely teammate/borrowed machine): **Option 1 (fewer swaps): `qwen3:8b` resident for fast+general (one model covers both lanes at this budget), `qwen3-vl:4b-instruct` on demand for vision, `paddleocr-vl:0.9b` on CPU.** Option 2: Profile A plus `qwen3-vl:8b` for vision and larger context on the coder (32K). *(Rejected: Qwen3.5-9B single-resident — see fast-lane decision, 2026-09-21.)*

**Profile D — 16 GB:** add `qwen3:14b` reasoning lane (`VRAM_BUDGET=16`) and co-resident embeddings.

**Profile E — 24 GB:** `qwen3:32B`/`gpt-oss-20b` heavy lane + 14B + vision + embeddings co-resident; optional Sarvam-30B via llama.cpp sidecar (IndiaAI storyline).

**Profile F ? CPU-only, no GPU at venue:** `phi-4-mini-instruct` (3.8B, MIT ? cleanest PSU licence) or `qwen3:1.7b` as the CPU fast lane, `qwen3-vl:2b-instruct` vision on CPU, `MAX_STEPS` lowered, longer timeouts; if even that is too slow, run the honest "degraded mode" narration plus the pre-recorded backup video.

Upgrade between profiles = edit `models/registry.yaml` + pull weights + set `VRAM_BUDGET`. No code changes — which is itself the "new models addable without redesign" proof.


| Risk | Likelihood | Mitigation |
|---|---|---|
| Venue provides **no computers/GPUs** (confirmed) | certain | BYOD: Profile A on our own laptop; Profile F rehearsal as insurance |
| Venue internet **unreliable** (confirmed) | high | Everything pre-staged on SSD; demo needs zero internet; 4G hotspot only for emergencies |
| Our RTX 3050 stays phantom (Code 45) — **note: demo machine is the Lenovo LOQ RTX 4050 6 GB, not this laptop** | low (demo) / high (this dev box) | Task 0.0a applies to the dev box only; the LOQ 4050 is a separate machine that doesn't have this issue. Fallback is Profile B/F on the iGPU + CPU |
| Disk space (17.6 GB free) | **high — open blocker** | Task 0.0b; external SSD doubles as offline bundle |
| Ollama **cold** model-swap latency on stage | **high** | on the 6 GB card a cold lane load from SSD costs 30–90 s; with 4–5 lanes swapping, criterion #1 ("twice in 7 minutes") dies if untested. `OLLAMA_KEEP_ALIVE` tuned; **pre-warm every lane in the 2 min before judging**; rehearse the swap order and measure the worst-case timeline |
| Falco/Zeek unavailable at venue; demo OS is Windows (Falco needs Linux) | medium | **bootable Ubuntu SSD is the primary demo environment, not the fallback**; firewall LOG + dmesg tail is the always-works layer 2 — rehearse layer 2 on the *actual* deploy OS; declare layering honestly |
| Live agent flakiness | high | curated inputs, MAX_STEPS, backup recording |
| Ollama model load latency on stage | medium | `OLLAMA_KEEP_ALIVE` tuned; pre-warm all lanes in the 2 min before judging |
| Scope creep (vLLM/GraphRAG/GUI rewrites) | high | constraint list at top of this file is the contract |

*Next action when we resume: Phase 0, tasks 0.1–0.3, on this machine.*
