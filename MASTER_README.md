# KARKHANA — Master Dossier
### PS 26117 · Sovereign On-Premise Agentic AI Workbench · MRPL (ONGC group PSU) · SIH 2026

> **This file is the single front door.** It consolidates the whole project — problem statement, research, architecture, tech stack, code inventory, build history, competition, honest gaps, and the review protocol. The documents it replaces remain on disk; this one is what you should read first.
>
> **Every claim is marked by how it was verified.** Where something is unproven, it says so. That is deliberate: the project's central discipline is that a number without its derivation is a defect.

| Marker | Meaning |
|---|---|
| ✅ **VERIFIED** | Executed and observed on this host |
| 📄 **DOC-CLAIMED** | Stated in a project document with a source; not re-verified by me |
| ⚠️ **UNVERIFIED** | Explicitly not proven. **Do not claim it** |
| 🌐 **EXTERNAL** | Third-party fact (licence, benchmark). Source named |
| ❌ **NOT BUILT** | Registered in a doc as missing |

---

## 0. Read this first — the honest position

This is a **C+ / B− (≈65/100)** project on provable state today, and **B+ (85/100) conditional on one validated day on a GPU box.** Both numbers are real; they measure different things, and conflating them is a defect this document used to commit.

- **Today:** better architecture than most of the field, worse evidence than three of them. Nothing has run on a GPU.
- **After validation:** the honesty register plus the policy-before-tool design are genuinely differentiating, and nothing else in §7 matches them.

> A previous version of this file opened with "B+ (85/100)" and then reproduced the team's own scorecard further down, which grades the current stage **6.7/10 (C+)** and the projected stage **8.5/10 (A−)**. That is a projection stated in the present tense — exactly the failure mode this document exists to prevent. The review that caught it was right, and §7.6 has been removed rather than re-graded: three self-assigned grades for one project is arithmetic confusion, not rigour.

**The single most important thing to know:** the project's own competitor matrix graded it **`PENDING PROOF`** on zero egress, while 10 competitors who *assert* the same claim were graded as shipping it. That is a liability while it sits in a document, and an asset the moment a drill runs on stage. **The difference is one afternoon of work, not one argument.** See §15.

---

## 1. The Problem Statement (verbatim, as judges are given it)

**PS 26117 — Sovereign On-Premise Agentic AI Workbench**
**Organization:** Mangalore Refinery and Petrochemicals Limited (MRPL) — ONGC group PSU
**Category:** Software · **Theme:** Smart Automation

> ⚠️ **Source provenance — highest-priority documentation risk.** All PS quotation in this repo flows from `sihone.pages.dev`, a **third-party aggregator that self-declares it is not affiliated with MoE/AICTE.** Re-verify against `sih.gov.in` or the official PS PDF before any deck. Tracked as CONFLICT 2; unresolved.

### 1.1 What judges are told to expect

Verbatim from the "Expected Solution":

