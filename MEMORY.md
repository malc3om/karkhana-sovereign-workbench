# KARKHANA — working instructions

Last updated: 2026-09-28

## 1. The working folder is `sih finlas`

**All work happens here. The old folder is read-only history.**

```
C:\Users\sansk\Downloads\sihe\sih finlas\
├── sovereign-workbench\    ← the app
├── ARCHITECTURE.md, PRODUCT.md, USER_GUIDE.md, ... (11 root docs)
```

The previous `C:\Users\sansk\Downloads\sihe\sovereign-workbench\` is a frozen
snapshot. Do not edit it. Do not assume an edit landed in the old tree — the
two are independent copies and drift the moment either side is touched.

The two copies are byte-identical as of 2026-09-28, verified file-by-file with
SHA256.

### Why the root docs are siblings, not children

`README.md`, `orchestrator/main.py`, `orchestrator/foundry.py`,
`roles/README.md`, `models/registry.yaml` and `docs/01-*.md` all cite
`PRODUCT.md` / `ARCHITECTURE.md` / `ONBOARDING_AND_WORKSTATIONS.md`. Those files
live **one level above** `sovereign-workbench/`, not inside it.
`tests/test_repo_integrity.py` enforces this and will fail if they go missing.
Copying the app alone is not a complete checkout.

## 2. Deployment target is the RunPod GPU box

The demo host is a **rented GPU pod**, not this laptop. The orchestrator, agent
loop, tools and Ollama all run on that one host. The laptop is only a browser
plus an SSH tunnel. Scripts live in `sovereign-workbench/gpu-host/`:

| Script | Purpose |
|---|---|
| `scan-pod.sh` | **step 0**, read-only preflight. Starts nothing. Exits 0 ready / 1 blocked |
| `stage-models.sh t2` | ~20 GB, the documented 16 GB profile |
| `start-pod.sh` | orchestrator on `127.0.0.1:8000`; prints the egress-block iptables line |
| `bootstrap-desktop.sh` | one-time pod setup |
| `tunnel.ps1` | Windows side, opens the tunnel |

Order matters: `scan-pod.sh` → `stage-models.sh` → `start-pod.sh`. Staging
before scanning half-populates Ollama, and the router then fails at request
time on a missing checkpoint, which presents as a routing bug rather than a
capacity one.

The pod shape is the security argument, not just topology: because nothing on
the pod calls a third party, egress can be blocked and the workbench still
works. That turns "no cloud fallback" from a claim into a demonstration.

## 3. Validation gate — run before calling anything done

```bash
bun run check    # tsc --noEmit, must be clean
bun test         # 23 frontend tests
bun run build    # regenerates ui/ — ui/ is what the server serves
python -m pytest tests -q   # 144 tests
```

Baseline at the time of writing: **23/23** and **144/144**.

`ui/` is a build artefact. Editing `frontend/src` without re-running
`bun run build` means the browser serves stale code while the source looks
correct — this is the single most likely way to "fix" something that does not
appear fixed. Build output belongs to `scripts/build.ts` alone; never hand-edit
`ui/`.

## 4. Invariants that must survive a refactor

These are guarded by tests. If a change makes one of these false, the change is
wrong, not the test.

- **Old transcripts are never replayed into new model prompts.** The loop is
  stateless and auditable by design.
- **Step budgets cannot be widened by the browser.** The server enforces the
  role ceiling and audits clamps. A lower value chosen by the operator is fine;
  a higher one is not.
- **A refusal or a failure can never be toggled off.** Pre-flight, plan
  approval, grounding refusals, final results and errors stay unconditionally
  visible in the timeline. Only route / tool / step events are filterable.
- **Every UI toggle must actually filter something.** A control that renders,
  takes a click and changes nothing teaches the operator the UI is unreliable.
  A "Reasoning" chip shipped exactly that way against a dead `showThought`
  flag; `tests/frontend/domain.test.ts` now fails the build if it recurs.
- **The run snapshot is bounded and says so when truncated.** The hash-chained
  audit log, not the snapshot, is authoritative.

## 5. Known state

- Ollama is unavailable on this laptop, so a real signed-in browser end-to-end
  run/session-restoration test has not been done. The RunPod box is where that
  gets closed.
- Output-folder selection is stored in UI state but **not** threaded through
  run creation or artifact generation. Open work.
- Conversations predating the snapshot feature can reopen their transcript but
  have no stored run timeline.
