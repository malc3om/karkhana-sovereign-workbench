# 00 — Architecture & Process Flows (all flows, every model lane)

**Scope:** every architectural flow and a process-flow diagram for **each model usage**, written as **editable Mermaid source** (fenced blocks below are the canonical source). **Rendered preview:** `diagrams/process-flows.html` (opens with internet; falls back to showing the source offline). **ASCII fallbacks** are inline so this document is readable without any renderer.

**Where the architecture comes from:** `ARCHITECTURE.md` (4-tier architecture, capacity-aware router, Role/Skill Compiler, loop governance, justified stack) and `PRODUCT.md` (three layers: Capability · Permission · Ownership). **CONFLICT:** the registry file (`sovereign-workbench/models/registry.yaml`) is absent from this workspace; model names below are taken from `ARCHITECTURE.md §4.3`.

---

## 1. The four tiers, one codebase (master architecture)

```
T3  MRPL PRODUCTION  (slideware + shipped config)
    GPU pool (vLLM/SGLang + Ray, or K8s device plugin)
    NAS: model store · artifact store · audit store · KB snapshots
    Capacity lane: colibri/Edge0-style streaming MoE (744B-2.8T) for OVERNIGHT BATCH only
----------------------------------------------------------------------------------
T2  SINGLE ON-PREM SERVER  (the "one GPU server" the PS names)
    1 x 24 GB GPU: mid reasoner resident + vision + embeddings
    DeepSeek-V4-Flash / GLM-Flash (streamed) as the async heavy lane
----------------------------------------------------------------------------------
T1  SINGLE WORKSTATION, MID-RANGE GPU  = THE DEMO TIER (criterion #1)
    6-8 GB: fast lane resident, code/vision swapped on demand
----------------------------------------------------------------------------------
T0  CPU-ONLY FALLBACK (venue insurance)
    <=4B models, batch-only, honest degraded-mode banner
==================================================================================
   every tier runs the SAME control plane:
   Router (capacity-aware) . Agent loop . Tool registry . Skill/Role compiler
   Sandbox . Memory . Audit chain . Egress witness . Registry (models + roles)
```

```mermaid
flowchart TB
  subgraph T1["T1 - Single workstation GPU 6-8GB (THE DEMO TIER)"]
    CP["Control plane: Router . Agent loop . Tool registry . Role compiler<br/>Sandbox . Memory . Audit chain . Egress witness"]
    FL["Fast lane: qwen3:4b-instruct (resident)"]
    CD["Code lane: qwen2.5-coder:7b (swap)"]
    VL["Vision lane: qwen3-vl-4b-instruct (swap)"]
    OCR["OCR lane: PaddleOCR-VL-1.6 (CPU)"]
    EMB["Embeddings: qwen3-embedding:0.6b (CPU)"]
  end
  subgraph T0["T0 - CPU-only fallback"]
    F0["phi-4-mini / qwen3:1.7b  (degraded-mode banner)"]
  end
  subgraph T2["T2 - single on-prem server 24GB (shipped config)"]
    R2["mid reasoner resident + vision + embeddings + async heavy lane"]
  end
  subgraph T3["T3 - MRPL production pool (roadmap)"]
    R3["GPU pool + NAS + streamed frontier MoE"]
  end
  CP --> FL & CD & VL & OCR & EMB
  T1 -.same codebase.- T0
  T1 -.config only.- T2
  T2 -.config only.- T3
```

---

## 2. End-to-end request & router flow (with the guard-before-tool gate)

```mermaid
flowchart TD
  U["User: drop file / type task"] --> R0["L0 rules: attachment/verb signal"]
  R0 --> R1["L1 classifier: keyword/embedding score -> task class + confidence"]
  R1 -->|ambiguous| R2["L2 judge: tiny model decides class (calibrated confidence)"]
  R1 -->|clear| R3
  R2 --> R3["L3 placement: does a model fit free VRAM/queue/node -> node,model,quant,ctx,lane"]
  R3 --> R4["L4 policy: is this role allowed this model/tool? interactive or async?"]
  R4 -->|downgrade| R3
  R4 -->|allow| PLAN["Emit PLAN card: steps, tools, model, KB sources, expected artifact"]
  PLAN --> GATE{"Human approves plan? (L1)"}
  GATE -->|deny| STOP["Stop; task -> queued; reason audited"]
  GATE -->|edit| EDIT["Edit steps (audited)"]
  GATE -->|approve| LOOP["Agent loop executes"]
  EDIT --> LOOP
  LOOP --> GT{"Guard-before-tool gate: policy_check(role, tool, args)"}
  GT -->|deny| BLK["blocked event -> observation (loop routes around; never crashes)"]
  GT -->|allow| TOOL["Tool runs"]
  TOOL --> OBS["Observation -> next step (budgets enforced)"]
  OBS --> DONE{"Stop condition met?"}
  DONE -->|no| LOOP
  DONE -->|verify pass| ART["Artifact generated + provenance sidecar + audit record"]
  DONE -->|fail| STOP2["Stop with reason (no-progress/tool-thrash/budget)"]
  BLK --> LOOP
```

