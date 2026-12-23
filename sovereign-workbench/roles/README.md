# roles/ — role bundles (data, not code)

A **role** is a folder. Adding a role = dropping a folder here; editing a role = editing
files here and bumping the version. No code changes, ever — the same trick that satisfies
the PS's *"new open weight models should be addable later without redesigning the system"*,
applied to the organisation's workforce. (ARCHITECTURE.md §5, PRODUCT.md §2 layer 3.)

## Every bundle has two kinds of file

| File | Answers | Consumed by |
|---|---|---|
| `role.yaml` | **governance** — what it may read, which tools it may call, what it must cite, when it refuses, loop budgets, autonomy level, eval file | the guard-before-tool gate (Phase 1.5.2), the router (model preference), the verifier |
| `workstation.yaml` | **layout** — the home screen this role gets: title, quick actions, upload kinds, panels, artifact types, task-board defaults | the UI (workstation view + role switcher) |

## Two ways to create one

1. **The Role Foundry (browser, admin only).** The Roles tab opens a four-step
   compiler: mission -> grants -> review -> install. The server writes both YAML
   files, and clamps the result: grants come from a catalogue built from
   `orchestrator.tools`, may not exceed the tools any installed bundle already
   holds, may not read a subtree another bundle denies, and are always written as
   `status: draft` / `autonomy: L1`. Installing and approving are separate audited
   steps, so the trail can answer *who approved this role to read the safety SOPs*
   rather than only *who typed it*. Endpoints: `GET /api/roles/catalogue`,
   `POST /api/roles/draft`, `POST /api/roles/install`, `POST /api/roles/approve`.
   Implementation and the reasoning behind each clamp: `orchestrator/foundry.py`.
2. **By hand (this folder).** Still supported, still the way to get a
   first-class `seed` role, and the only way to promote a role to a higher
   autonomy level.

Both produce the same two files, and both are subject to the same gate.

Both are read as plain YAML. A PSU reviewer can read them; `git diff` works on them; the
audit log records **role id + role version** on every run, so any artifact is traceable to
the exact definition that produced it (USER_GUIDE §8.B.8).

## Bundle contract (validated by the roles API when it lands)

```yaml
role: <id>                 # must equal the folder name
version: <semver>          # any edit bumps this
status: seed|draft|approved|retired
owner: <human, accountable>
description: <one paragraph; when to use / when not to>
reads: [...]               # glob paths, allowed
denied: [...]              # glob paths, enforced (not advisory)
tools_allowed: [...]       # exact tool names from orchestrator/tools/
tools_denied: [...]        # wins over allowed
models: {prefer: [...], fallback: [...], forbid: [...]}   # capability tags, not model ids
citations: required|optional
refusal_policy: strict|advisory
honesty: mark_illegible|...
output_template: templates/<file>
escalation: human_sign_required_before_send|none
autonomy: L1|L2|L3
loop_budget: {steps: n, tool_calls: n, wall_clock_s: n}
verifier: [checks...]
evals: evals/<id>.jsonl
```

`workstation.yaml` is deliberately *presentation-only*: it can never widen permissions.
If a workstation file asked for a tool the `role.yaml` denies, the gate still blocks it —
layout must never be able to escalate privilege.

## The three seed roles (major)

| Folder | Persona | Proves (PS Expected Solution) |
|---|---|---|
| `maintenance-approval-drafter/` | Technical Executive / Section Officer, Mechanical Maint. | scanned report →→ findings  **Word approval note**, grounded in SOP with citations |
| `inspection-drawing-reviewer/` | Inspector / Section Officer, Inspection | **multimodal**: P&ID, handwriting, photos; `ILLEGIBLE` honesty; disagreement flags |
| `internal-tools-engineer/` | Engineer, IT/Automation | **coding task run and verified in a sandbox**; calculations with steps; data analysis |

Plus one seeded non-major example kept for the onboarding story: vendor correspondence
summarising (clone-and-edit demo, USER_GUIDE §8.B.1).

## Adding / changing a role

1. Copy a folder (clone is the recommended path — `Clone a reference role`, USER_GUIDE §8.B.1).
2. Answer the interview questions (they become `reads`, `denied`, `citations`, `refusal_policy`, `escalation`).
3. Edit the compiled draft yourself — the human corrects the machine, never the reverse.
4. Run the evals in the bundle; fix what fails; **approve** (admin) → status `approved`, version signed.
5. Autonomy starts at **L1** for every new role; L2 is earned (evals â‰¥ 90% + verifier track record), L3 after L2 is clean with a named owner.

## Non-goals

- No role logic in Python. If behaviour needs code, it belongs in a **tool** or in the
  **gate/policy layer** — not in a role file.
- No role may set `autonomy: L3` by itself — promotion is a governance act, logged.
