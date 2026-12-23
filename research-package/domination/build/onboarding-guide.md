# KARKHANA — Onboarding Guide (newcomer → productive)

**Audience:** a new teammate (or an MRPL IT engineer) who has never seen this project. **Promise:** after this guide you can boot the workbench, complete a first task, and know where everything lives — without reading the architecture doc. Every step here is written so it can be *actually followed once* (see §9 verification).

> **What KARKHANA is, in one line:** the sovereign AI workbench for confidential industrial work — it does the whole job and hands you the file, it never touches the internet, and your own people build its workforce from your own SOPs.

---

## 1. Domain primer (why this exists)

A refinery like **MRPL** (Mangalore Refinery and Petrochemicals Ltd, an ONGC-group PSU) runs on a specific kind of knowledge work: **approval notes**, **board decks**, **engineering calculations**, **internal tool scripts**, and the **review of scanned drawings and inspection reports**. That work is **confidential by policy** — P&IDs, financials, vendor negotiations, unreleased designs, internal correspondence. It cannot go to a foreign cloud assistant. Today it is done manually and slowly — or engineers quietly paste it into public tools anyway, because the manual route is too slow.

The PS asks for one thing: make the **on-premises path fast and good enough** that nobody wants the illegal shortcut. Sovereignty that degrades productivity is not a solution.

**Three layers, all required** (from `PRODUCT.md`):

| Layer | What it is | Proven by |
|---|---|---|
| **Capability** | multi-model registry + capacity-aware router, governed agent loop, tools, real deliverables | four demo flows run live, twice |
| **Permission** | provable zero egress, hash-chained audit, refusal-on-no-evidence, role-scoped tools, autonomy gates | egress attempt → red event; chain verifies green, RED after tamper |
| **Ownership** | onboarding → **Role Foundry** → versioned role bundles + evals + approval | compile a working role from SOPs live, no code |

Competitors ship layer 1 and *assert* layer 2. Layer 3 is the white space.

---

## 2. Glossary of domain terms

| Term | Meaning |
|---|---|
| **PS / PS 26117** | the SIH problem statement "Sovereign On-Premise Agentic AI Workbench…" |
| **MRPL** | Mangalore Refinery and Petrochemicals Ltd — the target organisation |
| **P&ID** | Piping & Instrument Diagram — a scanned engineering drawing |
| **SOP** | Standard Operating Procedure — the org's own manuals the workbench must ground on |
| **OISD** | Oil Industry Safety Directorate standards (India) |
| **CDU** | Crude Distillation Unit — refinery processing unit (e.g. CDU-II) |
| **Approval note** | the signable Word document an engineer drafts; the PS's headline deliverable |
| **Role / Role bundle** | a compiled, versioned, org-owned agent definition (`role.yaml` + `workstation.yaml`) |
| **Role Foundry** | the no-code compiler that turns an SOP + interview into a versioned role |
| **Workstation** | the home screen a role gets (data: layout + governance) |
| **Lane** | a routing destination (fast / reasoning / vision / code / OCR / async) |
| **Router** | the capacity-aware model selector (L0 rules → L1 classifier → L2 judge → L3 placement → L4 policy) |
| **Witness** | the live egress monitor proving nothing left the box |
| **Audit chain** | SHA-256 hash-chained, append-only record of every action |
| **`ILLEGIBLE`** | the honesty token emitted instead of guessing a damaged value |
| **`CalibratedRefusal`** | the explicit refusal when the KB has no answer |
| **Salience | a claim's citation `[source, page]` |
| **Autonomy L1/L2/L3** | report-only → assisted → unattended (earned via verifier) |

---

## 3. Entity & role map

| Entity | Who | Entitlement |
|---|---|---|
| **Administrator** | owns the org config | user approval, model approval, guardrails, policy snapshot |
| **Team lead / Unit head** | runs a unit | create/assign tasks, view team board, approve roles |
| **Member (engineer/officer)** | does the work | own tasks, entitled roles, cannot add models/roles |
| **Solo mode** | single user | sees all roles, is the admin |

**The three seed roles** (majors — data, not code):

| | R1 Approval Notes | R2 Inspection & Drawings | R3 Internal Tools |
|---|---|---|---|
| Persona | Technical Executive / Section Officer, Mech Maintenance | Inspector / Section Officer, Inspection | Engineer, IT / Automation |
| Proves | scan → findings → **Word approval note** | **multimodal** (P&IDs, handwriting, photos), `ILLEGIBLE` | **coding task verified in a sandbox**, calc with steps |
| Lane | vision → reasoning | vision → reasoning | **code** → reasoning |
| Denied (enforced) | `exec_sandbox`, `write_file`, any outbound | `exec_sandbox`, `gen_approval_note` | `gen_approval_note`, any outbound |

(+ one non-major seed: vendor-correspondence summariser, for the clone-and-edit story.)

---

## 4. Environment setup (what the box needs)

