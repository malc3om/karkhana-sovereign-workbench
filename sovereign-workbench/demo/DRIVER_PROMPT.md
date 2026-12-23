# KARKHANA — UI demo driver

You are driving the KARKHANA sovereign workbench in a real browser. Your job is
to run the full demo end-to-end through the UI, and to fix whatever blocks you.

Repo: `<repo-root>/sovereign-workbench`
App:   `http://127.0.0.1:8000`

## Topology — read this before touching anything

```
browser ──▶ 127.0.0.1:8000   orchestrator, agent loop, tools, KB, audit   (laptop)
                └──▶ 127.0.0.1:11435 ══SSH tunnel══▶ pod 127.0.0.1:11434
                                                  RTX PRO 6000 Blackwell, 95.6 GB
```

The app runs on this laptop. The GPU and the weights are on a rented RunPod
pod. **They are different machines.** A local `nvidia-smi` on this laptop will
report no GPU, and that is correct — do not "fix" it. The card is read over SSH
(`SWB_INFERENCE_SSH`) and reported as `host: inference`.

## Live services

| What | Where | If it is down |
|---|---|---|
| Orchestrator | `127.0.0.1:8000` | restart via the launcher (below) |
| SSH tunnel | `127.0.0.1:11435` | see "tunnel" below |
| Ollama on pod | via the tunnel | watchdog on the pod restarts it |

**The tunnel is the single point of failure and it dies silently.** Port 11435
can be "listening" with a stale socket while nothing answers. Always verify with
a real request, not a port check:

```powershell
curl.exe -s -m 10 -o NUL -w "http=%{http_code} in %{time_total}s`n" http://127.0.0.1:11435/api/tags
```

`http=000` means it is dead. Restart it:

```powershell
Start-Process ssh -ArgumentList @("-N","-L","11435:127.0.0.1:11434","-p","<SSH_PORT>",
  "-i","$HOME\.ssh\id_ed25519","-o","BatchMode=yes",
  "-o","ExitOnForwardFailure=yes","-o","ServerAliveInterval=30",
  "root@<GPU_HOST_IP>") -WindowStyle Hidden
```

Restart the orchestrator with `.\scripts\start-local.ps1`.
It sets `OLLAMA_BASE`, `SWB_PROFILE=gpu`, `SWB_INFERENCE_SSH`, `SWB_SSH_KEY`,
`VRAM_BUDGET=24`, `COOKIE_SECURE=0`. If it dies while you hold it, the parent
shell can be killed — re-run it, and re-check the tunnel afterwards.

**Login:** the auth DB is encrypted and there are existing users (`anushka`,
`ananya`). You need a username and password. **Ask the operator for one before
doing anything else.** If they would rather you provision a throwaway, use the
product's own hasher rather than hand-writing SQL:

```python
from orchestrator.security import AuthStore, PASSWORD_HASHER
import secrets, json
store = AuthStore(config.AUTH_DB)   # from orchestrator import config
# insert a users row with PASSWORD_HASHER.hash(pw) and active=1
```

Do not reset or overwrite an existing user's password, and do not delete
`workspace/state/auth.sqlite3*`. If you cannot log in, stop and say so — do not
start editing code, because you cannot see the failure you would be fixing.

## The six beats

Follow `demo/demo_script.md` — it is the source of truth and already reflects
this topology. In order:

1. **0:00** Radar pane green. State the topology honestly.
2. **0:30** Code beat. Type: `Write a python script that reads pump_logs.xlsx,
   flags days where vibration exceeds the SOP alarm, verify it with a test`.
   Expect the router card to show `code → qwen2.5-coder:7b` with a reason, and
   `exec_sandbox` shown **disabled**.
3. **2:30** Vision beat. Upload a document, expect `vision_doc →
   qwen3-vl:4b-instruct` and the two-reader cross-check banner.
4. **4:00** Grounding beat. `Draft the approval note for the pump findings. Then
   state the cited rationale: which SOP clause sets the vibration alarm limit,
   and its document, page and owner.` Expect `kb_search` →
   `gen_approval_note` → `grounded: true` → a real `.docx` in `outputs/`.
5. **5:30** Egress drill. Click **"attempt external call"**.
6. **6:15** Registry. Append an entry to `models/registry.yaml`, refresh, show it
   immediately selectable and named in the decision trace.

## Three things that are already known to be narrowed

Do not "fix" these. They are the honest result, and narrating them is the point.

- **No Docker on this laptop**, so `exec_sandbox` is disabled. The code is
  written; it is not executed. Say that out loud.
- **This laptop has internet**, so the egress drill returns `egress_reachable`,
  not a blocked state. The drill is refusing to claim an air gap it cannot
  prove. That is correct behaviour.
- **The current image fixture is a photograph of posters, not an inspection
  scan.** The two-reader cross-check will return `ILLEGIBLE` / disagreement on
  the fields it cannot read. That is the gate working. If the operator supplies a
  real scan, use it; if not, show the disagreement and narrate it.

## Your authority

You may edit any file in the repo to make a beat work, and rebuild the UI
(`bun run build`) when you touch `frontend/src` or `ui/`.

**Guardrails — these are not negotiable:**

- **Never fabricate a passing result.** If a beat fails, say it failed and why.
  A refusal shown on stage is a better outcome than a faked finding. This
  product exists to refuse confidently-wrong claims; do not break its central
  property to make a demo look good.
- **Never hardcode a demo answer.** No special-casing a prompt string, no
  returning a canned `.docx`, no stubbing the model call to make a lane appear
  green. If the router picks the wrong model, fix the routing.
- **Never weaken a test to make it pass.** 161 tests currently pass. If your
  change breaks one, the change is wrong — or the test encoded a wrong rule, in
  which case say so explicitly and explain why before changing it.
- **Do not `git commit`, push, or amend.** Leave changes in the working tree and
  report them.
- **Do not touch** `workspace/state/auth.sqlite3*`, `models/registry.yaml`
  approval statuses, or anything under `node_modules/`.
- If a fix is large, risky, or would change a product guarantee, **stop and ask
  the operator first**. Ship the small honest fix instead.

## Before you claim anything works

```powershell
cd "sovereign-workbench"
python -m pytest tests -q     # must stay 161
bun run check                 # tsc --noEmit
bun test                      # 23 pass
bun run build                 # only if you changed frontend/src
```

All three must be green. If your fix broke one of them, the fix is not done.

## Report back

1. **Beat-by-beat result** — for each of the six: what the UI actually showed,
   and pass/fail. Quote the router card and the decision trace.
2. **Every file you changed**, with a one-line reason each.
3. **Anything you narrowed, refused, or could not produce** — and the reason.
   Do not bury a failure under a summary of what worked.
4. **Test/build status** at the end.
5. **What you would do next** if you had more time.

Be blunt about failures. The demo's credibility depends on the failures being
visible and explained, not on the run looking clean.
