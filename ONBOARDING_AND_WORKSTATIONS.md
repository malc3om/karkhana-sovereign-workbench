# KARKHANA â€” Onboarding, Workstations & Task Board (spec v0.1, 2026-09-20)

> Companion to `PRODUCT.md` (what we build), `ARCHITECTURE.md` (how), `USER_GUIDE.md` (the
> imagined finished product) and `IMPLEMENTATION_PLAN.md` (build order). This file specifies
> the **user-facing flow above the engine**: first boot â†’ onboarding â†’ provisioning â†’
> loading â†’ **workstation** with a task board. It is the contract the UI lays out now and
> the backend wires later â€” every planned endpoint is named.

---

## 1. First boot â€” what the user sees

1. **Boot.** Services start; the header shows api / engine / tier / sandbox checks (already live).
2. **No sealed config found â†’ full-screen first-run wizard**: *"Welcome to KARKHANA.
   Set up this machine â€” nothing leaves it, ever."* Seven steps, resumable, skippable only
   where safe:

   | # | Step | What it does |
   |---|---|---|
   | 1 | **Administrator** | creates the local admin account (SSO/LDAP = roadmap); forces password change |
   | 2 | **Machine profile** | hardware detected locally (see §2), shown honestly, overridable with a re-check |
   | 3 | **Usage mode** | **Solo** (one person, sees all roles) · **Team — admin** (creates the org, owns approvals) · **Team — member** (joins an existing config; cannot add models or roles) |
   | 4 | **Knowledge sources** | folders + sync/once/watch per source (see §8) |
   | 5 | **Models** | recommended list for this machine, or **Automatic** (§2) |
   | 6 | **Guardrails** | egress / cloud fallback / telemetry shown **locked**; sign-off requirement confirmed |
   | 7 | **Seal** | writes the signed config snapshot; versioned; later changes are diffs with an author |

3. **Loading screen after Seal** (the "setting up your workstation" moment): animated status
   lines that each resolve to a *real* result â€” `checking hardwareâ€¦ ok`, `loading model poolâ€¦
   3/3 staged`, `indexing knowledge baseâ€¦ 4,582 files`, `probing sandboxâ€¦ network=none
   verified`, `sealing policyâ€¦ root hash â€¦`. **Honesty rule:** a line that fails says so
   (amber/red) and names the fix; no fake ticks, no infinite spinner. Skippable to the
   workstation in dev mode, with the banner left on.
4. **Landing = your workstation** (§3). The wizard never appears again; it is re-openable as
   *Settings â†’ Setup* (admin).

---

## 2. Hardware detection & model provisioning â€” honest mechanics