**Step table**

| # | Stage | Actor | Output | Audit event |
|---|---|---|---|---|
| 1 | Task arrives | user | text + attachments | `task_created` |
| 2 | L0–L2 classify | router (code + tiny model) | task class + confidence | `router` |
| 3 | L3 placement | router | `{node,model,quant,ctx,lane}` | `router` |
| 4 | L4 policy | router | allow / downgrade / queue | `router` |
| 5 | Plan proposed | agent | Plan card | `plan_proposed` |
| 6 | Human gate | user | approve/edit/deny | `plan_approved`/`plan_edited`/`plan_denied` |
| 7 | Guard-before-tool | deterministic code | allow/block | `tool_gate` (+`blocked`) |
| 8 | Tool executes | tool layer | observation | tool-specific |
| 9 | Verify | verifier | pass/fail | `verify` |
| 10 | Deliverable | doc generator | artifact + sidecar | `export` |

---

## 3. Governed agent loop & policy gate (loop governance)

```mermaid
stateDiagram-v2
  [*] --> Plan
  Plan --> AwaitApproval: plan_proposed
  AwaitApproval --> Act: plan_approved
  AwaitApproval --> [*]: plan_denied
  Act --> PolicyGate
  PolicyGate --> Act: allowed (tool ran)
  PolicyGate --> Act: blocked -> observation
  Act --> Verify
  Verify --> Final: pass
  Verify --> Act: fail (one repair iteration)
  Act --> Stopped: budget/step limit
  Final --> [*]
  Stopped --> [*]
```

Autonomy ladder: **L1** every plan approved → **L2** reads immediate, writes/exec/send ask → **L3** scheduled unattended (verifier must have been right for a week). Budgets per role: max steps/tokens/wall-clock/tool-calls. Failure taxonomy: no-progress, tool-thrash, citation-miss, hallucinated-citation, budget-exhausted.

---

## 4. Sandbox execution flow (code lane)

```mermaid
flowchart TD
  A["Agent writes tool code + test_*.py"] --> B["exec_sandbox: fresh container"]
  B --> C["--network none · mem/CPU/PID caps · only workspace/ mounted"]
  C --> D["run_tests (pytest)"]
  D -->|PASS| E["Return verified result (artifact)"]
  D -->|FAIL| F["One repair iteration"]
  F --> B
  B -.Docker absent.-> G["SANDBOX_MODE=local + LOUD dev-mode banner + audit record (never silent)"]
```

---

## 5. Knowledge-base grounding flow (two lanes, 2026-09-22)

```mermaid
flowchart LR
  Q["Agent needs knowledge"] --> RT{"Router: curated or raw evidence?"}
  RT -->|"curated: what is / how is X calculated / which is current"| OKF["OKF index (Open Knowledge Format, v0.1): read index.md -> linked concept files (frontmatter: type/timestamp/status)"]
  OKF --> ANS["Answer with [source] citations — deterministic file reads"]
  RT -->|"raw evidence: find any mention in documents"| K["kb_search(role-scoped corpus)"]
  K --> S["BM25 + dense + rerank -> chunks"]
  S --> C{"max score >= threshold?"}
  C -->|yes| ANS2["Answer with [source, page] citations"]
  C -->|no| REF["CalibratedRefusal + amber NOT-GROUNDED banner"]
  ANS --> V{"Verifier: citation coverage ok?"}
  ANS2 --> V
  V -->|no| REF
  V -->|yes| OK2["Grounded answer (OKF files are inside the hash-chained audit)"]
```

**Pairing rule (never replace):** OKF covers curated knowledge where RAG structurally
fails (deprecated-vs-current duplicates, whole tables, multi-file rule sets — chunking
destroys that metadata and no reranker recovers it). `kb_search` covers the uncuratable
long tail (messy raw corpora) where curation does not scale. Local directional benchmark
(n=7, Ollama+ChromaDB): RAG 2/7, OKF 3/7, hybrid 4/7 correct at ~+33% tokens.

