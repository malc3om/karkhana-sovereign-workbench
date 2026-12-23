# KARKHANA — Requirements Specification (REQ v1.0)

**Project:** PS 26117 · MRPL — *Sovereign On-Premise Agentic AI Workbench using Open-Weight
Multimodal LLMs for Confidential Industrial Work* · SIH 2026 (Software, Smart Automation).

**Document status:** v1.0 · 2026-09-20 · derived from the official PS text, and grounded in the
repository as it actually exists today (file names, line-level behaviour, and honest
BUILT / PARTIAL / PLANNED marks — nothing in this document claims unbuilt functionality as done).

**Audience:** the build team (all four workstreams), the demo owner, and any evaluator who
wants to check a claim against a requirement.

---

## 0. How to read this document

**Requirement IDs:** `FR-<AREA>-<n>` (functional) and `NFR-<AREA>-<n>` (non-functional).

**Priority (MoSCoW):**
- **M** — Must. The demo or the PS criterion fails without it.
- **S** — Should. Strongly expected; a slip costs credibility, not the criterion.
- **C** — Could. Nice-to-have; explicitly droppable.

**Status (what the repo does *today*):**
- **BUILT** — exists and demonstrably works in the current code.
- **PARTIAL** — exists but does not yet meet the requirement as written.
- **PLANNED** — specified, not yet implemented. Has a phase/owner in
  `IMPLEMENTATION_PLAN.md` or `ONBOARDING_AND_WORKSTATIONS.md`.

**Verification classes:** **T** unit/integration test (hermetic, no GPU) · **D** demo
rehearsal observation (checklist, on the demo tier) · **I** inspection (file/log/artefact
review) · **X** drill (deliberate failure, rehearsed).

**Source documents (authoritative, in priority order):** the **official PS text**;
`PRODUCT.md` (anchor) → `ARCHITECTURE.md` → `ONBOARDING_AND_WORKSTATIONS.md` →
`USER_GUIDE.md` → `IMPLEMENTATION_PLAN.md`. If this file and the PS disagree, the PS wins
and this file must be corrected.

**Repository reality check (2026-09-20):** components that exist in
`sovereign-workbench/` are listed in §13 Appendix A. Anything referenced here that is *not*
in that listing is PLANNED by definition.

---

## 1. Context, scope and constraints

### 1.1 What is being built

One **self-hosted web application** (FastAPI orchestrator + zero-build browser UI) that runs
entirely on the organisation's own hardware, drives local open-weight models through Ollama,
executes a governed agent loop with local tools, and produces **real file deliverables** —
while producing evidence that no data left the machine.

### 1.2 The hard constraints (red lines — violating any of these fails the PS)

| # | Constraint | Consequence if violated |
|---|---|---|
| C1 | **No external calls at any point.** No cloud LLM, no hosted memory, no telemetry, no licence phone-home, no CDN, no NTP-style dependency in the critical path | loses the PS's core claim and criterion **E6** |
| C2 | **Demonstrable on a single workstation/server with a mid-range GPU** (smaller models sanctioned by the PS when 120B-class hardware is absent) | loses criterion **E1**; pooled/multi-node is *deployment* story only |
| C3 | **Not locked to one model** — multiple open-weight models, auto-selected per task; new models addable without redesign | loses **D1–D3** |
| C4 | **Real deliverables**, not chat replies (docx / xlsx / pptx / working verified code / calculations with steps) | loses **D6** |
| C5 | **Grounding through a local KB connector** with citations; refusal when the KB is silent | loses **D7** |
| C6 | **Licence hygiene** for a PSU product: code Apache-2.0/MIT-compatible; model licences verified **per weights**, not per repo; no AGPL/GPL in the shipped product | procurement/legal failure |
| C7 | **Frozen stack:** Ollama + hand-rolled loop + FastAPI + vanilla HTML/JS. No vLLM/LangGraph/MCP/vector-DB-only rewrites for the SIH build | scope creep; the freeze is the contract (IMPLEMENTATION_PLAN constraint 4) |
| C8 | **Honesty engineering:** anything not enforced/not built is labelled as such in the UI and docs. No fake green ticks, ever | destroys the credibility the sovereignty claim rests on |

### 1.3 In scope (built or specified for the SIH deliverable)

Installer + first-run onboarding · hardware-aware model provisioning · role/workstation
system (3 seed roles) · task board · governed agent loop (plan → approve → act) · 11 local
tools across 5 families · sandboxed code execution with test verification · local KB with
citations and refusal · model registry + cascade router · audit log (+ hash chain) ·
sovereignty witness (topology, firewall, per-process witness, deliberate-failure drill) ·
document generation with provenance · zero-build UI · offline bundle.

### 1.4 Explicitly out of scope (roadmap; may be *shown* as architecture, never claimed as running)

GPU pooling / multi-node serving · NAS-streamed 744B–2.8T async lane · CubeSandbox microVM +
audited L7 egress gateway · fine-tuning at corpus scale · SSO/LDAP, multi-tenant RBAC,
retention policy · Indic speech lanes · web/browser tools (would violate C1) · any cloud API.

*(Derived from PRODUCT.md §5 scope contract and ARCHITECTURE.md §8 demo-vs-claim table.)*

---

## 2. Users, entitlements and personas

### 2.1 Entitlement model (FR-ENT)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-ENT-1 | Three usage modes exist and are chosen at onboarding: **Solo** (one person, owns everything, sees all roles), **Team — admin** (creates org, invites members, owns approvals: model additions, role approval, autonomy promotion, task creation for others), **Team — member** (runs tasks under entitled roles; cannot add models/roles, cannot promote autonomy) | M | PLANNED | T/D |
| FR-ENT-2 | Local accounts only for the SIH build; SSO/LDAP is roadmap and must be labelled as such wherever shown | S | PLANNED | I |
| FR-ENT-3 | Role entitlements gate visibility: a user sees only roles their designation is entitled to (Solo sees all); entitlement changes are audited | M | PLANNED | T |
| FR-ENT-4 | Every action is attributable: username + role id + role version recorded on every run | M | PARTIAL (role id/version not yet in the loop — Phase 1.5.2) | I |

### 2.2 Personas the product must serve

| Persona | Job to be done | Requirements that serve them |
|---|---|---|
| **Deputy Manager / Unit Head (Mechanical)** | Turn inspection findings into a signable approval note before 5 pm | FR-ONB, FR-WS (R1), FR-KB (citations), FR-DOC-1/2, FR-TASK |
| **Inspector / Section Officer (Inspection)** | Check scans, P&IDs and handwriting against SOPs; never accept guessed values | FR-WS (R2), FR-TOOL-6/7 (vision + extraction), FR-KB-6 (ILLEGIBLE) |
| **Engineer (IT/Automation)** | Get a working, tested script or a calculation instead of writing boilerplate | FR-WS (R3), FR-TOOL-4/5 (sandbox + tests), FR-DOC-4 (calculations) |
| **Section Officer building a role** | Turn a department workflow into a governed, evaluated role without code | FR-ROLE-1..7 (Role Foundry), FR-ADM-3 (autonomy ladder) |
| **IT / CISO / auditor** | Approve deployment; recheck the sovereignty and integrity claims | FR-SOV-1..6, FR-AUD-1..8, FR-ADM-1/2 |
| **SIH judge / evaluator** | See it run: selection explained, deliverable produced, nothing leaving | FR-UI, all E1–E6 proofs, FR-SOV-6 (failure drill) |

---

