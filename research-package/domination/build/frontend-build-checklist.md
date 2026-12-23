# Frontend Build Checklist — KARKHANA (PS 26117)

**Purpose:** the concrete front-end build list, mapped to `REQUIREMENTS.md` (FR-UI/FR-WS/FR-TASK/FR-LAND), `USER_GUIDE.md §4` (the screen spec) and `ONBOARDING_AND_WORKSTATIONS.md` (workstations + task board). The front end is the **spec** for the backend: panels whose endpoints do not exist yet must show a dashed `preview` chip naming the planned API, and buttons answer *"not built yet — planned: `<endpoint>`"*. **No fake green ticks anywhere.**

> Design language applied to this package: **Fathom Information Design** — scientific-journal rigour, neutral greys + navy with one highlight colour, citation/footnote design integrated into layout, information density without clutter. Maps well onto a UI whose whole job is to show *evidence and decisions*, not decoration.

---

## A. Shell, layout & navigation

| # | Build item | Done when | FR | Status |
|---|---|---|---|---|
| F-UI-1 | Single-file app served at `/` (no build step, no bundler) | `/` returns 200; tabs + witness pane render | FR-UI-1 | PARTIAL |
| F-UI-2 | Three-zone layout: WORK area (left) · aside panels (right) · bottom tab strip | layout matches `USER_GUIDE §4` | FR-UI-2 | PARTIAL |
| F-UI-3 | Header status chips: api / engine / tier / sandbox health | chips reflect real `/api/health` | FR-UI-3 | PARTIAL |
| F-UI-4 | Role switcher in header (only entitled roles; Solo sees all) | switching applies workstation **and** governance | FR-WS-3 | PLANNED |
| F-UI-5 | Bottom tabs: FILES · ROLES ★ · MODELS · ONBOARD · JOBS · GOVERN · AUDIT | each tab routes; preview chips where endpoint missing | FR-UI-4 | PARTIAL |

## B. Work area & the plan→approve→act loop

| # | Build item | Done when | FR | Status |
|---|---|---|---|---|
| F-WORK-1 | Drop zone + composer (text + file attach) | upload triggers router + run | FR-UI-5 | PARTIAL |
| F-WORK-2 | Step-trace feed: routing line, tool calls, timings, artifact cards | order + times visible; blocked steps render as red cards | FR-UI-6 | PARTIAL |
| F-WORK-3 | **Plan card** with `[Approve] [Edit steps] [Deny]` | edit is audited; deny returns to queue | FR-AGENT-5 | PLANNED |
| F-WORK-4 | Artifact cards with `[Open] [Download]` + KPI metric tiles above findings | download opens a real file | FR-DOC-6 | PARTIAL |
| F-WORK-5 | Honesty surfaces: `ILLEGIBLE` markers, `NOT GROUNDED IN YOUR DOCUMENTS` amber banner, `CalibratedRefusal` badge | low-confidence/refusal states are visually first-class | FR-KB-5 / FR-UI-7 | PLANNED |

## C. Aside panels (the three a sceptic needs)

| # | Build item | Done when | FR | Status |
|---|---|---|---|---|
| F-ASIDE-1 | **ROUTER DECISION** panel: task class · model · reason · lane · calibrated confidence (words first, numbers second) | every run shows why this model | FR-MODEL-7 | PARTIAL |
| F-ASIDE-2 | **SOVEREIGNTY WITNESS** panel: external flows = 0, audit-chain record count + verified status, `[Attempt external call]`, `[Verify audit chain]` | green from t=0; red on egress/tamper | FR-SOV-5/7 | PARTIAL |
| F-ASIDE-3 | Recent-events list (audit tail) | live-updating, filterable | FR-AUD-5 | PARTIAL |
| F-ASIDE-4 | "My tasks" collapsible card (state remembered per user) | default view from `workstation.yaml → todo.default_view` | FR-TASK-1 | PLANNED |

## D. Workstations & roles

| # | Build item | Done when | FR | Status |
|---|---|---|---|---|
| F-WS-1 | Workstation = data (`workstation.yaml` layout + `role.yaml` governance) | same two files for user-built roles | FR-WS-1/2 | PARTIAL |
| F-WS-2 | Role-driven quick tasks, upload hints, aside panels, artifact types | switching role changes the home screen | FR-WS-4/5 | PARTIAL |
| F-WS-3 | ROLES tab: cards with version, owner, allowed tools, citations policy, eval score | org-created roles visible with eval evidence | FR-ROLE-4/8 | PLANNED |
| F-WS-4 | ONBOARD tab = Role Foundry walkthrough (start → who → read-scope → interview → compiled bundle → eval → approve → use → earn autonomy) | a user compiles a working role without code | FR-ROLE-3..6 | PARTIAL (layout) |

## E. Task board