1. **Working local deployment on one workstation with a mid-range GPU** (smaller open-weight models allowed since 120B hardware won't be at the venue).
2. **Model auto-selection across ≥2 task types** (e.g., coding request vs document summary routed differently).
3. **One agentic task end-to-end**: read a scanned inspection report → extract key findings → draft an approval note as a Word file.
4. **A coding task run and verified in a sandbox.**
5. **A multimodal task** (image / scanned document understanding).
6. **Proof of no external calls** — via logs or a visible network monitor. *"That's the actual proof of the sovereign claim, not just a statement of it."*

Plus one architectural requirement from the Description: **new open-weight models must be addable later without redesigning the system.**

### 1.2 First-principles decomposition (F1–F8)

Eight non-negotiable facts, each of which *forces* something into existence:

| # | Fact | What it forces |
|---|---|---|
| F1 | Data legally **cannot leave the premises** | Everything on-prem. No cloud APIs, no telemetry. **Sovereignty is a system property, not a toggle** |
| F2 | Compute is **finite** (8–24 GB VRAM) | Quantized models; not all resident → **someone must route** → "auto model selection" is capacity management, not a gimmick |
| F3 | Open-weight space **moves fast** | Models behind an abstraction + registry. Adding a model = registering weights, not rewriting code |
| F4 | Industrial inputs are **paper-born** | OCR + VLM + layout-aware parsing. **Text-only RAG is insufficient** |
| F5 | Users' outputs are **files**, not chat replies | docx/pptx/xlsx generators as first-class agent tools |
| F6 | Trust must be **provable**, not asserted | Visible network monitor + immutable logs, **in the demo, not the appendix** |
| F7 | Users are engineers/officers, not ML engineers | Chat-style UI + file drop + citations; everything else hidden |
| F8 | Agents fail, hallucinate, run amok | Sandboxed execution, iteration limits, self-verification, full audit of every tool call |

**One-sentence essence:**
> Existing open-source tools each solve one layer (UI, inference, RAG, agents). Nobody ships the integrated, verifiable sovereign loop: task → auto-model-selection → agentic tool use on multimodal industrial inputs → file deliverables → provable zero-egress. **Build that loop; assemble the layers, don't reinvent them.**

### 1.3 Why "auto model selection" is load-bearing (say this to judges)

- Finite VRAM → resident-model budget → **routing is capacity management**
- Task heterogeneity → a 32B reasoner wastes capacity on "summarise this memo"; a 4B fast model can't do multi-step code → **routing is quality-per-watt optimization**
- Model churn → the router insulates users → **routing is future-proofing**
- **It's also an audit story**: every answer stamped "handled by model X because Y" — accountability a PSU needs

---

## 2. The Product

### 2.1 Short version

A refinery installs **one box or one server** with **no internet path to it, ever.** The differentiator: *the refinery's own staff define their own AI roles on day one.* The onboarding flow reads their SOPs, interviews their officers, and compiles roles as versioned files the organisation owns. **Adding a role = dropping a folder. Adding a model = adding a line.**

### 2.2 Three layers — all three required

| Layer | Why it exists | How it's proven |
|---|---|---|
| **Capability** — multi-model registry + capacity-aware router, governed agent loop, tool layer, real deliverables | *"nothing deployable exists that industrial users can actually work with"* | Four demo flows run live, twice, unattended |
| **Permission** — provable zero egress, hash-chained audit, refusal-on-no-evidence, role-scoped tools, autonomy gates | *"the PS states the proof is the sovereign claim, not a description of it"* | Live egress attempt → red witness event; chain green, RED after tampering |
| **Ownership** — onboarding wizard → Role/Skill Compiler → versioned role bundles + evals + human approval | *"Without this it stays a pilot demo"* | Compile a working role from SOPs live, in minutes, without touching code |

> **Competitors in this PS ship layer 1 and assert layer 2. Layer 3 is close to unclaimed territory.**

### 2.3 The real competitor

Engineers **do paste confidential data into public tools anyway.** The product doc names this bluntly: *"This is the real competitor, and the PS says so out loud."* The job is therefore not "be compliant" — it is to **"make the on-premises path fast and good enough that nobody wants the illegal shortcut."**

---

## 3. The Innovations

### 3.1 Locked innovations (docs/02 §4)

1. **Roles as data, not code (Role/Skill Compiler).** The org authors its own workforce from its own SOPs. *Nothing in the competitor analyses does this; it converts a feature into a product.*
2. **Deterministic-policy-first governance.** Denials and filesystem confinement enforced in code **before any tool runs**; model judgment only as escalation. Stronger for a PSU than a closed classifier because it is auditable line-by-line.
3. **Evidentiary sovereignty (three layers).** Network topology + firewall LOG + per-process Falco event + hash-chained audit + Verify button + deliberate-failure test. *Competitors assert sovereignty; we hand over evidence and invite the jury to break it.*
4. **Honesty engineering as a feature.** `ILLEGIBLE` markers, degraded-mode banners, "NOT ENFORCED on this host" over fake green, indicative-eval headers, "what we do NOT claim". *Guaranteed-success demos are cheap; ours sometimes fails on purpose, which is what makes the successes credible.*
5. **Configuration as a first-class artefact.** Tier, knowledge sources, guardrails, roles, model ladder — versioned files a plant can diff quarterly like a procedure.
6. **Keep control in code; let the model supply only the fuzzy judgments.** Routing confidence, tool gating, thresholds and side effects are code; semantic judgment is the model. (The cloud API that inspired these patterns is never called — calling it would break the air-gap.)

### 3.2 NEW-T1/T2/T3 — shipped as code, not prose ✅

| ID | Name | What it actually does |
|---|---|---|
| **NEW-T1** | Tiled read + double-read verifier | A page is read in overlapping horizontal bands, then read again independently at a different temperature |
| **NEW-T2** | Cross-model agreement on *values* | Agreement on **normalised extracted values** (4.5 mm/s == 4,50mm/s). **A single contested value fails the check on its own**, regardless of ratio — one wrong measurement in a signed approval note is worse than one blank cell |
| **NEW-T3** | Pre-flight plan validator | Plan checked against role budget, tool grants, write conflicts, dependency cycles, critical path and wall clock **before** approval, and **re-checked after an operator edit**. Refuses with `422 PLAN_PREFLIGHT_BLOCKED` + an audit record |

**Two real defects were found and fixed while testing NEW-T3:** the approve path read a non-existent field `body.allow_step_editing`, so *any* step edit crashed with `AttributeError`; and the OKF citation path emitted a bare filename rather than a path a reviewer can open.

### 3.3 The honesty contract (most distinctive asset)

Standing rule 1: **`ILLEGIBLE` over guesses. "NOT ENFORCED on this host" over fake green.** The system "prefers to *look broken over looking right*." Implemented, not just declared:

- `audit.checkpoint()` returns a `limitation` field stating the anchor is on the same disk as the trail, so an operator with write access to both can rebuild both
- `api/health` returns `"network_probe": "not performed"` rather than implying a probe
- The Model-reasoning UI toggle is labelled *"These are decision traces, not hidden chain-of-thought. The loop never requests private reasoning"*
- The hardware scan refuses to invent a speed figure for an unrecognised GPU — it returns no estimate and says why

## 4. Tech Stack — with the reason each piece is there

### 4.1 Runtime

| Component | Version | Why this one |
|---|---|---|
| **Python** | 3.11 | Sandboxed container base is `python:3.11-slim` |
| **FastAPI** | ≥0.110 | Dominant backend in this PS field; native async for the NDJSON stream |
| **Uvicorn** | ≥0.29 | ASGI server, `[standard]` extras |
| **Ollama** | **≥0.12.7 required** | Local model server. ⚠️ Older versions fail the Qwen3-VL vision lane *silently* — found by verification, pinned deliberately |
| **Bun** | 1.4.2 | Build + test runner for the UI |
| **TypeScript** | ^7.0.2 | `tsc --noEmit` as the type gate |
| **GSAP** | ^3.15.0 | UI animation, **bundled locally, never from a CDN** |
| **Docker + Compose** | — | Airlock network topology (`internal: true`) |
| **nginx:alpine** | — | The only published component; sole bridge to the host |
| **qdrant** | latest | In compose ⚠️ **no code path uses it yet** |
| **Falco / Zeek** | — | Per-process egress witness. ⚠️ **`/ws/radar` planned, not built** |
| **python-docx / python-pptx / openpyxl** | — | Deliverable generators |
| **argon2-cffi** | ≥23.1 | Password hashing (Argon2id) |

### 4.2 Model registry — all entries carry a recorded licence

| Model | VRAM | Status | Licence | Devices | Role |
|---|---|---|---|---|---|
| `qwen3:4b-instruct` | 3 GB | approved | Apache-2.0 | gpu, cpu | Fast lane + L2 judge + **T0 CPU-only lane** |
| `qwen3:4b` | 3 GB | **retired** | Apache-2.0 | gpu, cpu | Superseded by the instruct refresh |
| `qwen3:8b` | 6 GB | approved | Apache-2.0 | gpu | General/reasoning, T1 tier |
| `qwen3:14b` | 10 GB | approved | Apache-2.0 | gpu | Heavy lane, 16–24 GB tiers |
| `qwen2.5-coder:7b` | 6 GB | approved | Apache-2.0 | gpu | Coding lane |
| `qwen3-vl:4b-instruct` | 4 GB | approved | Apache-2.0 | gpu | **Vision lane** + OCR fallback |
| `qwen3-vl:8b` | 7 GB | approved | Apache-2.0 | gpu | Vision for 8 GB+ |
| `qwen3-embedding:0.6b` | 0 | approved | Apache-2.0 | **cpu** | CPU-resident embedder; never competes for GPU |
| `paddleocr-vl:0.9b` | 1 GB | **pending** | Apache-2.0 | gpu | ❌ Not integrated |
| `phi4-mini-instruct:3.8b` | 0 | **pending** | MIT | cpu | ❌ Not integrated |

**Placement as data, not code.** `devices: [gpu] | [cpu] | [gpu, cpu]` is what lets one codebase span a CPU-only laptop, a single 6 GB card, and a pooled server **without a code fork.**

🌐 **Verified externally** (Ollama tag listings + HuggingFace model cards): Qwen3-VL-4B-Instruct **Apache-2.0** · Qwen3-Embedding-0.6B **Apache-2.0** · Phi-4-mini **MIT** · sarvamai/sarvam-30b **Apache-2.0** (32.15B params, 21 Indic languages, no Ollama entry → llama.cpp sidecar needed).

### 4.3 Routing decision engines

| Engine | Status | Note |
|---|---|---|
| **Laya** (NandhaKishorM/laya, Apache-2.0) | ✅ Built, **off on this host** | L1 semantic classification. Single typed-choice forward pass, ~33 ms CPU. `LAYA_ENABLED` tri-state: `auto` (default — use if installed, else keyword classifier) / `1` (**refuse** if missing) / `0` (never) |
| **Needle** (cactus-compute/needle) | ❌ `not-integrated`, **deliberately rejected** | Evaluated as a second L1 opinion. The L1 slot is a single typed-choice call; Needle's retrieval-augmented answering duplicates `kb_search` + the L2 judge while adding a second runtime to justify |

**Why Laya is quarantined from `requirements.txt`:** it pulls **torch**, and a CPU-only PSU must install the base app without a multi-gigabyte ML stack. It lives in `orchestrator/requirements-routing.txt` as an explicit opt-in.

### 4.4 Dependency hygiene

`requirements.txt` (base) · `requirements-routing.txt` (Laya/torch, opt-in) · `requirements-dev.txt` (pytest). **No new runtime is admitted without a PS criterion** — every dependency is another thing that must prove it never phones home.

---

## 5. Architecture

### 5.1 System shape

```
Browser (KARKHANA UI, self-hosted)
   │  session cookie + CSRF
   ▼
Edge proxy (nginx — the ONLY published component, 127.0.0.1:8080)
   ▼
Orchestrator (FastAPI, 21 endpoints)        ┌─ airlock network (internal: true)
   ├── router:   L0 rules → L1 Laya/classifier → L2 judge → registry
   ├── agent loop: ReAct, NDJSON stream, plan gate
   ├── policy gate: deny-before-tool, path confinement
   ├── tools (5 families): fs · exec_sandbox · kb_search · ocr_vision · gen_docs
   ├── hardware scan: 4-axis model fit with shown arithmetic
   └── audit: SHA-256 hash chain + separate head anchor
                    │
                    ▼
              Ollama (N models, registry-driven)
```

### 5.2 The cascade (the headline differentiator)

| Stage | Engine | Role |
|---|---|---|
| **L0** | Deterministic rules | Attachment type + keywords. A clear signal **never reaches a model** |
| **L1** | Laya (if installed) else keyword classifier | 8 frozen task classes. An uncalibrated answer is escalated, never final |
| **L2** | LLM judge (`qwen3:4b-instruct`, temp 0.0) | Only when L1 confidence < 0.5 |
| **Placement** | Hardware probe | CPU / hybrid / GPU lane before any checkpoint is chosen |
| **Policy** | Persona bundle | **The gate reads `role.yaml` only. `workstation.yaml` is presentation** |

Every decision emits a human-readable reason into the audit chain.

### 5.3 Code inventory — verified 2026-09-27

**31 Python modules, 21 API endpoints, 3 reference roles, 77 tests.**

| Area | Modules |
|---|---|
| Hardware scan | `hardware.py` (largest, 65 KB) |
| API surface | `main.py` (38 KB, 21 routes) |
| Agent runtime | `agent/loop.py`, `agent/prompts.py` |
| Routing | `router/{router,classifier,rules,laya_engine}.py` |
| Governance | `policy.py`, `roles.py`, `security.py`, `planner.py` |
| Evidence | `audit.py`, `artifacts.py`, `runs.py` |
| Knowledge | `kb/okf.py`, `tools/kb_search.py` |
| Vision | `tools/ocr_vision.py` |
| Deliverables | `tools/gen_docs.py` |
| Sandbox | `tools/exec_sandbox.py` |
| Config | `config.py`, `registry.py`, `system.py`, `llm.py` |

### 5.4 The 21 endpoints

`GET` · `/` · `/api/health` · `/api/auth/status` · `/api/me` · `/api/roles` · `/api/roles/diagnostics` · `/api/registry` · `/api/system` · `/api/artifacts` · `/api/artifacts/{id}/download` · `/api/activity` · `/api/audit` · `/api/audit/verify` · `/api/audit/checkpoint` · `/api/runs/pending`
`POST` · `/api/auth/{setup,login,logout}` · `/api/chat` · `/api/chat/plan` · `/api/upload` · `/api/hardware/scan` · `/api/sovereignty/drill`
`GET` · `/api/roles/catalogue` (admin) — the role compiler's grant menu and the organisation ceiling
`POST` · `/api/roles/{draft,install,approve}` (admin, CSRF) — compile a role, install it as a draft, grant authority

### 5.5 Security posture — every item attacked, every item held

An adversarial pass was run against this code rather than reading it and hoping:

| Attack | Result |
|---|---|
| 15 path-traversal vectors (`..`, absolute, UNC, device, null-byte, ANSI, deep-nest) | ✅ All blocked; resolved paths always inside the workspace root |
| Symlink escape out of the workspace | ✅ Blocked — ⚠️ **not testable on Windows** (no symlink privilege) |
| Audit record tampering | ✅ `valid=false`, exact failing record id reported |
| Audit chain rebuild / suffix truncation | ✅ `truncated=true` via the separate head anchor |
| Append to a corrupt audit tail | ✅ Refused — the trail will not bury damage under a new record |
| Unauthenticated API access | ✅ 401 on every protected route |
| Missing CSRF token on a write | ✅ 403 |
| Cross-step code execution outside `outputs/` | ✅ Blocked |
| Agent raising its own step/wall-clock budget | ✅ Capped by host config; a role may ask for less, never more |
| Sandbox execution outside Docker mode | ✅ Fail-closed with a stated reason |

**Session model:** Argon2id (64 MiB, t=3, p=2) · opaque 32-byte session tokens, **only SHA-256 digests persisted** · HMAC-derived CSRF bound to the session · `HttpOnly`, `SameSite=Strict`, `Secure` in the deployed compose · login rate limit 5 failures / 300 s · single-admin first-run setup with **no public registration surface**.

### 5.6 The audit chain

Every record carries the hash of the record before it, so an edit, reorder or deletion **inside** the chain breaks verification at a known record. Because an attacker who can rewrite the whole file could rebuild a shorter chain, the head is also written to a **separate anchor file** after every append — so truncation is detectable too. `checkpoint()` publishes the head digest and states its own limitation rather than implying more assurance than exists.

---

## 6. The Hardware Scan

Built in-house after studying [llmfit](https://github.com/AlexsJones/llmfit) (MIT, Rust CLI). **No llmfit code, dependency or binary is vendored.** What was taken is the *discipline*: llmfit's distinguishing property is that "every estimate ships its inputs." The catalogue is our own `models/registry.yaml`, which is also what keeps this air-gap clean.

### 6.1 What it does

- **`detect()`** — CPU name/cores + `avx2`/`avx512`/`fma`/`sse4_2`; total **and** free memory; every accelerator (nvidia-smi + Apple Metal); disk; live Ollama probe. *Every leaf is a measured value or the literal string `"unavailable"` — there is no third state in which a probe failed and a number appeared anyway.*
- **`score()`** — four axes: **memory 40% · speed 25% · quality 25% · context 10%**, returning the arithmetic behind every score.
- **`recommend()`** — primary + fallback per PS task class, never recommending something that will not fit, and saying why a lane is empty.
- **`install_plan()`** — the exact `ollama pull` command plus an air-gap-aware note. On an air-gapped host it will **never** claim a model "will download automatically"; `SWB_OFFLINE=1` switches the note to offline staging.

A real basis string from this host:

> *weights 3.0 GB (registry vram_gb = the Q4_K_M on-disk size the LOCK manifest verified) + KV 0.36 GB [derived: 3.0 GB × 0.12 KV ratio × (4096/4096 ctx). ModelEntry stores no layer/head config, so this is the 8B-class f16-KV rule of thumb, not a measured allocation; assumes f16 KV]. Compared against 0.0 GB free VRAM and 2.6 GB free of 15.7 GB RAM. **ESTIMATE from detected memory, not a measured load test.***

### 6.2 Why it streams

The scan shells out to nvidia-smi/CIM and polls Ollama, which takes seconds. A blank screen reads as a hang, so `POST /api/hardware/scan` streams NDJSON and the wizard renders each step as it arrives. Probes run in a threadpool so a scan cannot stall the event loop for every other request.

**Measured on this host (no GPU, no Ollama, 2.5 GB free RAM):** `1/6 lane(s) assigned, 5 with no fitting model`. The low free RAM is why so few fit — **the tool being right, not a bug.**

---

## 7. Competition

### 7.1 The field — 11 teams torn down from video evidence

| # | Team / product | Stage | Threat |
|---|---|---|---|
| 1 | **Tech Byte — "Sovereign AI"** | Local web RAG, dual-mode | MED |
| 2 | **CoreOne Workbench** | Local web app, single Qwen2.5-8B | LOW |
| 3 | **REFINE — Sovereign Appliance v5.7AR** | Containerised air-gapped CLI | HIGH |
| 4 | **Dravix.AI** | Self-hosted LangGraph FSM workbench | **CRIT** |
| 5 | **SAGE** | AI-generated concept video | NEGL |
| 6 | **AIDUO** | Slides only | NEGL |
| 7 | **AIRGAP** | Local web platform: hybrid RAG + SHA-256 ledger + calibrated refusal | HIGH |
| 8 | **KRYPTO** (Team Manipulators) | 3-model Ollama, router, dual OCR+VLM agreement | **CRIT** |
| 9 | **Sovara AI** (Team T6) | Slides only | NEGL |
| 10 | **Cortex** (Team Raptor) | Local MERN + Ollama | LOW–MED |
| 11 | **INFINOVA** | NL objective → JSON DAG compiler + RBAC gates | **CRIT** |

*Three of the eleven have no running software (SAGE is a generated concept video; AIDUO and Sovara are slide decks). **Eight running systems is the honest denominator for any capability claim.***

> **The denominator moves in this repo and that is a defect.** The teardown covers 11 teams; the repo map describes `analysis.txt` as 12 recorded videos. Both cannot be the count of competitors. A "census" claim drawn from a convenience sample of one cohort, with the denominator unstable, is not a defensible claim — so §7.3 no longer uses counts at all.

### 7.2 The universal baseline (table stakes — match or look unfinished)

1. Local quantized **Qwen2.5 family via Ollama**
2. "Air-gapped / zero-egress" **branding** — all of them
3. **RAG** over documents with some citation story
4. A **dark polished enterprise UI** — field floor ~5.5, leaders 9.5+
5. **FastAPI** (dominant) or Node/Express

### 7.3 The five white-space gaps — stated as capability, not as a count

> **These claims no longer carry a denominator, on purpose.** A "0 of 11" census drawn from
> 11 recorded videos — 3 of them slide decks — is weak evidence with a large downside: one
> counterexample destroys it *and* every other number quoted beside it. A judge who has seen
> thirty submissions has a larger sample than we do and needs only one. So the claim is now
> **what we built**, and whether anyone else has shown it.

| Capability | What we observed in the field | Ours |
|---|---|---|
| **Role Foundry** — a versioned role the org owns, diffable quarterly, with tool grants and budgets bound to it | INFINOVA came closest, compiling a one-off DAG. *A DAG compiles and executes; a role must be approved.* | ✅ 3 seeded bundles the policy gate really enforces. ⚠️ **compiler backend NOT BUILT** — see the distinction below |
| **`ILLEGIBLE` honesty on damaged scans** | KRYPTO scores agreement but still guesses when both models disagree | ✅ NEW-T2 fails on a single contested value |
| **Files + hash-chain + sandbox in ONE system** | Dravix has files+sandbox but mutable logs; AIRGAP has the chain but no files; KRYPTO has files+chain but no live sandbox | ✅ all three, cross-verified |
| **Live per-process egress witness while connected** | REFINE proves by *killing Wi-Fi*; nobody showed a witness with the link up | ⚠️ designed, **unproven on Linux** |
| **`.pptx` deliverable** | named by the PS; not seen in the recordings | ✅ verified generating |

**The defensible Role Foundry distinction is lifecycle, not capability** — three axes that
survive challenge: **artifact** (a versioned file the org owns, vs an ephemeral plan that
lives for one task) · **governance** (eval + human approval + version pin *before* a role may
run, vs compile-and-execute) · **runtime binding** (§5.2: the policy gate reads `role.yaml`
and nothing else, so the role is the enforcement input, not a prompt).

**Stage line that holds up:** *"INFINOVA compiles a plan. We compile an employee — job
description, permissions, a probation eval, and a signature."*

> ⚠️ **But the compiler backend is NOT BUILT (§9.2), so do not demo the compile.** Demo the part that is real: three versioned bundles, and the policy gate refusing a tool the role was never granted. That is live, true, and governance-flavoured — and far stronger than an unbuildable 30-second compile.

### 7.4 Where they beat us — say this out loud

1. **Aesthetics bias** — a generalist panel rewards polish. Dravix 9.8 / KRYPTO 9.6 vs our target 9.5
2. **Agreement-score dazzle** — KRYPTO's 96.8% number is compelling to a technical judge. *Adopt the score AND add `ILLEGIBLE` — agreement is evidence, honesty is safety.*
3. **Tamper-sim steals the security narrative** — AIRGAP shows a live tamper simulation. **This is a 1-day feature that wins a 5-second proof.**
4. **Systems bias** — a security judge dismisses web UIs. Keep the split terminal (`ollama ps` + `nvidia-smi`) and the firewall witness on stage.
5. **RBAC gate steals governance** — INFINOVA. Demo a blocked operator approval → supervisor sign-off, tied to the hash chain.
6. **Latency** — our heavy lane answers in ~35 s vs their 7B in seconds. **Pre-warm; never route a judge question to a cold lane.**

### 7.5 Counter-positioning lines — **only these, and only after rehearsing**

Each line below is a claim the build can support **on the day**. Lines that describe
unbuilt features were removed after review: a scripted line pointed at your own gap is
worse than no line at all, because it invites the judge to request the one thing you
cannot do.

- *"Ask every team here to prove zero egress — we brought the monitor."* Then run the drill. **This is the whole strategy in one sentence:** the burden moves to the field, and you are the only team that can comply.
- *"An audit log in a standard database is legally meaningless. Ours is hash-chained — edit a line and verification breaks. Ask who can rewrite the whole file: we publish that limitation ourselves, in the product."* ✅ true **as qualified** — the old unqualified version contradicted our own `limitation` field.
- *"When the sheet is oil-stained, guessing causes explosions. We emit `ILLEGIBLE` and halt for human sign-off."* ✅ true — NEW-T2 is code.
- *"Here are three versioned role bundles, and here is the policy gate refusing a tool this role was never granted. The refusal is in the audit chain."* ✅ true — **replaces** the old "compile a role in 30 seconds" line, which described an unbuilt backend.
- *"It's running on this workstation right now."* ✅ true, once validated on the target OS.

**Removed as unbacked:** the "live socket monitor" claim (`/ws/radar` is PLANNED, not built) and the "30-second role compile" (backend NOT BUILT). Neither should ever reach a presenter.


> ⚠️ **Honest caveat on this section.** The competition docs are a snapshot of 11 recorded videos from **one cohort**. They are excellent for the demo but are **not a market study**, and three of the eleven have no running software — so "0 of 11" is weaker evidence than it sounds. Treat the white-space claims as **hypotheses to test, not established fact.**

---

## 8. Build History

### 8.1 Git history (7 commits, 2026-09-26 → 27)

```
7be39e8  Fix the scan console properly: measure the render, not the stylesheet
3f50348  Fix the wizard step layout: full-width console, one padding scale
6e6755f  Add a real hardware scan, built in-house, to the onboarding machine step
26edabc  Remove the temporary commit-message file that was staged by mistake
e6f5fd4  Make LAYA_ENABLED=1 mean what the docs say it means
2c765fe  Close the Laya gap, fix an audit-anchor bug, harden the deploy
b4c2e8f  Initial commit: KARKHANA sovereign on-prem agentic workbench
```

### 8.2 The four defects worth recording

**1. The repository had zero commits and 17 untracked source files.** `main.ts` imports `./state` and `./views`; both were untracked, along with `roles.py`, `planner.py`, `runs.py`, `artifacts.py`, `laya_engine.py`, `kb/okf.py` and the two largest test suites. **A clone could not build.** The committed bundle *would* have served, which is exactly what made it dangerous. Also found: a **live credential** (a tempmail session token) staged in version control. Fixed and gitignored; **the token itself still needs rotating.**

**2. `audit.ANCHOR_PATH` was bound at import time.** Because the trail is operator-configurable and the tests redirect it per test, a redirected trail still wrote its anchor to the *real repository file*. Two tests fought over one anchor and the second append was refused as tampering. **The visible symptom looked like flaky tests and would have been filed as such** — the audit chain was correctly refusing to append against a state nobody had tampered with. Now derived per call.

**3. `gen_docs.excel_table` and `ppt_outline` imported without an `ImportError` guard** while their sibling `approval_note` had one. On a host missing the libraries this *raised* instead of returning a tool result, so the agent loop saw a crash rather than a refusal.

**4. `LAYA_ENABLED=1` was documented as strict but shipped identical to `auto`.** Caught by a documentation pass, not by a test. Fixed with `LAYA_REQUIRED` + 2 tests.

### 8.3 A correctness note about the test suite

**`python -m unittest discover` silently under-collects.** Two of the suites are bare pytest-style functions rather than `unittest.TestCase` classes, so the discoverer runs a subset and still prints `OK` — a green run that was **not evidence**. `python -m pytest tests -q` is the single documented entry point.

---

## 9. Current Verification Status

### 9.1 What was run on this host ✅

| Check | Result |
|---|---|
| Backend suite | **77 passed** (27 agent-loop · 4 api-security · **5 repo-integrity** · 14 router · 27 workbench-api) |
| UI tests | 5 passed |
| Type gate `tsc --noEmit` | Clean |
| Build reproducibility | `bun run build` reproduces the committed bundle byte-for-byte |
| Clean clone | Clones, installs, builds, 77/77 pass, 0 secrets |
| Deliverable generators | `.docx` / `.xlsx` / `.pptx` all really written to disk |
| Adversarial security pass | All 10 attack classes held |
| Scan endpoint | 401 unauth, 403 no-CSRF, NDJSON well-formed across all 10 events |
| Runtime | Health 200 at `http://127.0.0.1:8000` |

**The suite leaves no `logs/audit.jsonl` in the repo** — proof the tests are genuinely isolated.

### 9.2 What is NOT proven ⚠️

| Claim | Why it is open |
|---|---|
| **C1 local deployment** | No GPU host has ever run this |
| **C3 scan → findings → Word** | Generators verified; **the VLM's own reading quality is unverified** |
| **C4 sandboxed code run** | Fail-closed and tested; **no live Docker execution** |
| **C5 multimodal** | PaddleOCR unbuilt; **no real read has run** |
| **C6 zero egress** | The one claim with **zero automated coverage** — `monitor/setup-firewall.sh` and the compose airlock are untested outside Windows |
| **Laya's real accuracy** | The routing *contract* is proven; the *checkpoint's* behaviour is not |
| **The `eval/` harness** | ❌ Does not exist, yet R-X-6 promises "every number reproducible by a judge" |
| **sympy step-shown calculations** | ❌ Not in requirements (R-X-2) |
| **Role Compiler backend** | ❌ Wizard is a shell; compile/eval/approve specified, unbuilt |

> **The docs were pre-emptively honest about all of this.** `docs/00-LOCK.md` carries a "NOT verified — do not claim" register and appends a dated amendment row whenever reality moves. That register is the single most valuable artifact in the repo.

---

## 10. Requirements Traceability

Six PS criteria (C1–C6), 29 requirements, 6 cross-cutting. Full catalogue with acceptance tests: `sovereign-workbench/docs/02-requirements-and-innovation.md`.

| Criterion | Requirements | Status |
|---|---|---|
| **C1** local deployment | R-C1-1…4 (tiered profiles, 6 GB gate, SSD staging, offline bundle) | ⚠️ Code yes, proof no |
| **C2** model auto-selection | R-C2-1…4 (registry-driven, cascade, calibrated confidence, fallback chain) | ✅ + ⚠️ eval harness missing |
| **C3** agentic end-to-end | R-C3-1…3 (plan gate, budget caps, role-scoped tools) | ✅ hermetically tested |
| **C4** sandboxed coding | R-C4-1…3 (network-none, verify-before-final, hermetic tests) | ✅ policy · ⚠️ no live run |
| **C5** multimodal | R-C5-1…3 (VLM lane, `ILLEGIBLE` invariant, OCR decision) | ⚠️ lane wired, reader unverified |
| **C6** provable sovereignty | R-C6-1…5 (audit shaping, hash chain, witness, grounding guardrail, failure drill) | ✅ 4 of 5 · ⚠️ witness untested |
| **Cross-cutting** | R-X-1…6 (grounding, doc generation, onboarding, 3 roles, drills, no fake dashboards) | 4 of 6 complete |

**Three reference roles seeded as data:** `maintenance-approval-drafter` · `inspection-drawing-reviewer` · `internal-tools-engineer`

---

## 11. Operating It

### 11.1 Local development

```bash
ollama pull qwen3:4b-instruct && ollama pull qwen3:8b && ollama pull qwen2.5-coder:7b \
  && ollama pull qwen3-vl:4b-instruct

cd sovereign-workbench
bun install && bun run build
pip install -r orchestrator/requirements.txt
pip install -r orchestrator/requirements-dev.txt      # pytest
python -m uvicorn orchestrator.main:app --port 8000

python demo/make_sample_docs.py
python kb/ingest.py demo/seed
python -m pytest tests -q                            # the ONE test command
```

Optional semantic lane: `pip install -r orchestrator/requirements-routing.txt`
UI: **http://127.0.0.1:8000** — first visit lands on the setup wizard.

### 11.2 Sovereign deployment

```bash
docker build -t swb-sandbox:latest sandbox/
docker compose -f docker/docker-compose.yml up -d --build
sudo bash monitor/setup-firewall.sh                  # layer 2: default-deny + LOG
watch -n1 'dmesg | grep SWB_BLOCKED_EGRESS | tail'   # layer 3 witness
# UI on http://127.0.0.1:8080
```

### 11.3 Offline bundle (venue insurance)

```bash
docker save ollama/ollama nginx:alpine qdrant/qdrant python:3.11-slim \
  swb-sandbox:latest swb-orchestrator:latest -o bundle/images.tar
tar -cf bundle/models.tar ~/.ollama/models
pip download -r orchestrator/requirements.txt -d bundle/wheels
```

### 11.4 Key environment variables

| Variable | Default | Meaning |
|---|---|---|
| `VRAM_BUDGET` | 16 | GB budget used for placement |
| `SWB_PROFILE` | auto | `cpu` / `hybrid` / `gpu` operator override |
| `LAYA_ENABLED` | auto | `auto` / `1` (strict) / `0` |
| `SANDBOX_MODE` | disabled | `docker` enables isolated code exec |
| `COOKIE_SECURE` | 0 | **Must be 1 when deployed** — the compose file sets it |
| `SWB_OFFLINE` | unset | `1` declares an air-gapped host; changes staging notes |
| `MAX_STEPS` / `MAX_WALL_CLOCK_S` | 12 / 900 | Hard ceilings a role cannot raise |
| `HF_HOME` + `HF_HUB_OFFLINE` | — | Required for Laya on an air-gapped host |

---

## 12. Repository Map

```
sihe/
├── MASTER_README.md              ← you are here
├── REVIEW_PROMPT.md              ← adversarial review protocol
├── PRODUCT.md · REQUIREMENTS.md · ARCHITECTURE.md
├── IMPLEMENTATION_PLAN.md · ONBOARDING_AND_WORKSTATIONS.md · USER_GUIDE.md
├── PS26117-sovereign-agentic-ai-workbench-dossier.md
├── PS26117_AUDIT_REPORT.md       ← self-audit; B+/A-, team-size finding since resolved
├── analysis.txt                  ← 12 recorded demo videos, timestamped
├── _sih_venue_report.txt         ← precedent: what SIH judges actually asked
│
├── domination/                   ← research & strategy package (graded 9.1/10)
│   ├── research/     problem brief · domain report · 27-row source ledger
│   │                 market data · risks register · trends watchlist
│   ├── competitors/  11-team teardown · landscape · synthesis matrix
│   │                 gap→task map · jury Q&A prep · inventory · feature CSV · deep dives
│   ├── strategy/     innovations · differentiation/moat · MOOT/MVP/MMP scope
│   ├── scorecard/    weighted rubric, 3 grades
│   ├── validation/   self-review · user-findings validation
│   ├── build/        backend · frontend · tech-stack · onboarding · usage guides
│   └── architecture/ process flows + 16 rendered mermaid diagrams
│
└── sovereign-workbench/          ← the product
    ├── orchestrator/    31 Python modules (hardware.py is the largest)
    ├── frontend/src/    Bun/TypeScript source
    ├── ui/              built, self-hosted assets (what ships)
    ├── models/registry.yaml   10 entries, placement as data
    ├── roles/           3 reference role bundles
    ├── kb/              ingest + OKF curated concepts
    ├── tests/           5 suites, 77 tests
    ├── docker/          airlock compose · offline bundle
    ├── monitor/         firewall script + witness design
    ├── gpu-host/        RunPod bootstrap / staging / tunnel scripts
    ├── sandbox/         isolated code-exec image
    └── docs/            00-LOCK · 01 research · 02 requirements · 03 backend
```

---

## 13. Known Risks

| # | Risk | Severity | Mitigation | Status |
|---|---|---|---|---|
| R1 | **PS text unverified** — flows from a third-party aggregator | **CRIT** | Re-verify against `sih.gov.in` before the deck | ❌ **Open — highest priority** |
| R2 | Zero-egress claim unproven on the target OS | **CRIT** | Rehearse the drill on the actual deploy OS | ❌ Open |
| R3 | PaddleOCR-VL: official serving path wants CUDA 12.6 + vLLM; no official GGUF confirmed | HIGH | Validate on NVIDIA, else declare Qwen3-VL-4B sole vision model | ⚠️ Decided, unvalidated |
| R4 | Cold lane load 30–90 s on a 6 GB card with 4–5 lanes swapping | HIGH | Pre-warm; `OLLAMA_KEEP_ALIVE`; never route a judge question to a cold lane | ⚠️ Documented |
| R5 | Bundle size 20–40 GB vs the team's 17.6 GB free | MED | Reconcile the recovery plan with the guide's promise | ❌ Open |
| R6 | Model licences must be re-checked per weight for internal PSU use | MED | Registry records licence per entry; per-weight review before productising | ✅ Registry + caution |
| R7 | `qdrant` runs in compose with no code path using it | LOW | Remove, or implement the hybrid lane | ❌ Unused |
| R8 | SIH 2026 team-size rule (exactly 6, min. 1 female) | HIGH | Plan text corrected 2026-09-26 | ✅ Plan fixed; **roster itself unverified** |
| R9 | Dev box GPU is a "phantom" dGPU (Code 43/45) | MED | Validate on the RunPod box, not this laptop | ✅ Handled |
| R10 | **Single point of failure:** the sovereignty claim rests on Falco or firewall LOG working on the venue OS | **CRIT** | Layered fallback (dmesg + firewall LOG); rehearse on the real OS | ❌ Open |
| R11 | Live credential found staged in version control | HIGH | Untracked + gitignored | ✅ Repo clean · ⚠️ **token must be rotated** |

---

## 14. What Ships vs What Is Roadmap

**Scope contract — ships and is demonstrated live:**
capacity-aware router with reasons · governed agent loop · file IO · sandboxed+verified code exec · cited KB search · OCR/vision · docx/pptx/xlsx generation · scan → findings → Word note · coding verified in sandbox · multimodal · egress witness + hash-chained audit + Verify · onboarding → Role Compiler + 3 reference roles · offline bundle · CPU-only mode · failure drills

**Roadmap — never claimed as running:** GPU pooling/multi-node · NAS-streamed 744B–2.8T async lane · CubeSandbox + L7 egress · corpus-scale fine-tuning · RBAC/SSO/LDAP/retention · hundreds of roles

> **Blurring this line loses the "show me it running" question — the most common jury ask.**

**Burned from the product (do not resurrect):** any cloud decision API · any cloud LLM or hosted memory · browser/web automation (ego-lite) · cloud-API tutorial packages · odysseus/agenticSeek as components (AGPL/GPL) · OpenHarness as a runtime (needs a cloud subscription) · a virtual terminal in place of the sandbox · C2PA claims

---

## 15. The Next Move

Four items, in order. Only the first two need a GPU:

1. **Validate Laya against the real checkpoint** — the routing contract is proven; the checkpoint's behaviour is not. One genuine classification trace turns the headline claim from tested-mock into fact. **Highest value per hour.**
2. **Run the egress drill on real Linux + Docker** — the sovereign claim has zero automated coverage. This is the claim that wins or loses the demo.
3. **Build the `eval/` harness** — ~30 labelled prompts → a calibration table. Without it, R-X-6's "every number reproducible" is an unbacked promise.
4. **Close R1** — verify the PS text against `sih.gov.in` before the deck.

**One action item outside the code:** a live credential was found staged in version control. It was untracked and `.gitignore` now blocks that class of file — **but the token itself must be rotated.** Untracking stops the leak; only the owner can invalidate the session.

---

*Compiled 2026-09-27 from the full repository. The verification markers in §0 are load-bearing: where this file says UNVERIFIED, do not claim it on stage. For an adversarial review of this document, see `REVIEW_PROMPT.md`.*