## 3. Core platform requirements (FR-CORE)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-CORE-1 | Single FastAPI application serves the UI at `/` and the API under `/api/*`, loopback-bound in dev; in the compose deploy only the edge proxy is published (loopback), everything else on the `airlock` internal network | M | BUILT (dev) / PARTIAL (compose edge present, not rehearsed end-to-end) | I/D |
| FR-CORE-2 | Configuration is environment-driven and local: Ollama base URL, VRAM budget, registry path, workspace, audit path, sandbox mode/image — no secrets, no remote config | M | BUILT (`orchestrator/config.py`) | I |
| FR-CORE-3 | Single-command run per tier (`uvicorn orchestrator.main:app`); the UI requires no build step | M | BUILT | T |
| FR-CORE-4 | Every tier (T0 CPU-only → T3 pooled) runs the **same codebase**; tier = configuration, never a code fork | M | PARTIAL (tier = registry/VRAM budget; T0 rehearsal pending) | D |
| FR-CORE-5 | Health endpoint reports inference reachability, registry models, VRAM budget, sandbox mode — and reports failure honestly (engine down ⇒ `ok:false` with the error, never a green tick) | M | BUILT | T/D |
| FR-CORE-6 | App file I/O is confined to the workspace tree; audit dir and registry are the only other write locations | M | BUILT (`fs_ops._jail`; enforced per tool) | T |
| FR-CORE-7 | Zero internet from first boot to shutdown: every required artefact (images, wheels, weights, datasets) is pre-staged, and the installer verifies checksums before use | M | PARTIAL (bundle documented in `docker/offline-bundle.md`; installer script not yet built — Phase 4.1) | I/X |
| FR-CORE-8 | A crashed/killed task is resumable from a human-readable checkpoint (`STATE.md`), never silently lost | S | PLANNED (loop restarts tasks today) | T/X |
| FR-CORE-9 | The demo machine (Lenovo LOQ, RTX 4050 6 GB) runs every accepted requirement; the dev box's phantom dGPU is explicitly not a demo dependency | M | PLANNED (rehearsal pending) | D |
| FR-CORE-10 | CPU-only degraded mode exists and is rehearsed; when active the UI shows the honest degraded-mode banner | M | PARTIAL (Profile F planned; no banner yet) | D |
| FR-CORE-11 | Every subsystem that is unavailable at runtime degrades with a named, visible reason (model missing → reroute; Docker absent → dev mode banner; KB empty → explicit message), never a silent fallback | M | PARTIAL (some paths: KB message BUILT; sandbox banner PLANNED) | T/D |

---

## 4. Onboarding & provisioning (FR-ONB)

*(Full flow: ONBOARDING_AND_WORKSTATIONS.md §1–§2.)*

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-ONB-1 | First boot with no sealed config shows a resumable 7-step wizard: admin account → machine profile → usage mode → knowledge sources → models → guardrails → seal; later re-openable as Settings → Setup (admin) | M | PLANNED | D |
| FR-ONB-2 | Hardware detection is **local and in-process**: CPU cores/arch, RAM, free disk, GPU name/VRAM/driver via `nvidia-smi`; a present-but-unusable GPU (driver/phantom) is a warning, never a crash; result is overridable with a re-check | M | PLANNED | T/D |
| FR-ONB-3 | Model recommendation list derived from the registry: id, size, quant, purpose, and *recommended / fits with swapping / won't fit* for the detected machine; an **Automatic** option picks tier + model set | M | PLANNED | T/D |
| FR-ONB-4 | Provisioning probe order that never hangs: (1) already staged → done; (2) offline bundle present → load with checksum verification; (3) internet available **and** admin allows → pull; (4) else a clear error naming the missing file and its expected location | M | PLANNED | T/X |
| FR-ONB-5 | The wizard states the air-gapped truth in plain words ("downloading requires internet; this machine will be used air-gapped — weights come from the offline bundle") | M | PLANNED | I |
| FR-ONB-6 | Post-seal loading screen animates status lines that each resolve to a real result (hardware ok / model pool staged / KB indexed / sandbox probed / policy sealed), with honest amber-red failures and the fix named; no infinite spinner | S | PLANNED | D |
| FR-ONB-7 | Knowledge-source step supports per-source **sync / once / watch**, exclusions, and an initial local index run | M | PLANNED | T |
| FR-ONB-8 | Guardrails step shows egress, sandbox network, cloud fallback and telemetry as **locked** settings; enabling egress at install time invalidates the integrity certificate and says so on screen | M | PLANNED | I/D |
| FR-ONB-9 | Seal writes a signed, versioned configuration snapshot; every later change is a diff with author + timestamp | M | PLANNED | T/I |
| FR-ONB-10 | Onboarding never downloads without the FR-ONB-4 probe and never blocks the UI on a network operation | M | PLANNED | T |
| FR-ONB-11 | Personalisation captured at onboarding: org name, site/unit, departments, designations, approval chain, working language — the raw material for role compilation (USER_GUIDE §3 step 3) | S | PLANNED | I |

---

## 5. Workstations (FR-WS)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-WS-1 | A **workstation** = the home screen bound to a role: title, quick tasks, upload hint/accept list, aside panels, artifact types, task-board defaults, plan-gate behaviour. Layout lives in `roles/<id>/workstation.yaml`; **layout can never widen permissions** (the gate reads `role.yaml` only) | M | PARTIAL (UI has the three workstations built-in and switchable; not yet loaded from YAML) | T/I |
| FR-WS-2 | **R1 · Maintenance Approval Drafter** — quick tasks (draft P-101 note / summarise scan / pull SOP clause); accepts PDF-photo scans, notes, sheets; artifacts docx+xlsx; tools kb_search, ocr_vision, extract_findings, gen_approval_note; **denied** exec_sandbox, write_file, outbound; L1 | M | PARTIAL (bundle BUILT in `roles/`; UI switch BUILT; enforcement Phase 1.5.2) | D |
| FR-WS-3 | **R2 · Inspection & Drawing Reviewer** — quick tasks (review vs SOP/SAFE/011 / read P&ID / handwriting); accepts PDF, P&ID scans, TIFF, photos; artifacts xlsx register (+ review note later); tools ocr_vision, extract_findings, kb_search, gen_excel; **denied** exec_sandbox, gen_approval_note; `ILLEGIBLE` honesty enforced | M | PARTIAL (same as above) | D |
| FR-WS-4 | **R3 · Internal Tools Engineer** — quick tasks (script+tests / log analysis / calc with steps); accepts CSV/XLSX/PDF/`.py`; artifacts `.py` with passing tests, xlsx, pptx; tools write_file, exec_sandbox, run_tests, gen_excel, kb_search; **denied** gen_approval_note, outbound | M | PARTIAL (same as above) | D |
| FR-WS-5 | A **workstation switcher** in the header switches role (entitlement-filtered; Solo sees all); switching re-skins quick tasks, upload hint, accent and re-scopes governance; choice persists per user | S | BUILT (UI; localStorage; entitlement filter pending) | T/D |
| FR-WS-6 | The **upload** affordance accepts scans/drawings/photos and routes them to workspace/uploads, then reports them as attachments to the router (image/PDF ⇒ vision lane) | M | BUILT | T/D |
| FR-WS-7 | A "create my own role/watchstation" path exists in-product (ONBOARD) so a user-built workstation is the same two YAML files | M | PARTIAL (walkthrough UI BUILT; compiler PLANNED) | D |

---

## 6. Roles, the Role Foundry and governance of roles (FR-ROLE)

*(Contract: `sovereign-workbench/roles/README.md`; three bundles exist today.)*

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-ROLE-1 | A role is a **folder of data** (`role.yaml` + `workstation.yaml`), never code; adding/retiring a role = files + registry entry, no code change | M | BUILT (bundles + README) | I |
| FR-ROLE-2 | `role.yaml` governance fields: reads/denied globs, tools_allowed/denied, model capability preference, citations, refusal policy, honesty rules, output template, escalation, autonomy, loop budget, verifier list, evals path | M | BUILT (schema + 3 populated bundles) | I |
| FR-ROLE-3 | **Denials are enforced by the guard-before-tool gate**, not advisory: a denied tool or a path outside `reads`/`write_roots` is blocked, becomes an observation, and is logged with role id+version | M | PLANNED (Phase 1.5.2 — the single most important enforcement gap today) | T |
| FR-ROLE-4 | **Compile → eval → approve** loop: the compiler proposes a role from corpus+interview; evals auto-generated from documents; a review page captures accept/reject with reasons; a grader scores; the bundle is versioned, signed, and registered on human approval | M | PLANNED (ONBOARD tab lays out the flow today) | D |
| FR-ROLE-5 | A role cannot reach L2/L3 autonomy without passing evals (≥90%) and the verifier track record; promotion/demotion is a logged governance act with a named owner | M | PLANNED | I/T |
| FR-ROLE-6 | Every run records **role id + role version**; artifacts are traceable to the exact definition that produced them; version bumps are diffs with author + timestamp | M | PLANNED (depends 1.5.1 + 1.5.2) | I |
| FR-ROLE-7 | Three seed roles ship (FR-WS-2..4) plus one non-major reference (vendor correspondence summariser); seeds are ordinary data — editable, cloneable, deletable | S | PARTIAL (3 seeds BUILT; vendor seed is referenced in UI, bundle not yet written) | I |
| FR-ROLE-8 | Eval files per role (`evals/<role>.jsonl`) capture cases, expected behaviour and results; eval reruns are cheap (failing cases re-run first) | S | PLANNED | T |

---