---

## 6. Role Foundry (onboarding → compile → eval → approve)

```mermaid
flowchart TD
  S["Start"] --> WHO["Who is this for? (designation)"]
  WHO --> READ["What may it read? (corpus scoping)"]
  READ --> INT["Interview: who signs? what is acceptable? what must never be guessed?"]
  INT --> CMP["Compiler drafts role bundle (role.yaml + workstation.yaml)"]
  CMP --> EV["Auto-generate test prompts; run the role; capture outputs"]
  EV --> REV["Human review page: accept/reject + reason"]
  REV --> GRD["Grader subagent scores assertions; comparator A/B versions"]
  GRD --> AP{"Approve & register?"}
  AP -->|revise| CMP
  AP -->|approve| REG["Versioned, signed role bundle registered (models AND roles)"]
  REG --> USE["Use it: any operator invokes certified role"]
  USE --> LADDER["Earn autonomy L1->L2->L3 (verifier-gated)"]
```

---

## 7. Sovereignty & audit flow (the evidentiary core)

```mermaid
flowchart TD
  subgraph Layers["Defence in depth"]
    L1["Topology: Docker internal:true; only loopback edge proxy published"]
    L2["Firewall: default-deny + LOG (greppable marker) + dmesg witness"]
    L3["Per-process witness: Falco eBPF (or Zeek conn.log) -> /ws/radar"]
    L4["Hash-chained audit: prev_hash + hash (SHA-256 canonical)"]
  end
  D["Deliberate egress attempt (button)"] --> L2 --> L3 --> RED["RED per-process event on radar + audit record"]
  T["One audit line edited"] --> V["GET /api/audit/verify re-walks chain"]
  V -->|mismatch| R["Verify = RED"]
  V -->|restore| G["Verify = GREEN"]
  G --> CERT["Export integrity certificate"]
  DEV["Dev host (no enforcement)"] --> HON["Badge: DEV - enforcement off (never fake green)"]
```

---

## 8. Process flow for **each model usage** (per-lane)

Each lane has the same wrapper: **task class → L3 placement (VRAM fit) → L4 policy (role allowed) → invoke → verify → audit**. The differences are the model, the tool it drives, and the failure fallback.

### 8.1 Fast lane — `qwen3:4b-instruct` (router judge, classification, short extraction)
```mermaid
flowchart LR
  IN["Ambiguous task / short text"] --> BUD{"Fits <=3GB? (resident)"}
  BUD -->|yes| M["Qwen3-4B-Instruct-2507 (non-thinking, strict JSON)"]
  BUD -->|no| SWAP["Free VRAM / CPU fallback"]
  M --> OUT["task class + confidence | short summary | strict-JSON fields"]
  OUT --> ERR{"JSON parse ok?"}
  ERR -->|no| MD["Markdown fallback (never error)"]
  ERR -->|yes| AUD["Audit: model, registry_version, latency"]
```
*Used for:* L0–L2 classification, the routing judge, short summarisation, extraction of small structured fields.
*Why this model:* natively non-thinking → reliable strict-JSON/tool calls; **decision 2026-09-21** picks it over Qwen3.5-4B.

### 8.2 Reasoning/planning lane — mid reasoner (T1 swapped / T2 resident)
```mermaid
flowchart LR
  IN["Multi-step objective needing planning/verification"] --> POL{"Role allowed a reasoning model?"}
  POL -->|no| DOWN["Downgrade to fast lane (visible)"]
  POL -->|yes| M["R1-Distill-14B / Gemma-4-26B-A4B (T2) / Qwen3.8-27B"]
  M --> PLAN["Plan + verification reasoning"]
  PLAN --> VER["Verifier gate"]
  VER -->|fail| M
  VER -->|pass| OUT["Grounded answer / artifact input"]
```
*Rule:* **small models never own planning or verification** (agenticSeek: 7B/8GB → planner fails). L4 policy forbids it.

### 8.3 Code lane — `qwen2.5-coder:7b`
```mermaid
flowchart LR
  IN["Coding ask / engineering calculation"] --> M["Qwen2.5-Coder-7B (ctx <=8K)"]
  M --> CODE["Generated Python + test_*.py"]
  CODE --> SB["exec_sandbox (--network none)"]
  SB --> T{"pytest pass?"}
  T -->|yes| OUT["Verified code artifact"]
  T -->|no| REP["One repair iteration"]
  REP --> SB
```

