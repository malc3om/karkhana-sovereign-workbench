# Plan B — workbench on a GPU pod, laptop as browser

The demo host is a rented GPU pod. The orchestrator, the agent loop, the tools
and Ollama **all run on that one host**. Your laptop only opens a tunnel and
displays a browser.

```
your browser  ──SSH tunnel──▶  pod: orchestrator :8000  ──loopback──▶  pod: Ollama :11434
                              (127.0.0.1 only)                            (127.0.0.1 only)
```

That shape is the point. Because nothing on the pod calls a third party, you
can **block egress and the workbench still works** — which turns "no cloud
fallback" from a claim into something you demonstrate in front of people.
`bash gpu-host/start-pod.sh` prints the exact iptables line.

## Run it

On the pod, in order:

```bash
bash gpu-host/scan-pod.sh             # read-only preflight. Starts nothing.
bash gpu-host/stage-models.sh t2      # ~20 GB, the documented 16 GB profile
bash gpu-host/start-pod.sh            # orchestrator on 127.0.0.1:8000
```

`scan-pod.sh` is step 0 and is deliberately read-only: no starts, no pulls, no
writes. It reports GPU/VRAM, disk on both the repo and `$HOME`, RAM, which of
the seven approved models are actually staged, whether egress works, whether the
project venv is real, and whether `ui/` is newer than `frontend/src`. It exits
`0` ready, `1` blocked.

It exists because every other script here *assumes* those facts. Staging before
scanning half-populates Ollama, and the router then fails at request time on
whichever checkpoint is missing — which presents as a routing bug, not a
capacity one. The scan also tells you which tier this box can honestly claim:
6 GB → `t1` only, 24 GB → 16 GB-profile claims become testable, 48 GB → `t3`.

On your Windows machine:

```powershell
powershell -ExecutionPolicy Bypass -File .\gpu-host\tunnel.ps1 -Host <pod-host> -Port <ssh-port>
```

It forwards `127.0.0.1:8000`, waits for `/api/health` to answer, and opens the
browser. Keep the window open — closing it drops the demo.

## Pod spec

| Field | Value | Why |
|---|---|---|
| Image | Ubuntu 22.04 + NVIDIA driver (any CUDA 12.x) | Ollama ships its own CUDA runtime; a PyTorch base adds ~8 GB for nothing |
| GPU | **A6000 48 GB** or **A100 40 GB** | Holds the full approved set so the 16 GB and 24 GB profiles are testable |
| GPU (cheaper) | L4 24 GB | 8 GB and 16 GB profiles only |
| Disk | **≥ 100 GB** | ~20 GB for t2, ~37 GB for t3, plus images and headroom |
| RAM | ≥ 32 GB | 14b + embedder + orchestrator in one box |
| Ports | 22 (SSH) only | Nothing else needs publishing. See "No RDP needed" |

## Model tiers

`stage-models.sh` refuses to start a pull it cannot finish, because a partial
pull leaves Ollama holding some checkpoints and not others — and the router
selects per task class, so it fails at request time on whichever is missing.

| Tier | ~Size | Contents |
|---|---|---|
| `t1` | 8 GB | 4b-instruct + VL-4B + embedder — fast lane, L2 judge, vision, KB. The minimum that demos |
| `t2` | 20 GB | + 8b + coder-7b — the documented 16 GB profile, and the default |
| `t3` | 37 GB | + 14b + VL-8B — only if you also raise `VRAM_BUDGET` to match |
| `all` | ~40 GB | + phi4-mini (the `pending` CPU entry) |

**PaddleOCR-VL is not in any tier.** It has no official Ollama tag, so
`ollama pull` cannot fetch it; it needs a GGUF plus a Modelfile, and the
registry still marks it `status: pending` for exactly that reason. If it is
absent the router degrades `ocr_transcribe` to the vision lane and *names the
degradation in its reason* — which is correct behaviour, not a failure to hide.

### VRAM_BUDGET

`VRAM_BUDGET` is a **selection filter, not a reservation** (`registry.py:155`,
`router.py:150`): a checkpoint whose `vram_gb` exceeds it is refused outright.
`start-pod.sh` defaults it to **16** so the model chosen on screen is the one
the docs describe. Raise it only if you staged `t3` *and* the pod has the VRAM
to back it — otherwise the router picks a model the card cannot hold.

## Two settings that will bite you

**`COOKIE_SECURE=0` is mandatory here, and it looks like a downgrade.**
`docker-compose.yml` sets it to `1`, which is right for a TLS-terminated deploy.
But Plan B reaches the app over a plain HTTP loopback tunnel, and browsers
refuse to send a `Secure` cookie over `http://` — so the login POST succeeds and
every later request arrives unauthenticated. The symptom is "the app is broken";
the cause is a hardening flag. Over loopback there is no wire to sniff, so `0` is
correct for this topology. `start-pod.sh` sets it and explains it inline.

**Pull `logs/audit.jsonl` off the pod if the disk is ephemeral.** The hash-chained
audit trail is demo evidence, and it does not survive a terminated instance.

## No RDP needed

An earlier version of this directory installed a full XFCE desktop over RDP. It
is still here (`bootstrap-desktop.sh`) and still useful for staging models and
poking around a box you do not know yet. It is **not on the demo path**.

Driving Chrome *inside* an RDP session to test a browser app means fighting a
double hop and tells you nothing about how the UI feels. The tunnel keeps the
browser local, which is why the demo does not need it.

If you do use the desktop: it is an unprivileged user (never root), and RDP
should sit behind RunPod's TCP proxy or a second SSH tunnel — never a raw public
3389 with only a password on it.

## What Plan B can and cannot prove

**Can:**
- Real inference with real weights — the first time this repo has ever done that
- Real tok/s, real VRAM behaviour, real cold-swap latency
- "Zero third-party calls": block egress on the pod, keep working
- The 8 / 16 / 24 GB profiles

**Cannot:**
- **The 6 GB profile.** That is the laptop's job and no rented card validates it.
  Per `../../PS26117_AUDIT_REPORT.md` §5.2, 6 GB is the profile you actually own and
  should gate on. A green run here is not evidence about the venue machine.
- **Hardware sovereignty.** Rented hardware in someone else's datacenter is not
  sovereignty. MRPL owning the box is the whole PSU point, and no cloud GPU can
  demonstrate it. Say the achievable version out loud before a judge says the
  unachievable one for you.

## Before you present

```bash
# on the pod
nvidia-smi && ollama list
python -m pytest tests -q                      # 77 tests, on the GPU box
cd frontend && bun install && bun run build
```

Then in the browser: create the admin, send one real chat, and **read the
decision trace** — it must name the engine that actually ran. Then pre-warm every
model you intend to use; a cold load is 30–90 s and will not fit a 7-minute slot
(audit finding §5.7). A tunnel drop mid-demo is now a single point of failure:
have a recorded fallback ready.