## 7. Task board (FR-TASK)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-TASK-1 | A **TASKS** view exists, toggleable with a collapsible "My tasks" card on the workstation; default view per role from `workstation.yaml` | S | PARTIAL (TASKS tab + My/Team toggle BUILT in UI; aside card and persistence PLANNED) | D |
| FR-TASK-2 | **My tasks** shows tasks assigned to me or created by me, with *Run now* that starts a work-area run under my active role | M | PLANNED | D |
| FR-TASK-3 | **Team board** (admin/lead only) lists all tasks by assignee and status; admin can **create a task for an employee, a team, or themselves**, reassign, and reopen | M | PLANNED | D |
| FR-TASK-4 | Task object fields: id, title, assignee, created_by, role, inputs, due, status ∈ {queued, in_progress, waiting_on_you, done, failed}, artifact (path+sha256), audit_ref | M | PLANNED | I |
| FR-TASK-5 | `waiting_on_you` is the parking state for: plan awaiting approval, signature required, ILLEGIBLE field adjudication — the loop parks resumably instead of blocking | M | PLANNED | T/D |
| FR-TASK-6 | Task creation, assignment, run, completion and status transitions are all audit events; completing a task attaches the artifact and its audit reference | M | PLANNED | I |
| FR-TASK-7 | A task can never change a role's permissions — it only runs under an existing role; a task assigned to a role the assignee isn't entitled to is refused visibly | M | PLANNED | T |
| FR-TASK-8 | Tasks survive restart and resume from the run checkpoint (FR-CORE-8) | S | PLANNED | X |

---

## 8. The agent loop (FR-AGENT)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-AGENT-1 | The assistant plans multi-step work and **iterates** — reads observations, adapts, continues — until final or budget exhausted; it never answers once and stops | M | BUILT (`agent/loop.py`, JSON tool protocol, MAX_STEPS) | T/D |
| FR-AGENT-2 | **Plan → approve → act**: before executing tools, the loop emits a typed `plan` event (steps, tools, model, KB sources, expected artifact); the UI renders a Plan card with Approve / Edit steps / Deny; the loop parks until the human decides; all outcomes audited (`plan_proposed/approved/edited/denied`) | M | PLANNED (spec §6; depends on 1.5.2) | T/D |
| FR-AGENT-3 | Autonomy governs the human gate: L1 = every plan approved; L2 = reads free, writes/exec/sends still gated; L3 = unattended but every tool call still passes the code gate and audit | M | PLANNED | T |
| FR-AGENT-4 | **Guard-before-tool gate**: deterministic `policy_check(role, tool, args)` runs between "model wants a tool" and "tool runs"; blocked calls become observations + a red `blocked` UI event + audit record with role id+version. The agent must route around a block; the loop never crashes on a block | M | PLANNED (Phase 1.5.2; UI already renders `blocked`) | T |
| FR-AGENT-5 | Per-role loop budgets (steps, tool calls, wall-clock) are **enforced**, not advisory; exhaustion stops the loop with a named reason (`no_progress`, `tool_thrash`, `budget_exhausted`) | M | PARTIAL (global MAX_STEPS BUILT; per-role budgets PLANNED) | T |
| FR-AGENT-6 | Failure taxonomy first-class: no-progress detection, tool-thrash detection, citation-miss, hallucinated-citation, budget-exhausted — each reported in plain language and logged | S | PARTIAL (adapt-on-double-error rule in prompt BUILT; detectors PLANNED) | T |
| FR-AGENT-7 | The loop is a generator of audit/UI events consumed as an ndjson stream; the UI renders every step live (step → tool → observation → final/error/blocked) | M | BUILT | T/D |
| FR-AGENT-8 | On model-call failure the loop reports the error honestly and stops (no retry storm); model errors are audited | M | BUILT | T |
| FR-AGENT-9 | Human sign-off requirement (`signoff_required`) fires before any outbound/export of a deliverable, per role escalation setting | M | PLANNED (event defined; enforcement with 1.5.2) | T |
| FR-AGENT-10 | The loop may never invent values: unreadable inputs become `ILLEGIBLE` markers; unsupported claims are caught by the verifier before `final` | M | PARTIAL (prompt rules BUILT; verifier PLANNED) | D |

---

## 9. Tools (FR-TOOL)

Current inventory (11 tools, 5 families) in `orchestrator/tools/`:

| Family | Tools |
|---|---|
| Filesystem | `read_file`, `write_file`, `list_files` |
| Sandbox | `exec_sandbox`, `run_tests` |
| Knowledge | `kb_search` |
| Vision / OCR | `ocr_vision`, `extract_findings` |
| Generation | `gen_approval_note`, `gen_excel`, `gen_ppt` |

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-TOOL-1 | All tools are declared with name, description and args schema; the loop serialises the catalogue into the prompt; unknown tool calls return a corrective observation (never crash) | M | BUILT | T |
| FR-TOOL-2 | Filesystem tools are jailed to the workspace; attempts outside are refused with a `PermissionError`-style message that the agent must handle | M | BUILT | T |
| FR-TOOL-3 | Deliverable tools write only into `outputs/` and return a machine-greppable "saved <name> in outputs/" line that the UI turns into an artifact card | M | BUILT (`gen_docs.py`; UI artifact detection) | T/D |
| FR-TOOL-4 | `exec_sandbox` runs a written `.py` file in the isolation described in FR-SB, honouring `SANDBOX_MODE` (docker default), and returns exit code + truncated stdout/stderr | M | BUILT | T/D |
| FR-TOOL-5 | `run_tests` executes a pytest file in the sandbox and returns the result; the agent convention is: write `test_*.py`, run it, iterate once on failure before `final` | M | BUILT (integration into the loop's *iterate* behaviour is rehearsal-dependent) | D |
| FR-TOOL-6 | `ocr_vision` sends an image/scanned page to the local VLM lane and returns structured markdown; `ILLEGIBLE` markers are mandatory for unreadable areas | M | BUILT (prompt-level; structured-JSON upgrade Phase 1.5.3) | D |
| FR-TOOL-7 | `extract_findings` returns findings with severity/values where stated and explicit ILLEGIBLE for rest; per-field confidence + page provenance is the Phase 1.5.3 upgrade | M | PARTIAL | D |
| FR-TOOL-8 | `kb_search` returns excerpts with `[source, page]` citations, a top_k limit, and an explicit "no KB match" message that forbids invention | M | BUILT (lexical scorer; page currently always `p1` for PDFs — see FR-KB-3) | T |
| FR-TOOL-9 | Tool calls and results are audited (args and truncated result) with the task id | M | BUILT | I |
| FR-TOOL-10 | Spreadsheet work: `gen_excel` supports headers/rows and at least one **live formula**; pandas analysis in sandbox is the data-analysis path | M | BUILT | D |
| FR-TOOL-11 | Step-shown calculations: the R3 role performs calculations in the sandbox with the steps printed in output; `gen_excel`/docx carries the result | M | PARTIAL (sandbox path BUILT; no dedicated calc tool yet) | D |
| FR-TOOL-12 | The tool registry stays small (≈5 families); adding a *tool* is a code change by exception, adding a *model or role* is always data | M | BUILT (policy documented; inventory frozen) | I |

---

## 10. Sandbox (FR-SB)

*(Decision rationale: ONBOARDING_AND_WORKSTATIONS.md §7 — keep the sandbox; a virtual terminal
is disqualified by the PS's own wording and by egress risk.)*

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-SB-1 | Sandboxed code execution satisfies the PS's *"code execution in a sandbox"* literally: containerised, `--network none`, memory/CPU/PID caps, workspace-only mount, fresh container per execution call, disposed afterwards | M | BUILT (`exec_sandbox.py` docker mode + `sandbox/Dockerfile`) | T/D |
| FR-SB-2 | The sandbox image ships pytest, numpy, pandas, sympy, matplotlib so generated tests and analysis can run inside | M | BUILT (Dockerfile) | I |
| FR-SB-3 | Sandbox runs as non-root; no shell tooling is exposed beyond what the image provides | M | BUILT (Dockerfile `sandbox_user`) | I |
| FR-SB-4 | When Docker is unavailable the system may fall back to `SANDBOX_MODE=local` **only** with: a persistent visible banner ("SANDBOX DISABLED — dev mode, no isolation"), an audit record stating isolation was off, and a documented refusal to use it in the real deploy | M | PARTIAL (code prints the warning; banner + audit record PLANNED) | T/D |
| FR-SB-5 | Generated code never runs on the host in the default/demo configuration; `SANDBOX_MODE=local` is opt-in and loud | M | BUILT | T |
| FR-SB-6 | If the sandbox image is missing, the error names the exact build command; the demo continues with the decline recorded rather than silently skipping verification | S | BUILT (error message) | T |

---

## 11. Knowledge base (FR-KB)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-KB-1 | A local ingest pipeline builds the KB from org documents (txt/md/csv/docx now; pdf text via pypdf; scanned PDFs via the OCR/VLM lane) writing `kb/store.jsonl` — nothing leaves the machine, no cloud embeddings | M | BUILT (`kb/ingest.py`; PDF/DOCX need optional libs; scanned PDF path PLANNED via Phase 1.1) | T/I |
| FR-KB-2 | Chunking is structure-aware for SOPs (clause/heading paths where available), table-aware for inspection sheets, page-aware for scans | S | PARTIAL (fixed 900/120 char chunks today; page property exists) | T |
| FR-KB-3 | **Page numbers survive ingest** so citations like `[SOP/MECH/042 p14]` are true; today PDF page tracking is missing (all chunks carry `p1`) — this must be fixed before any citation claim is used on stage | M | PARTIAL (✗ known gap) | T |
| FR-KB-4 | `kb_search` answers carry `[source, page]` and the agent is required to cite whenever KB results are used; a citation-coverage verifier blocks `final` without citations for citation-required roles | M | PARTIAL (prompt rule BUILT; verifier PLANNED — Phase 2.2) | T/D |
| FR-KB-5 | Refusal policy: if max score < threshold and the agent still answers, a `grounding_warning` event is raised and the UI shows an amber "NOT GROUNDED IN YOUR DOCUMENTS" banner | M | PLANNED (Phase 2.2) | T/D |
| FR-KB-6 | Unreadable inputs produce `ILLEGIBLE` — never a guessed value; the OCR/extraction prompts and the renderer keep this structural | M | PARTIAL (prompt-level BUILT; structured rendering Phase 1.5.3) | D |
| FR-KB-7 | Retrieval upgrade path (BM25 pure-python → optional embeddings via local Ollama `/api/embed`, hybrid fuse, per-class prototypes) preserves the `kb_search` tool signature and the UI contract | S | PLANNED (Phases 3.1–3.2) | T |
| FR-KB-8 | Per-role corpus scoping: a role may only retrieve from its `reads` scopes; denied scopes are refused and logged | M | PLANNED (with gate 1.5.2) | T |
| FR-KB-9 | The KB's state is inspectable: chunk count, sources, last index time visible in the UI/doctor output | S | PARTIAL (`/api/health` shows registry + engine; KB stats PLANNED) | I |
| FR-KB-10 | **Two-lane knowledge, OKF-first for curated knowledge:** curated org knowledge (metric/definition rules, approval-note templates, runbooks, table schemas) is stored as Google **Open Knowledge Format** (v0.1) — one concept per markdown file with YAML frontmatter, linked, git-versioned, hash-chained; the router sends curated questions ("what is / how is X calculated / which is current") to the OKF index (deterministic file reads) before any vector search, and raw-evidence questions to `kb_search`; citations `[source]`/`[source, page]` mandatory in both lanes; `kb_search` signature and UI contract unchanged | M | PLANNED (Phase 3 — decision dated 2026-09-22; spec v0.1 so convention-level adoption, no new runtime) | T/D |

---

## 12. Models, registry and routing (FR-MODEL)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-MODEL-1 | The model registry (`models/registry.yaml`) is the single place a model is declared (id, provider, capabilities, rank, VRAM, quant, enabled, notes); selection is registry-driven | M | BUILT | T/I |
| FR-MODEL-2 | **Auto-selection**: L0 rules → L1 classifier → optional L2 judge → registry lookup with VRAM budget; every decision carries a human-readable reason + fallbacks + confidence + stage trail | M | BUILT (cascade; judge gated by `USE_LLM_JUDGE`) | T/D |
| FR-MODEL-3 | Auto-selection is demonstrated across **≥2 task types** (e.g. coding → coder model, scan → vision model) with the reason visible in the UI router card | M | BUILT (UI card) | D |
| FR-MODEL-4 | VRAM-budget awareness: a model that does not fit is not chosen; when nothing fits, the smallest capable candidate is used with an explicit reason ("nothing fits the N GB budget, using X with runtime swap") | M | BUILT | T |
| FR-MODEL-5 | Adding a model requires **admin approval** (member → request; admin → pending row with licence check + smoke test → approve → registry entry + audit). Solo mode = you are the admin | M | PLANNED (spec §5) | T/D |
| FR-MODEL-6 | Licence verification per weights before registry entry; AGPL/GPL model licences are disqualified for the shipped product | M | PARTIAL (policy documented; enforcement manual) | I |
| FR-MODEL-7 | Disabling a model (`enabled: false`) is the failure drill: the router reroutes via fallbacks and the UI shows the downgrade | M | BUILT (mechanism) / D (drill pending) | X |
| FR-MODEL-8 | Model swaps on tight VRAM are treated as a first-class cost: keep-alive tuned, lanes pre-warmed before judging; no cold-load surprise during the 7-minute demo | M | PLANNED (rehearsal item; `OLLAMA_KEEP_ALIVE` set in compose) | D |
| FR-MODEL-9 | Registry carries a version stamp; audit records reference it so a decision can be replayed against the exact registry state | S | PLANNED (Phase 1.5.1) | I |
| FR-MODEL-10 | Lane health is visible: engine reachable, models pulled vs registered, VRAM budget, sandbox mode | M | BUILT (`/api/health`, UI MODELS tab) | T/D |

---

## 13. Sovereignty & egress evidence (FR-SOV)

The PS: *"show, through logs or a visible network monitor, that no external calls are made at
any point. That's the actual proof of the sovereign claim, not just a statement of it."*

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-SOV-1 | **Layer 1 — topology:** all services (orchestrator, ollama, qdrant) run on a Docker network with `internal: true`; only the edge proxy is published, and on loopback; the sandbox runs with `--network none` | M | BUILT (compose + sandbox) / PARTIAL (not rehearsed on the deploy OS) | I/D |
| FR-SOV-2 | **Layer 2 — firewall:** host nftables/iptables default-deny for the airlock bridge with a greppable log marker (`SWB_BLOCKED_EGRESS`) | M | BUILT (`monitor/setup-firewall.sh`) / PARTIAL (rehearsal on Linux pending) | X |
| FR-SOV-3 | **Layer 3 — witness:** per-process evidence (Falco preferred) or Zeek flow log; blocked attempts visible in the UI radar within ~2 s of the attempt; honest "DEV: enforcement off" state when running outside the airlock deploy | M | PARTIAL (monitor docs + script BUILT; websocket/radar PLANNED — no `/ws` route exists yet) | D/X |
| FR-SOV-4 | A **deliberate-failure drill** is built in and demonstrable: "Attempt external call" fails on the airlocked deploy and the attempt is written to the audit log; on a dev host the UI reports honestly that the connection *succeeded* ("network open — enforcement is only in the compose deploy") | M | BUILT (`/api/demo/egress-attempt` + UI button) | D |
| FR-SOV-5 | Egress attempts (blocked and allowed) are countable from the audit log and displayed in the witness pane without faking | M | BUILT (witness counts derived from `/api/audit`) | T/D |
| FR-SOV-6 | No component phones home: no telemetry, no update checks, no licence server, no CDN dependencies, no cloud model endpoints; the LLM client only ever talks to the configured local base URL | M | PARTIAL — **⚠ compliance issue found: `frontend/` (landing page) loads GSAP from `cdn.jsdelivr.net`; that page must never be served from the sovereign deploy, or GSAP must be vendored locally** | I |
| FR-SOV-7 | A one-page **integrity certificate** can be exported for a CISO: period, record count, chain root hash, models used, roles used, egress summary, config hash | S | PLANNED (Phase 2.1/§9) | D |
| FR-SOV-8 | The deployment documents exactly which proof layers are active on the host at any time, and never displays a green state that is not enforced | M | PARTIAL (principle implemented in UI copy; enforcement-state wiring PLANNED) | I/D |

---

## 14. Audit & integrity (FR-AUD)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-AUD-1 | An append-only JSONL audit log records, at minimum: router decisions (with stages), tool calls and results, model/task errors, uploads, egress attempts, final answers | M | BUILT (`orchestrator/audit.py`, thread-locked append) | T/I |
| FR-AUD-2 | Records carry UTC timestamps and a task id; payloads are JSON-serialisable and greppable | M | BUILT | I |
| FR-AUD-3 | The log is readable in-app: tail/filter by event type and free text, with counts | M | BUILT (AUDIT tab; filter + search) | T/D |
| FR-AUD-4 | **Hash chain:** each record carries `prev_hash` + `hash` (SHA-256 over a canonical form); a `verify` endpoint re-walks the chain and reports the root hash and any broken link | M | PLANNED (Phase 2.1) | T |
| FR-AUD-5 | The UI exposes "Verify chain" with a green/red result, and a **tamper drill**: editing any line makes verification RED, naming the record | M | PLANNED (Phase 2.1; UI buttons present and honest) | X/D |
| FR-AUD-6 | Event conventions are stable and documented (this doc's event catalogue, §16) so later chaining does not change call sites | M | PARTIAL (events exist; catalogue documented here; registry version + decision fields land 1.5.1) | I |
| FR-AUD-7 | New events required by governance: `tool_gate`, `blocked`, `signoff_required`, `plan_proposed/approved/edited/denied`, `task_created`, `model_added`, `role_approved`, `grounding_warning` | M | PLANNED (with 1.5.2 / Phase 2) | T |
| FR-AUD-8 | Audit content is sufficient for a replay narrative: which model, which role+version, which registry version, which tools, which files written, why the loop stopped | M | PARTIAL (model/tools/files yes; role/registry versions PLANNED) | I |

---

## 15. Deliverables, generation & provenance (FR-DOC)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-DOC-1 | Word deliverables (approval note) render a PSU-shaped document: letterhead, subject, unit, ref/date, numbered sections (background/findings/recommendation/action), signature block | M | BUILT (`gen_approval_note`) | D |
| FR-DOC-2 | The approval note is the PS's headline artefact and must open in Word on stage, sourced from the scanned report + cited SOP clause | M | BUILT (generation) / D (live rehearsal pending) | D |
| FR-DOC-3 | Excel deliverables support headers/rows and at least one **live formula**; PowerPoint renders a title + bullets across slides | M | BUILT (`gen_excel`, `gen_ppt`) | D |
| FR-DOC-4 | Calculations are shown with intermediate steps and stated assumptions (via sandbox execution; carried into the deliverable) | M | PARTIAL (path exists; no dedicated calc tool/renderer yet) | D |
| FR-DOC-5 | Generated code deliverables end with a visible test run (pytest PASS) from the sandbox before handover | M | PARTIAL (tools BUILT; loop convention enforced by prompt — Phase 1.2 hardens it) | D |
| FR-DOC-6 | Every artifact is written under `outputs/`, named with a date-stamp where auto-generated, and referenced by the final answer | M | BUILT | T/D |
| FR-DOC-7 | **Provenance sidecar:** when provenance is supplied, the docx gains a short "5. PROVENANCE" section and a `<name>.provenance.json` sidecar (sha256, model id+quant+registry version, role id+version, sources, created_utc); `verify_provenance()` recomputes the hash. **Never called C2PA** | S | PLANNED (Phase 1.5.4) | T |
| FR-DOC-8 | Artifact verification: reopen-and-diff (paragraph/table/sheet counts, key fields) before handover | S | PLANNED | T |
| FR-DOC-9 | PDF export of documents uses a local, offline converter (LibreOffice headless) if/when PDF is offered | C | PLANNED | I |

---

## 16. User interface (FR-UI)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-UI-1 | One page, no build step, served locally; works in a modern browser on the demo machine | M | BUILT | T/D |
| FR-UI-2 | **Work tab** shows: drop zone (with role-specific hint), quick tasks, live step trace (user/router/tool/observation/blocked/sign-off/final/error), artifact cards, composer with attachments | M | BUILT | D |
| FR-UI-3 | **Router Decision panel** answers "which model and why": task class, model, reason, plan, lane, confidence as a **word first** (high/medium/low) with the number and a bar second, alternatives | M | BUILT | D |
| FR-UI-4 | **Sovereignty Witness panel** shows external flows, internal tool calls, blocked attempts, audit record count — all derived from the live log — plus the three drill buttons | M | BUILT | D |
| FR-UI-5 | Tabs exist for WORK, FILES, TASKS, ROLES ★, MODELS, ONBOARD, JOBS, GOVERN, AUDIT; navigation is instant and stateless | M | BUILT | D |
| FR-UI-6 | **Honesty rule in the UI itself:** any panel whose endpoint is not built carries a dashed `preview` chip naming the planned API; its buttons answer "not built yet — planned: \<endpoint\>" — never a fake control | M | BUILT | I/D |
| FR-UI-7 | A scripted **sample trace** can be loaded for layout review, every card marked `SAMPLE`; it can never be mistaken for a live run | S | BUILT | I |
| FR-UI-8 | The UI never displays chain/integrity green states that are not computed (current behaviour: honest "chain: not built (Phase 2.1)") | M | BUILT | I |
| FR-UI-9 | The workstation switcher reflects the active role and persists the choice; the tab bar shows the workstation context | S | BUILT (UI) / PLANNED (serve from role bundle) | T/D |
| FR-UI-10 | Accessibility & legibility for a non-ML judge: plain-language reasons, no raw prompt text exposed, no chain-of-thought dump | M | PARTIAL (reasons plain-language BUILT; audit detail is technical by design) | D |
| FR-UI-11 | FILES view lists uploads and generated deliverables derived from the audit log (honest: what happened, not a disk scan), with download pending until the files API exists | S | BUILT (derivation) / PLANNED (files API) | D |

---

## 17. Administration & governance (FR-ADM)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-ADM-1 | A GOVERN view exposes: sealed policy snapshot (+export), locked settings, autonomy ladder, per-role loop budgets, model ladder, knowledge sources, retention — with the three locked items visibly locked | M | PARTIAL (GOVERN tab layout BUILT with honest preview chips; endpoints PLANNED) | D |
| FR-ADM-2 | Locked settings cannot be enabled through the UI: egress default-deny, sandbox network=none, cloud fallback FORBIDDEN, telemetry none; any install-time weakening invalidates the integrity certificate and is stated on screen | M | PARTIAL (UI copy BUILT; enforcement PLANNED) | I/D |
| FR-ADM-3 | The **autonomy ladder** (L1 report-only → L2 assisted → L3 unattended) is implemented as data per role, with promotion criteria (evals ≥ 90% + verifier track record) and one-click demotion; promotion is a logged governance act | M | PLANNED | T/I |
| FR-ADM-4 | Configuration is a first-class artefact: sealed snapshots are versioned, diffable, attributable | M | PLANNED | I |
| FR-ADM-5 | An admin can disable a model (drill), retire a role, and revoke entitlements — each action audited | S | PLANNED | X |
| FR-ADM-6 | A `doctor`-style self-check reports: inference engine, sandbox probe, KB chunk count, audit chain verify, egress status — and exports the one-page integrity certificate | S | PLANNED | D |

---

## 18. Landing / presentation page (FR-LAND)

`sovereign-workbench/frontend/` is the **pitch page** (hero, problem, layers, demo,
architecture, foundry, sovereignty, models sections) with GSAP animation.

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-LAND-1 | The landing page is **not part of the sovereign product surface**: it must never be served from the air-gapped deployment, or its CDN dependencies must be vendored locally before any such use | M | ⚠ **VIOLATION TODAY** — `frontend/index.html` loads GSAP/ScrollTrigger/ScrollTo from `cdn.jsdelivr.net` (3 external requests) | I |
| FR-LAND-2 | If shown at the venue, it is shown from a pre-recorded capture or from a machine where the external request is acceptable (not the demo box, not during the sovereignty segment) | M | PLANNED | D |
| FR-LAND-3 | Landing-page claims must not exceed the demo/claim table (`PRODUCT.md` §5, `ARCHITECTURE.md` §8): no pooled inference, no async lane, no fine-tuning described as running | M | PARTIAL (copy says "zero cloud egress" — true only of the workbench deploy; add the scope note) | I |
| FR-LAND-4 | The landing page carries no analytics, fonts or icons from external origins | M | PARTIAL (GSAP CDN is the known offender; fonts/icons appear local — verify before use) | I |

---

## 19. Demo & rehearsal requirements (FR-DEMO)

| ID | Requirement | Pri | Status | Verify |
|---|---|---|---|---|
| FR-DEMO-1 | The 7-minute script (`demo/demo_script.md`) runs twice consecutively, unattended, at the demo tier with no live typing | M | PLANNED (rehearsal pending) | D |
| FR-DEMO-2 | The script covers, in order: sovereignty pane green at t=0 → coding task run+verified in sandbox → scan → findings with ILLEGIBLE → approval note docx opened live → deliberate egress failure on the radar → add-a-model-in-a-minute → scale slide | M | PARTIAL (beats exist; rehearsal + some UI beats pending) | D |
| FR-DEMO-3 | All models pre-pulled and every lane pre-warmed within the 2 minutes before judging; swap order measured and worst-case timeline known | M | PLANNED | D |
| FR-DEMO-4 | Failure-mode drill card rehearsed twice: model missing → `enabled:false` reroute; agent loop → MAX_STEPS; Docker blocked → loud dev-mode banner | M | PLANNED | X |
| FR-DEMO-5 | A screen recording of the full run exists offline as declared backup; if used, it is declared honestly | S | PLANNED | I |
| FR-DEMO-6 | Nothing on stage depends on venue internet, venue hardware beyond the team laptop, or any cloud service | M | PLANNED | D |

---

## 20. Non-functional requirements — performance, hardware, security

### 20.1 Performance & latency (NFR-PERF)

| ID | Requirement | Pri | Verify |
|---|---|---|---|
| NFR-PERF-1 | Interactive lane first response within ~5 s on the demo tier (first token budget); routing decisions are sub-second (L0/L1 stages are pure code; L2 judge only on ambiguity) | M | D |
| NFR-PERF-2 | A full agentic task (e.g. scan → note) completes inside the 7-minute demo window including model swaps | M | D |
| NFR-PERF-3 | Cold lane load from disk is measured and budgeted (30–90 s on the 6 GB tier); lanes are pre-warmed before judging and the timeline is rehearsed, not hoped for | M | D |
| NFR-PERF-4 | Routing eval runs hermetically (no Ollama) in milliseconds per case; the whole ~30-case suite completes in seconds | S | T |
| NFR-PERF-5 | The audit UI stays responsive with ≥ 1,000 records (tail 200 default; filters client-side) | S | T |

### 20.2 Hardware & deployment (NFR-HW)

| ID | Requirement | Pri | Verify |
|---|---|---|---|
| NFR-HW-1 | **The 6 GB profile is the release gate**: every test, eval and rehearsal passes on a 6 GB mid-range GPU (demo machine: RTX 4050 6 GB laptop) | M | D |
| NFR-HW-2 | RAM/disk minimums are stated and checked: 16 GB RAM minimum; disk sized for the chosen model pool + images + workspace; the installer refuses rather than half-installs | M | D |
| NFR-HW-3 | CPU-only mode is a supported degraded profile with an honest banner; it is rehearsed, not theoretical | M | X/D |
| NFR-HW-4 | Tier profiles (T0/T1/T2/T3) are selected by registry/config (`VRAM_BUDGET`, profile files) with no code forks | M | I |
| NFR-HW-5 | The offline bundle restores on a clean machine with zero internet: images, weights, wheels, seed data, checksums verified before use | M | X |
| NFR-HW-6 | The deploy OS story is explicit: Linux + Docker is the sovereign deploy; Windows + WSL2 is dev; Falco-class witness requires Linux | M | I/D |

### 20.3 Security & isolation (NFR-SEC)

| ID | Requirement | Pri | Verify |
|---|---|---|---|
| NFR-SEC-1 | Zero egress by construction (topology) + default-deny with LOG (firewall) + per-process witness where available; the sandbox has no network at all | M | X/D |
| NFR-SEC-2 | Secrets: none required beyond the local admin password; no API keys exist anywhere in the system (there are no cloud integrations to key) | M | I |
| NFR-SEC-3 | Generated code is treated as untrusted: sandbox-only, resource-capped, workspace-scoped, ephemeral | M | T |
| NFR-SEC-4 | Role-scoped permissions are enforced in code (denials, write-roots, tool lists) independent of any prompt | M | T |
| NFR-SEC-5 | The UI is loopback-only by default; any LAN exposure is an explicit host decision, documented, never a default | M | I/D |
| NFR-SEC-6 | Audit log is append-only and (Phase 2.1) tamper-evident; deletion or edit is detectable and reported | M | X |
| NFR-SEC-7 | Dependency surface stays minimal (FastAPI, httpx, pyyaml, python-docx, openpyxl, python-pptx, pymupdf/pypdf as needed); every addition requires a justification tied to a PS criterion | M | I |

### 20.4 Reliability & failure behaviour (NFR-REL)

| ID | Requirement | Pri | Verify |
|---|---|---|---|
| NFR-REL-1 | The system prefers to *look broken over looking right*: unenforced states are displayed as unenforced (dev-mode banner, "NOT ENFORCED — dev host", "chain: not built") | M | I/D |
| NFR-REL-2 | Tool failure produces an observation the agent can route around; the loop never dies on a tool error | M | T |
| NFR-REL-3 | Model errors stop the loop with an honest message and an audit record; no retry storms | M | T |
| NFR-REL-4 | All loops are bounded: steps, tool calls, wall-clock per role; exhaustion is reported with a named reason | M | T |
| NFR-REL-5 | Interruptions (crash, power) are recoverable: task/run state is on disk in human-readable form; resume is offered, never silent | S | X |
| NFR-REL-6 | Every failure mode in USER_GUIDE §11 has a designed, visible response (the table is a requirement list, not prose) | S | D |

### 20.5 Compliance, licensing & data (NFR-COMP)

| ID | Requirement | Pri | Verify |
|---|---|---|---|
| NFR-COMP-1 | Code licence hygiene: project code and dependencies stay permissive (MIT/Apache-2.0-compatible); no AGPL/GPL components in the shipped product | M | I |
| NFR-COMP-2 | Model licence hygiene: verified **per weights** before registry entry; AGPL-licensed model weights are disqualified; licence provenance recorded in the registry or its notes | M | I |
| NFR-COMP-3 | Demo data is public or synthetic only (no proprietary data): CSB/NRC scans, open P&IDs, synthetic logs — asserted in the demo prep checklist | M | I |
| NFR-COMP-4 | Local data handling: documents, KB, artifacts and logs stay on the machine; export is explicit, human-initiated, and audited | M | I |
| NFR-COMP-5 | DPDP posture (deployment story): data residency is trivially satisfied because nothing leaves; retention policy is roadmap, and is labelled as such | S | I |
| NFR-COMP-6 | Third-party attributions are listed (models, libraries) in the deployment docs | S | I |

### 20.6 Usability & honesty UX (NFR-USE)

| ID | Requirement | Pri | Verify |
|---|---|---|---|
| NFR-USE-1 | A non-ML reader can answer "which model and why" from the router card without training | M | D |
| NFR-USE-2 | Confidence is shown as words first, numbers second; no raw logits or prompt text | M | I |
| NFR-USE-3 | Refusals and ILLEGIBLE markers are presented as correct behaviour, not as errors | M | D |
| NFR-USE-4 | Every screen that shows sample/preview data marks it (SAMPLE / preview chips); nothing mock is presentable as live | M | I |
| NFR-USE-5 | The UI language is plain and free of marketing superlatives; claims are scoped ("this deployment", "on this tier") | M | I |

### 20.7 Maintainability & extensibility (NFR-MAINT)

| ID | Requirement | Pri | Verify |
|---|---|---|---|
| NFR-MAINT-1 | Adding a **model** = weights + one registry entry (with admin approval). Adding a **role** = a folder of two YAML files. Neither is a code change | M | T/I |
| NFR-MAINT-2 | The tool registry stays small (5 families); new tool families require a documented justification against a PS criterion | M | I |
| NFR-MAINT-3 | Router, tools, loop and UI are decoupled: tools do not know the router; the UI consumes events, not internals | M | I |
| NFR-MAINT-4 | Tests are hermetic where possible (stdlib-only runner, no Ollama/GPU): router tests, future loop + policy tests run anywhere | M | T |
| NFR-MAINT-5 | Documentation-drift control: any change to behaviour updates the docs that claim it (PRODUCT/ARCHITECTURE/PLAN/REQUIREMENTS/UI chips) in the same change | M | I |
| NFR-MAINT-6 | Upgrade paths preserve interfaces: retrieval upgrade (BM25→hybrid), classifier upgrade (keyword→embeddings), sandbox tier upgrade (container→microVM) all keep tool signatures and the UI contract | S | I |

### 20.8 Evaluation & observability (NFR-EVAL)

| ID | Requirement | Pri | Verify |
|---|---|---|---|
| NFR-EVAL-1 | Routing eval: ~30 labelled prompts across the 8 task classes; report includes accuracy, per-class confusion, a **calibration table** (accuracy within confidence buckets) and mean latency | M | T |
| NFR-EVAL-2 | The eval report carries an honesty header: *indicative, n≈30; threshold tuned and reported on the same set — a calibration smoke-test, not a benchmark* | M | I |
| NFR-EVAL-3 | Extraction eval: field-level match against ground truth on 2–3 public scanned reports | S | D |
| NFR-EVAL-4 | Latency numbers per lane measured at the demo VRAM profile and cited on the deck | S | D |
| NFR-EVAL-5 | Every number shown on a slide is reproducible by a judge through the shipped scripts | M | D |
| NFR-EVAL-6 | Observability minimum: health endpoint, audit tail, witness counts, KB stats — all in-product, no external monitoring stack | M | D |

---

## 21. Interface requirements (API surface)

### 21.1 Endpoints that exist today (BUILT)

| Method & path | Purpose | Consumed by |
|---|---|---|
| `GET /` | serves the workbench UI (`ui/index.html`) | browser |
| `GET /api/health` | inference reachability, registry models, VRAM budget, sandbox mode | header chips, MODELS tab |
| `GET /api/registry` | model entries | MODELS tab |
| `POST /api/chat` | runs router + agent loop; streams ndjson events (`router`, `step`, `tool`, `observation`, `blocked`, `signoff_required`, `final`, `error`) | WORK feed |
| `POST /api/upload` | stores a file into `workspace/uploads/` and audits it | drop zone |
| `GET /api/audit?n=` | tail of the audit log | AUDIT tab, FILES derivation, witness counts, recent events |
| `POST /api/demo/egress-attempt` | deliberate egress probe; reports blocked/allowed **honestly** and audits the attempt | witness pane |

### 21.2 Endpoints specified and expected by the UI (PLANNED — the front end names them in preview chips)

| Method & path | Purpose | Requirement |
|---|---|---|
| `GET /api/system` | hardware detection result (CPU/RAM/disk/GPU, warnings) | FR-ONB-2 |
| `GET/POST /api/models/provision` | staged / bundle / pull probe + provisioning status stream | FR-ONB-4 |
| `GET /api/models/pending` · `POST /api/models/request` · `POST /api/models/approve` · `POST /api/models/disable` | model governance flow | FR-MODEL-5 |
| `GET /api/roles` · `POST /api/roles` · `POST /api/roles/{id}/clone` · `POST /api/roles/{id}/retire` | role bundle CRUD | FR-ROLE-1 |
| `POST /api/compile-role` · `POST /api/roles/{id}/evaluate` · `POST /api/roles/{id}/approve` | Role Foundry compile → eval → approve | FR-ROLE-4 |
| `GET/POST /api/tasks` · `POST /api/tasks/{id}/assign` · `POST /api/tasks/{id}/run` · `POST /api/tasks/{id}/complete` | task board | FR-TASK-1..8 |
| `GET /api/files?dir=outputs` · `GET /api/files?path=…` | deliverable listing + download (currently "download pending" in UI) | FR-UI-11 |
| `GET /api/sources?artifact=…` | the cited sources behind an artifact | FR-KB-4, FR-DOC-7 |
| `POST /api/plan/{task}/approve` · `/edit` · `/deny` | plan gate decisions | FR-AGENT-2 |
| `GET /api/policy` (+ `/snapshot`, `/history`) | sealed policy + versions/diffs | FR-ADM-1, FR-ADM-4 |
| `GET /api/jobs` · `POST /api/jobs/{id}/resume|cancel` | interactive/async queues (async = roadmap) | FR-UI-5, spec §9 |
| `GET /api/audit/verify` | re-walk the hash chain, return root hash + first break | FR-AUD-4 |
| `GET /api/audit/certificate` | one-page integrity certificate (PDF/JSON) | FR-SOV-7 |
| `POST /api/audit/tamper-drill` | flip one byte in a copy, expect RED | FR-AUD-5 |
| `WS /ws/radar` | per-process witness stream (Falco/Zeek) → witness pane | FR-SOV-3 |

**Contract rules:** every endpoint returns honest failure states (no fake success); every
mutating endpoint writes an audit record; the UI must not add a control before its endpoint
exists (the preview-chip pattern is the interim).

---

## 22. Data & artefact requirements

### 22.1 Repository/on-disk layout (mandated)

```
models/registry.yaml      model declarations (single source; versioned)
roles/<id>/role.yaml      role governance (reads, denials, tools, budgets, autonomy)
roles/<id>/workstation.yaml  role layout (presentation only; cannot widen permissions)
roles/<id>/evals/*.jsonl  eval cases + results
logs/audit.jsonl          append-only audit trail (hash-chained in Phase 2.1)
kb/store.jsonl            KB chunks with source+page metadata
workspace/uploads/        user-supplied inputs
workspace/outputs/        generated deliverables (docx/xlsx/pptx/py + provenance sidecars)
workspace/STATE.md        run/task checkpoint (human-readable)
config/sealed/…           sealed policy snapshots (versioned, diffable)
```

### 22.2 Registry entry (required fields)

`id, provider, capabilities[], rank, vram_gb, quant, enabled, notes` — plus planned:
`version` (registry-level stamp, Phase 1.5.1), `license` (per-weights verification).

### 22.3 Role bundle (required fields — enforced by the roles API when it lands)

See `roles/README.md` for the full contract. Minimum: `role, version, status, owner,
description, reads, denied, tools_allowed, tools_denied, models{prefer,fallback,forbid},
citations, refusal_policy, honesty, output_template, escalation, autonomy, loop_budget,
verifier, evals`.

### 22.4 Audit event catalogue (names are contract)

**BUILT:** `router`, `tool_call`, `tool_result`, `final`, `model_error`, `task_error`,
`upload`, `egress_attempt`.
**PLANNED (governance):** `tool_gate`, `blocked`, `signoff_required`, `plan_proposed`,
`plan_approved`, `plan_edited`, `plan_denied`, `task_created`, `task_completed`,
`model_added`, `model_requested`, `role_approved`, `role_retired`, `grounding_warning`,
`provenance_written`, `policy_sealed`, `policy_changed`.
**Rules:** event names never change once consumed by the UI; payloads are additive only;
`task` id on every record; UTC ISO timestamps.

### 22.5 Provenance sidecar (planned, Phase 1.5.4)

`<artifact>.provenance.json` = `{artifact, sha256, model{id,quant,registry_version},
role{id,version}, sources[{source,page}], created_utc}` + `verify_provenance()` helper.

---

## 23. Traceability — PS requirement → our requirements → proof

**Official "Expected Solution" sentences** (E1–E6) and **Description** requirements (D1–D8):

| PS requirement | Our requirements | Proof on stage (7-min) |
|---|---|---|
| **E1** working local deployment on one workstation / mid-range GPU (smaller models sanctioned) | FR-CORE-4/9, NFR-HW-1..4 | the machine boots and runs; header shows tier T1 · 6 GB |
| **E2** model auto-selection across ≥2 task types | FR-MODEL-1..4, FR-UI-3 | router card: code → coder model; scan → vision model, each with a reason |
| **E3** agentic task end-to-end (scanned report → findings → Word approval note) | FR-AGENT-1/2, FR-TOOL-6/8, FR-DOC-1/2, FR-WS-2 | drop scan → findings table with ILLEGIBLE → `.docx` opened in Word |
| **E4** coding task run and verified in sandbox | FR-TOOL-3/4/5, FR-SB-1, FR-WS-4 | code written → sandbox run → pytest PASS visible |
| **E5** multimodal (image / scanned document understanding) | FR-TOOL-6/7, FR-WS-3 | P&ID/handwriting/question path in the Reviewer workstation |
| **E6** proof via logs/network monitor that no external calls are made | FR-SOV-1..8, FR-AUD-1..8, NFR-SEC-1 | witness pane green; deliberate egress fails and is logged; (Phase 2.1) chain verify + tamper drill |
| **D1** not locked to one model; multiple models at once | FR-MODEL-1..10, NFR-MAINT-1 | MODELS tab shows the registry; add-a-model beat |
| **D2** automatically pick the right model per task | FR-MODEL-2/3/4 | router card, again |
| **D3** new models addable later without redesign | FR-MODEL-1/5, NFR-MAINT-1 | add a registry entry → selectable immediately (admin flow planned) |
| **D4** agent plans multi-step, uses tools (files, code exec, spreadsheet, doc search), iterates | FR-AGENT-1..7, FR-TOOL-1..12 | step trace with tools and observations; plan gate (Phase 1.5.2) |
| **D5** scanned PDFs, handwriting, drawings, photos via on-device OCR/vision | FR-TOOL-6/7, FR-KB-1/6, FR-WS-3 | vision lane + ILLEGIBLE honesty |
| **D6** real deliverables (notes, PPT/Word/Excel, working code, calcs with steps) | FR-DOC-1..9, FR-TOOL-10/11 | docx/xlsx opened live; code + tests; calc steps |
| **D7** grounding in org manuals/SOPs/correspondence via local KB connector, nothing external | FR-KB-1..9, FR-TOOL-8, FR-ROLE-2 | cited clause `[SOP/MECH/042 p14]`; refusal on silent SOP |
| **D8** nothing leaves the premises | all of §13 + NFR-SEC | as E6 |

---

## 24. Open risks, gaps and questions the team must close

Ordered by how likely they are to cost the demo or a criterion.

| # | Risk / gap | Severity | Requirement at stake | Mitigation / next action |
|---|---|---|---|---|
| R1 | **Demo rehearsed nowhere yet** — no end-to-end run at the demo tier, models not pulled on the LOQ | critical | FR-CORE-9, FR-DEMO-1..4 | Phase 0 bring-up on the demo machine; runs twice consecutively |
| R2 | **KB page numbers wrong** (all `p1`) — a citation claim on stage would be false | high | FR-KB-3 | fix ingest page tracking before any citation is used as proof |
| R3 | **Role denials not enforced yet** (gate unbuilt) — "denials are enforced" is currently a UI claim, not a behaviour | high | FR-ROLE-3, FR-AGENT-4 | Phase 1.5.2 is the highest-value build item |
| R4 | **Model download at venue impossible** — provisioning must load from bundle; wizard must never hang | high | FR-ONB-4, FR-CORE-7 | bundle built + restore rehearsed (Phase 4.1) |
| R5 | **Model-swap latency vs the 7-minute window** | high | NFR-PERF-2/3, FR-MODEL-8 | pre-warm lanes; measure worst case; consider 9B single-resident profile on 8 GB |
| R6 | **`frontend/` landing page loads GSAP from a CDN** — a zero-egress violation if ever served from the sovereign box | high | FR-SOV-6, FR-LAND-1 | vendor GSAP locally or keep the landing page off the deploy; decide before the deck |
| R7 | PaddleOCR-VL CPU/llama.cpp speed unvalidated | medium | FR-KB-1, E5 | validate or use Qwen3-VL-4B as sole OCR (Phase 1.1 decision) |
| R8 | Disk: C: at 17.6 GB free on the dev box | medium (dev) | NFR-HW-2 | reclaim or use the external SSD (doubles as offline bundle) |
| R9 | dGPU phantom (Code 45) on the dev box — dev-only issue | low (demo) / high (dev) | — | demo machine is the LOQ; dev box stays CPU/dev |
| R10 | Verifier (citation coverage, unsupported claims) unbuilt — "verifier before autonomy" is unproven | medium | FR-ROLE-5, FR-AGENT-10, FR-KB-4 | Phase 2.2; needed before any L2 claim |
| R11 | Audit chain, certificate, tamper drill unbuilt | medium | FR-AUD-4/5, FR-SOV-7 | Phase 2.1; high deck value, schedule early |
| R12 | Witness radar (Falco/Zeek → WS) unbuilt; no `/ws` route exists yet | medium | FR-SOV-3 | Phase 2.3; fall back to dmesg/file-tail witness if time is short |
| R13 | Eval numbers (routing accuracy, calibration) not yet produced | medium | NFR-EVAL-1..5 | Phase 1.5.5; ship with the honesty header |
| R14 | Backup screen recording not made | low | FR-DEMO-5 | record one clean run early, not on the last night |
| R15 | Terminology drift across docs (Sovereign Workbench vs KARKHANA; "role" vs "workstation") | low | NFR-MAINT-5 | team ratifies the product name (PRODUCT.md §6 ACTION) |

---

## 25. Verification & test plan (how each class is checked)

| Layer | What it covers | Tooling | Runs without GPU/Ollama? |
|---|---|---|---|
| Unit / hermetic tests | router cascade, registry selection/fallback, policy gate (1.5.2), provenance hash (1.5.4), findings renderer (1.5.3), audit event shape (1.5.1) | stdlib runner (`python -m tests.test_<x>`) per existing convention; pytest optional | yes |
| Integration test (fake LLM) | loop sequence write → run → verify, MAX_STEPS guard, blocked-tool routing (Phase 1.3, extended with the gate) | scripted model stubs | yes |
| Eval harness | routing accuracy + calibration (~30 cases), extraction accuracy vs ground truth, latency per lane | `eval/` runner writing `eval/report.md` with honesty header | routing yes; extraction no |
| Drills (rehearsed, timed) | egress attempt; tamper drill; model disabled → reroute; Docker absent → banner; power-cut → resume | manual (X class), scripted where possible | no |
| Rehearsals (D class) | the 7-minute script twice consecutively at the demo tier; CPU-only profile once | checklist per FR-DEMO | no |
| Inspections (I class) | licences (code + per-weights), config/policy snapshots, landing-page egress audit, docs drift | checklist review | yes |

**Definition of done for the SIH deliverable:** all **M** requirements at least PARTIAL with a
named owner, and every requirement marked in the `E*`/`D*` traceability table (§23) verified
by its proof column. Anything not ready is either cut from the demo script or explicitly
labelled `[ROADMAP]` — never quietly dropped.

---

## 26. Acceptance gates (in order — each gate blocks the next)

1. **Gate A — Sovereignty:** witness pane green from t=0 on the deploy OS; deliberate egress
   attempt fails and is logged; (target) chain verify + tamper drill red/green. *(E6, D8)*
2. **Gate B — Selection:** router card explains ≥2 task types with reasons; registry add-a-model
   works. *(E2, D1–D3)*
3. **Gate C — Agentic deliverable:** scan → findings (ILLEGIBLE honest) → approval note opened
   live. *(E3, E5, D5–D7)*
4. **Gate D — Verified code:** coding task runs in the sandbox, tests pass, visible. *(E4)*
5. **Gate E — Governance:** plan gate + role denials enforced; blocked action visible and
   audited; (target) plan-approve/edit/deny path. *(D4, FR-ROLE-3, FR-AGENT-2/4)*
6. **Gate F — Venue survival:** offline restore on a clean machine; 7-min script twice;
   failure drills twice; backup recording exists. *(E1, NFR-HW-5, FR-DEMO)*

---

## 27. Appendix

### A. Component inventory that exists today (2026-09-20)

`orchestrator/` (config, audit, llm, registry, router[rules, classifier, router], agent[loop, prompts], tools[fs_ops, exec_sandbox, kb_search, ocr_vision, gen_docs], main.py) ·
`ui/index.html` (9 tabs, role switcher, witness) · `roles/` (3 bundles + README) ·
`models/registry.yaml` · `kb/ingest.py` + `store.jsonl` · `sandbox/Dockerfile` ·
`monitor/` (setup-firewall.sh, README) · `docker/` (compose airlock, nginx, Dockerfiles,
offline-bundle.md) · `demo/` (script, seed SOPs, sample-doc generator) ·
`tests/test_router.py` · `frontend/` (landing page — see FR-LAND caveats).

### B. Environment variables (contract)

`OLLAMA_BASE` · `LLM_TIMEOUT_S` · `VRAM_BUDGET` · `REGISTRY_PATH` · `USE_LLM_JUDGE` ·
`JUDGE_MODEL` · `MAX_STEPS` · `WORKSPACE` · `SANDBOX_MODE` (docker|local) ·
`SANDBOX_IMAGE` · `KB_STORE` · `AUDIT_LOG`. New variables must be documented here in the
same change (NFR-MAINT-5).

### C. Glossary

| Term | Meaning here |
|---|---|
| **Workstation** | the role-bound home screen (layout + defaults) a user lands on |
| **Role bundle** | folder of `role.yaml` (governance) + `workstation.yaml` (layout) + `evals/` |
| **Gate (code gate)** | deterministic `policy_check` between a tool request and its execution |
| **Plan gate (human gate)** | approve/edit/deny before the loop executes the plan |
| **Lane** | a model slot with a capability (fast, code, vision, reasoning, embeddings) |
| **Tier (T0–T3)** | hardware profile (CPU-only → pooled server), config-selected |
| **Witness** | the visible evidence pane(s) proving egress state and audit integrity |
| **ILLEGIBLE** | the mandated marker for unreadable inputs — never a guessed value |
| **Preview chip** | the UI marker on any panel whose endpoint is not yet built |

### D. Document control

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-09-20 | Initial requirements specification: FR-ENT/CORE/ONB/WS/ROLE/TASK/AGENT/TOOL/SB/KB/MODEL/SOV/AUD/DOC/UI/ADM/LAND/DEMO; NFR-PERF/HW/SEC/REL/COMP/USE/MAINT/EVAL; interfaces; data schemas; PS traceability (E1–E6, D1–D8); risks R1–R15; acceptance gates A–F. |

**Reviewers / sign-off:** team lead ☐ · demo owner ☐ · docs owner ☐ · (admin sponsor, if any) ☐