### 8.4 Vision lane — `qwen3-vl-4b-instruct`
```mermaid
flowchart LR
  IN["Scanned page / P&ID / handwriting / photo"] --> RAST["PyMuPDF page raster + deskew/enhance"]
  RAST --> M["Qwen3-VL-4B-Instruct (256K ctx)"]
  M --> FIND["Structured findings (per-field confidence, severity, page)"]
  FIND --> LOW{"confidence < 0.6?"}
  LOW -->|yes| IL["[ILLEGIBLE] token (never guess)"]
  LOW -->|no| OUT["Findings with [source p#]"]
```

### 8.5 OCR-specialist lane — `PaddleOCR-VL-1.6` (0.9B)
```mermaid
flowchart LR
  IN["Scanned PDF (printed+handwriting+tables+formulas)"] --> M["PaddleOCR-VL-1.6 (CPU or small GPU)"]
  M --> TXT["Text + layout + tables"]
  TXT --> X{"Confidence/layout ok?"}
  X -->|no| FB["Fallback: Qwen3-VL-4B as sole OCR"]
  X -->|yes| OUT["Merged structured findings with page numbers"]
  M -.risk.-> RISK["CPU/llama.cpp speed UNVALIDATED - validate before T0 depends on it"]
```

### 8.6 Embeddings lane — `qwen3-embedding:0.6b` (CPU)
```mermaid
flowchart LR
  DOC["KB documents"] --> CH["Structure/table/page-aware chunking"]
  CH --> E["Qwen3-Embedding-0.6B on CPU (never fights chat model for VRAM)"]
  E --> IDX["Local vector index (Qdrant/LanceDB)"]
  Q["Query"] --> E2["Embed on CPU"] --> RET["Hybrid BM25 + dense + rerank -> [source, page]"]
```

### 8.7 Async / heavy lane (roadmap, never in the 7-minute demo)
```mermaid
flowchart LR
  JOB["Overnight batch: board decks, bulk scans"] --> Q["Job queue (resumable, progress UI)"]
  Q --> ST["colibri/Edge0 streaming MoE from NAS (744B-2.8T) OR Sarvam-30B/105B"]
  ST --> OUT["Bulk deliverables next morning"]
  OUT --> NOTE["Labelled ASYNC - not claimed as interactive"]
```

---

## 9. Task board flow
```mermaid
stateDiagram-v2
  [*] --> queued: task_created (assignee, role, inputs, due)
  queued --> in_progress: Run now (active role)
  in_progress --> waiting_on_you: plan approval | sign-off | ILLEGIBLE adjudication
  waiting_on_you --> in_progress: resolved
  in_progress --> done: artifact + sha256 + audit_ref attached
  in_progress --> failed: stop condition / error
  failed --> queued: reopen
```

## 10. First-run onboarding & provisioning flow
```mermaid
flowchart TD
  BOOT["Boot: services + header checks"] --> SEAL{"Sealed config found?"}
  SEAL -->|no| W1["Wizard: 1 Admin > 2 Machine profile > 3 Usage mode > 4 Knowledge sources > 5 Models > 6 Guardrails > 7 Seal"]
  SEAL -->|yes| LOAD
  W1 --> LOAD["Loading: each line resolves to a REAL result (failures amber/red, name the fix)"]
  LOAD --> PROV{"Model provisioning probe order"}
  PROV --> P1["1 staged locally"]
  P1 -->|hit| READY
  P1 -->|miss| P2["2 offline SSD bundle (checksums)"]
  P2 -->|hit| READY
  P2 -->|miss| P3["3 internet + admin policy allows -> pull"]
  P3 -->|hit| READY
  P3 -->|miss| P4["4 clear error naming the missing file (never a crash)"]
  P4 --> READY["Landing = your workstation (role home + task board)"]
  READY --> NEVER["Wizard re-openable as Settings > Setup (admin)"]
```

---

## 11. Diagram render & verification notes

- **Source of truth:** the fenced Mermaid blocks in this file (editable). A convenience copy of each flow is written to `diagrams/*.mmd`.
- **Render:** `diagrams/process-flows.html` embeds every block and renders with Mermaid (needs internet on first open); **offline it falls back to showing the editable source**, so the file is never blank.
- **Verification:** each flowchart declares explicit decision branches (approve/deny, allow/block, pass/fail, fit/no-fit, confidence high/low) and **failure paths** (blocked → observation, sandbox absent → dev banner, model missing → reroute, low confidence → ILLEGIBLE, chain tamper → RED). Labels are short, arrows are directional, and every terminal state is named. See §9 of the validation ledger for the readability check.