| # | Build item | Done when | FR | Status |
|---|---|---|---|---|
| F-TASK-1 | Two views: **My tasks** / **Team board**; toggle in TASKS tab + aside card | employees see own; admins see board | FR-TASK-2/3 | PARTIAL |
| F-TASK-2 | Create/assign/reassign/reopen task; "Run now" starts a run with active role | `task_created` audited | FR-TASK-4/5 | PLANNED |
| F-TASK-3 | `waiting_on_you` state surfaces plan-approval / sign-off / ILLEGIBLE adjudication | task parks, does not block the workstation | FR-TASK-6 | PLANNED |
| F-TASK-4 | Completion attaches artifact + sha256 + audit reference | completing a task shows the artifact + its audit ref | FR-TASK-7 | PLANNED |

## F. Governance & admin surfaces

| # | Build item | Done when | FR | Status |
|---|---|---|---|---|
| F-GOV-1 | MODELS tab: registry table (size/quant/capability/licence/pulled status) + pending approval queue | member can request; admin can approve/disable | FR-MODEL-9 / FR-ADM-2 | PARTIAL |
| F-GOV-2 | GOVERN tab: policy snapshot/history; guardrails locked where they cannot be changed | locked fields visibly locked with reason | FR-ADM-1/3 | PLANNED |
| F-GOV-3 | AUDIT tab: filters + `Verify chain` + `Simulate tamper event` + `Export certificate` | drills reproducible on stage | FR-AUD-3/4 | PLANNED |
| F-GOV-4 | Admin panel: activate/deactivate users, inspect audit rows (model, elapsed, source doc, payload) | matches Tech Byte's admin-detail pattern (steal) | FR-ADM-4 | PLANNED |

## G. First-run wizard & loading

| # | Build item | Done when | FR | Status |
|---|---|---|---|---|
| F-ONB-1 | 7-step first-run wizard (admin → hardware profile → usage mode → knowledge sources → models → guardrails → seal) | resumable; skippable only where safe | FR-ONB-1..7 | PLANNED |
| F-ONB-2 | Hardware detection panel (CPU/RAM/disk/GPU+VRAM; report unusable dGPU honestly) | shows the real machine, overridable with re-check | FR-ONB-2 | PLANNED |
| F-ONB-3 | Model recommendation list (`recommended / fits with swapping / won't fit`) + **Automatic** | derived from registry tiers | FR-ONB-5 | PLANNED |
| F-ONB-4 | Loading screen: each animated line resolves to a **real** result; failures amber/red naming the fix | no fake ticks, no infinite spinner | FR-ONB-8 / NFR-USE-4 | PLANNED |
| F-ONB-5 | Provisioning probe order (staged → SSD bundle → allowed internet → clear error) | never hangs; missing models named exactly | FR-ONB-9 | PLANNED |

## H. Quality: responsive, states, accessibility, honesty

| # | Build item | Done when | FR | Status |
|---|---|---|---|---|
| F-Q-1 | Desktop **and** mobile widths: responsive grid, wrapping text, no overlap under fixed bars | first screen never blank; no element occludes another at 360 px and 1440 px | NFR-USE-1 | PARTIAL |
| F-Q-2 | Natural + boundary states for every control (hover/active/disabled/focus; empty/loading/error) | every button has a real effect or a preview chip | NFR-USE-2 | PARTIAL |
| F-Q-3 | Keyboard reachability + visible focus; skip-links | tab order reaches every action; focus visible | NFR-USE-3 | PLANNED |
| F-Q-4 | Honesty UX: dashed `preview` chips for unbuilt endpoints; dev-mode banner when enforcement off | no fake green ticks; enforcement state always truthful | NFR-USE-4 | PARTIAL |
| F-Q-5 | Landing/presentation page (`frontend/`) must not load CDN assets (GSAP) if ever served from the sovereign box | zero external requests from the landing page | FR-LAND-1 / R6 | **BUILT-WITH-DEFECT** (flagged in REQUIREMENTS) |
| F-Q-6 | Accessibility of colour semantics (not colour-only): icons/text alongside green/amber/red | colour-blind safe | NFR-USE-5 | PLANNED |

## I. Things deliberately absent (anti-patterns, from USER_GUIDE §4.3)

No chat-only UI; no cloud login; no "AI magic" spinner without a real result; no model picker that bypasses the router; no permission widening from the UI; no fake dashboards; no decorative buttons without effect.

---

## J. Verification steps for the front end

1. `curl /api/health` and confirm header chips match; `curl /` returns 200.
2. Switch roles; confirm quick tasks + denied-tool block differ, and a blocked tool renders a red feed card.
3. Run the sample P-101 trace **off-stage**; confirm every card is marked SAMPLE.
4. Trigger `POST /api/demo/egress-attempt`; confirm red witness event.
5. Edit one audit line; press Verify chain; confirm red; restore; confirm green.
6. Resize to 360 px and 1440 px; confirm first screen non-blank, no overlap.
7. Keyboard-only pass through the composer, plan card, tabs, and witness buttons.