| Item | Minimum | Notes |
|---|---|---|
| CPU | 8 cores | i5-13420H-class fine |
| RAM | 16 GB | 16 GB is the most common survey config (Steam Aug 2026) |
| GPU | **6 GB VRAM** (RTX 3050/4050-class) | 8 GB stretch; 24 GB = T2; CPU-only = degraded mode |
| Disk | ≥60 GB free (or external SSD) | models + Docker images + offline bundle |
| Network | **none at run time** | everything pre-staged on the SSD |

**Do not need:** internet at run time, cloud keys, a build step, an enterprise GPU.

### Setup steps (Day 0)

1. **Attach the SSD** and run the installer.
2. **Preflight** — the installer reports the detected machine honestly (and reports an unusable dGPU instead of failing).
3. **Air-gap check** — the first proof, *before* you use anything: default-deny egress + the witness goes green.
4. **Load images, models, seed data** (from the SSD; checksums verified).
5. **Start and get your keys.**
6. **`karkhana doctor`** — run any time for the nervous.

### First-run wizard (10 minutes; resumable)

Administrator → Hardware tier → Organisation profile → Where your knowledge lives → Guardrails (locked) → Reference roles → Confirm & seal. Each loading line must resolve to a **real** result; failures go amber/red and name the fix. **No fake ticks.**

*(Full detail: `USER_GUIDE.md §2–§3`, `ONBOARDING_AND_WORKSTATIONS.md §1–§2`.)*

---

## 5. First-task suggestions (do one of these on day 1)

1. **R1 — Approval note:** drop a scanned inspection report (use a public CSB/NRC sample, not MRPL data) → watch the router pick the vision lane → get findings with `[source p#]` citations and `ILLEGIBLE` markers → ask for the approval note → open the `.docx`.
2. **R3 — Sandboxed code:** ask for a small internal tool (e.g. parse a CSV log, compute a running average) → watch it write tests, run them in the sandbox, and pass.
3. **R2 — Multimodal:** drop a P&ID scan + a handwritten note → watch OCR + VLM agree/disagree, and flag low-confidence fields.
4. **Trust moment:** press **Attempt external call** → red witness event; edit one audit line → **Verify chain** turns red; restore → green.
5. **Role Foundry:** upload an SOP + answer the interview → compile a new role → run the eval → approve → use it.

---

## 6. Day-by-day ramp plan

| Day | Goal | Done when |
|---|---|---|
| **Day 1** | Boot + understand | you can boot the box, run R1 end-to-end, and explain the witness + audit chain |
| **Day 2** | Own a role | you can clone a seed role, edit the compiled YAML, and see the change take effect |
| **Day 3** | Compile a role | you compile a working role from an SOP without touching code; run its eval |
| **Day 4** | Own a flow | you can add a task to the board, run it under a role, and read the audit trail |
| **Day 5** | Prove it | you can run the tamper drill and the egress drill, and export the integrity certificate |
| **Day 6–7** | Extend it | you can add a model (registry row), confirm the router reroutes, and (optionally) wire a new tool |

---

## 7. Where everything lives (repo map)

```
sovereign-workbench/
  models/registry.yaml        # the model source of truth (version:, tier profiles)
  roles/<id>/role.yaml        # governance: tools_allowed/denied, refusal, evals
  roles/<id>/workstation.yaml # layout: home, quick tasks, artifact types, plan gate
  orchestrator/               # FastAPI app, agent loop, tools, router, policy gate, audit
  ui/index.html               # the single-file workbench UI
  kb/                         # ingestion + retrieval + citations
  sandbox/                    # Docker sandbox + tests
  audit/                      # hash-chained audit store
  outputs/                    # generated deliverables (confined write root)
  eval/                       # routing/extraction eval harness + report
  offline-bundle/             # SSD bundle build (not executed in design mode)
```

---

## 8. Honest boundaries (what is NOT built)

Per the project's own docs, these are **roadmap/spec, never claim them as running**: GPU pooling / multi-node, NAS-streamed 744B–2.8T async lane, CubeSandbox microVM + CubeEgress, corpus-scale fine-tuning, multi-tenant RBAC/SSO/LDAP, and (as of this package) the routing/extraction **evals**, **tiled** high-res OCR, and **double-read** verification are **not built**. `frontend/` loads GSAP from a CDN (a zero-egress defect if served from the sovereign box).

---

## 9. Verification — walk this guide as a stranger

A newcomer can complete §4 step 1–6, §5 task 1, and §6 Day 1 using this guide alone. Every command/step here maps to a requirement in `REQUIREMENTS.md` (§21 endpoints, App. B env vars, §22 layout). **Gaps to fix when execution resumes:** (1) the installer and `karkhana doctor` commands are specified but not yet built — until then, use `uvicorn main:app` + `python -m tests.test_router`; (2) hardware-detection UI is planned, so today read `nvidia-smi` manually; (3) the ONBOARD tab is a layout with preview chips, so today compile roles by hand from `roles/<id>/`.