**Detection (local, no network):** CPU cores/arch (stdlib), system RAM (stdlib), free disk
(`shutil.disk_usage`), GPU name + VRAM + driver (`nvidia-smi --query-gpu=...`, subprocess),
plus a note when the dGPU is present but unusable (our own RTX 3050 "phantom" case is the
template: report it, don't fail).

> **Reference note (verified 2026-09-20):** `github.com/MrXujiang/ai-detector` is a real
> hardware-fit tool ("check which models your PC can run") â€” good reference for the
> *model-fit list UX* and its model-size table. We do **not** ship it: the freeze says
> Ollama + our own code, and our preflight must be in-process and auditable. Steal the UX,
> own the implementation.

**Recommendation list:** derived from `models/registry.yaml` tiers. Each row: model id,
size (GB), quant, what it is for, and one of `recommended for this machine` / `fits with
swapping` / `won't fit`. The user picks rows, or presses **Automatic** (we pick the tier
profile + the model set from the detection result).

**The venue truth â€” say it in the wizard:** *"Downloading requires internet. This machine
will be used air-gapped: weights must come from the offline bundle."* Concretely, the
provisioning step probes in this order and never hangs:

1. model already staged locally (`ollama list` / local store) â†’ nothing to do;
2. offline bundle present on the SSD â†’ load from bundle (checksums verified);
3. internet available **and** admin policy allows it â†’ `ollama pull`;
4. none of the above â†’ clear error naming exactly which model file is missing and where
   it was expected. Missing models are never a crash â€” the registry fallback reroutes and
   the router card shows the downgrade.

---

## 3. Workstations â€” one role, one home

A **workstation** is the home screen a role gets: title, quick actions, upload kinds,
aside panels, artifact types, task-board defaults, plan-gate behaviour. It is **data**:
`roles/<id>/workstation.yaml` (layout) + `roles/<id>/role.yaml` (governance) â€” see
`sovereign-workbench/roles/README.md`. **Layout can never widen permissions**: the
guard-before-tool gate reads the role file only.

**Role switcher** (header, right): shows only roles the user is entitled to; Solo mode
sees all. Switching applies the workstation *and* the governance: a task run under the
Reviewer cannot call `exec_sandbox` no matter what the prompt says â€” the block is visible
in the feed and in the audit log.

### The three major roles (defined in `sovereign-workbench/roles/`)

- **R1 · Maintenance Approval Drafter** — Persona: Technical Executive / Section Officer,
  Mechanical Maintenance. Proves: scan â†’ findings â†’ **Word approval note**, SOP-cited
  (the PS's headline example).
- **R2 · Inspection & Drawing Reviewer** — Persona: Inspector / Section Officer,
  Inspection. Proves: **multimodal** understanding (P&IDs, handwriting, photos),
  `ILLEGIBLE` honesty, disagreement flagging vs SOP.
- **R3 · Internal Tools Engineer** — Persona: Engineer, IT / Automation. Proves:
  **coding task run and verified in a sandbox**, calculations with steps shown, data
  analysis â€” the PS's third demo beat, and the reason `exec_sandbox` exists.

(+ one seeded **non-major** example kept for the clone-and-edit story: vendor
correspondence summarising.)

| | R1 Approval Notes | R2 Inspection & Drawings | R3 Internal Tools |
|---|---|---|---|
| Home title | "Approval Notes" | "Inspection & Drawings" | "Internal Tools & Data" |
| Quick tasks | draft note · summarise scan · pull SOP clause | review vs SOP/SAFE/011 · read P&ID · handwriting | script+tests · log analysis · calc w/ steps |
| Accepts | PDF/photo scans, notes, sheets | PDF, P&ID scans, TIFF, handwriting photos | CSV/XLSX logs, standards, `.py` |
| Primary artifacts | `.docx` note, `.xlsx` | `.xlsx` register, review note | `.py` + passing tests, `.xlsx`, `.pptx` |
| Model lane | vision â†’ reasoning | vision â†’ reasoning | **code** â†’ reasoning |
| Key tools | `kb_search`, `ocr_vision`, `extract_findings`, `gen_approval_note` | `ocr_vision`, `extract_findings`, `gen_excel` | `write_file`, `exec_sandbox`, `run_tests`, `gen_excel` |
| Denied (enforced) | `exec_sandbox`, `write_file`, any outbound | `exec_sandbox`, `gen_approval_note` | `gen_approval_note`, any outbound |
| Autonomy | L1 | L1 | L1 |
| Plan gate | always asks | always asks | always asks (writes_only at L2) |

**"Create my own role"** = the ROLES tab (Role Foundry), admin only: answer the
interview, review the compiled YAML, install as a draft, then approve. The compiler clamps every grant to what the organisation already permits, so a new role can only narrow authority. A user-built workstation is the
same two files.

---

## 4. The task board (to-do tasker)

**Toggleable, two views, one data model.** Toggle lives in two places: the **TASKS tab**
(full board) and a collapsible **"My tasks"** aside card on the workstation (state
remembered per user). Default view comes from `workstation.yaml â†’ todo.default_view`.

| View | Who | Shows |
|---|---|---|
| **My tasks** | everyone | tasks assigned to me or created by me; "Run now" starts a work-area run with my active role preselected |
| **Team board** | admin / lead | all tasks by assignee and status; **create task for an employee, for a team, or for myself**; reassign; reopen |

**Task object** (local, audited, never leaves the machine):

```yaml
id: t-0007
title: "P-101 vibration â€” draft approval note"
assignee: r.kulkarni
created_by: unit.head.mech          # admin or self
role: maintenance-approval-drafter  # the workstation it will run under
inputs: [uploads/inspection_P101_2026-09.pdf]
due: 2026-09-22
status: queued        # queued | in_progress | waiting_on_you | done | failed
artifact: null        # filled on completion (path + sha256)
audit_ref: null       # task id appended to every audit record of the run
```

**Why the statuses matter:** `waiting_on_you` is the bridge to §6 — a plan awaiting
approval, a sign-off awaiting a signature, or an ILLEGIBLE field needing adjudication all
park the task there instead of blocking the workstation. On restart, a task resumes from
its `STATE.md` checkpoint (same mechanism as the loop).

**Rules:** employees see their tasks only; admins see the board; creating a task for
someone is logged (`task_created` with author); completing a task attaches the artifact +
its audit reference; a task can never change a role's permissions â€” it only runs under an
existing role.

*Planned endpoints:* `GET/POST /api/tasks` · `POST /api/tasks/{id}/assign` ·
`POST /api/tasks/{id}/run` · `POST /api/tasks/{id}/complete`.

---

## 5. Model governance â€” admin approval only

Adding a model is **provisioning**, not tinkering. Rules:

1. A **member** can *request* a model (request lands in the admin queue, with the reason);
   only an **admin** can add one. Solo mode = you are the admin.
2. Adding = drop the weights locally (or point at a local GGUF) â†’ MODELS tab shows a
   **pending** row: id, size, quant, VRAM estimate, **licence check** (per-weights, not
   per-repo â€” AGPL is disqualified for a PSU product), and a smoke test run (does it answer
   and do strict-JSON tool-calls?).
3. Admin **approves** â†’ one `registry.yaml` entry is appended + an audit record
   (`model_added`, with who and which file). No code changes â€” still the PS's
   "addable later without redesign", now with a governance gate.
4. Disabling a model (`enabled: false`) is the failure drill: the router reroutes and the
   downgrade is visible (USER_GUIDE §11).

*Planned endpoints:* `GET /api/models/pending` · `POST /api/models/request` ·
`POST /api/models/approve` · `POST /api/models/disable`.

---

## 6. The agent: plan â†’ approve â†’ act (the "always helpful assistant")

The assistant is always on the way: it never touches a tool silently. One round trip, three
phases:

1. **PLAN.** On receiving a task (chat or task board), the assistant returns a **plan** â€”
   not prose: steps, the tools it will use, the model chosen (from the router), the KB
   sources it will consult, and the artifact it expects to produce. Emitted as a `plan`
   event; rendered as a **Plan card** in the feed with `[Approve] [Edit steps] [Deny]`.
2. **APPROVE (human gate).** Approve â†’ the run proceeds; Edit â†’ the user changes steps and
   approves the edited plan (the edit is audited); Deny â†’ the run stops, reason logged, task
   goes back to `queued` with the note. While waiting, the task sits in `waiting_on_you`
   and the loop is parked â€” resumable, not lost.
3. **ACT (code gate).** After approval the loop executes exactly as today â€” and every tool
   call still passes the deterministic **guard-before-tool gate** (Phase 1.5.2). Two
   independent layers, deliberately: **the human approves the plan; the code enforces the
   permissions.** A prompt-injected instruction cannot talk its way past the gate.

**Autonomy decides how often the human gate appears** (this is the L1â†’L2â†’L3 ladder made
concrete):

| Level | Plan gate behaviour |
|---|---|
| **L1** (all seed roles) | every plan is approved by a human |
| **L2** | reads run immediately; plans that write, execute code, or send anything still ask |
| **L3** | scheduled jobs run unattended; every action still gate-checked and audited; demotion is one click |

*Events (all audited):* `plan_proposed`, `plan_approved`, `plan_edited`, `plan_denied`,
plus the existing `tool_gate` / `signoff_required`. *UI:* Plan card in the work feed; the
sample trace already demonstrates the blocked-after-approval path.

---

## 7. Sandbox: keep it â€” "a virtual terminal" is not an option

The question was asked directly, so here is the direct answer. **Keep the sandbox.** Three
reasons, in order of weight:

1. **The PS says it verbatim:** *"code execution in a sandbox"*. A virtual terminal is not
   a sandbox, and a judge reading the criterion against a terminal demo is a lost criterion.
2. **A terminal runs with the app's own user and network.** One generated `pip install`,
   one `curl`, one `requests.get()` â€” and the zero-egress claim dies on stage *and* in the
   audit log. The sandbox is the only thing that makes "generated code cannot phone home"
   a fact instead of a hope.
3. **Generated code is untrusted by definition.** The model wrote it; it gets no ambient
   privileges. Fresh container per execution call: `--network none`, memory/CPU/PID caps,
   only `workspace/` mounted, disposed after the run (`exec_sandbox` already does exactly
   this). Warm start ~1â€“2 s â€” acceptable; if it ever hurts, a warm pool is a later
   optimisation, not a redesign.

**Honesty fallback stays:** if Docker is absent (dev box, or venue emergencies), the loop
falls back to `SANDBOX_MODE=local` **with the loud banner, an audit record saying isolation
was off, and the "SANDBOX DISABLED â€” dev mode" label** â€” never silently. The production
tier (microVM + egress gateway) is roadmap; SIH does not need it.

---

## 8. Knowledge-base grounding â€” onboarding *wires* it, the loop *enforces* it

The question "onboarding will handle this right?" has a careful answer: **onboarding
configures the connector; grounding happens at runtime.** Two halves:

| Half | Where | What |
|---|---|---|
| **Wire it (onboarding)** | wizard step 4 | sources (paths), mode per source (**sync / once / watch**), exclusions, initial index run — like USER_GUIDE §3 step 4. Nothing leaves the box; the index is local. |
| **Enforce it (runtime)** | every run | `kb_search` returns excerpts with `[source, page]`; the role's `refusal_policy: strict` means **SOP silent â†’ the answer says so** instead of inventing; the verifier checks citation coverage; the grounding-warning banner (Phase 2.2) fires when an answer isn't grounded. |

**Per-role corpus scoping** comes free from the role bundle: the Drafter reads
`SOP/MECH/**` + past notes; the Reviewer reads `SOP/SAFE/**` + drawings + the inspection
archive; the Engineer reads standards + internal tool docs. Denied paths are enforced, so
"grounded in **our** documents" is also "confined to the documents this role may see".

Embeddings run locally on CPU (Phase 3.2) so the embedder never fights the chat model for
VRAM on a 6 GB card.

---

## 9. Build order (what lands when) â€” and the PS mapping

| # | Piece | Where it lands | Status |
|---|---|---|---|
| 1 | Role bundles (3 majors + contract + README) | `sovereign-workbench/roles/` | **done** (2026-09-20) |
| 2 | This spec | repo root | **done** |
| 3 | Workstation UI: role switcher, role-driven quick tasks, upload hints, ROLES cards, TASKS tab (layout + preview data) | `ui/index.html` | this pass |
| 4 | Guard-before-tool gate + role param (plan/step-editing rides on it) | Phase 1.5.2 | next sprint |
| 5 | Plan card in feed (`plan` event, approve/edit/deny) | Phase 1.5.2 add-on | next sprint |
| 6 | Detection endpoint (`GET /api/system`) + first-run wizard screens + loading sequence | new: wizard overlay + `api_system()` | after 1.5.2 |
| 7 | Task board endpoints + My-tasks card | §4 endpoints | after wizard |
| 8 | Model approval flow (pending/approve/disable) | §5 endpoints | with MODELS wiring |
| 9 | KB ingestion + refusal banner | Phases 2.2 / 3.x | already planned |

**PS "Expected Solution" coverage** â€” where each requirement is demonstrated with this
flow in place: model auto-selection across â‰¥2 task types (role switcher + router card:
R1â†’vision, R3â†’code); agentic end-to-end scan â†’ findings â†’ Word note (R1, task board â†’ work
area); coding verified in a sandbox (R3, `exec_sandbox` + `run_tests`); multimodal
understanding (R2, `ocr_vision`, `ILLEGIBLE`); **no external calls at any point** (witness
pane + audit log + deliberate-failure button, live from t=0); real deliverables not chat
(docx/xlsx/py artifacts attached to tasks); grounded in own manuals (role-scoped KB with
citations and strict refusal).

**Explicit non-goals for this spec:** no cloud anything, no new runtime for detection
(no shipped third-party detector), no UI-driven permission widening, no fake green ticks
anywhere in the onboarding or loading sequence.
