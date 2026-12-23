#!/usr/bin/env bash
# Plan B, step 2: run the orchestrator on the pod, bound to loopback.
#
#   bash gpu-host/start-pod.sh
#
# Everything the demo needs lives on this one host: the browser UI, the
# FastAPI orchestrator, the agent loop, the tools, and Ollama. Your laptop only
# opens a tunnel. That is deliberate - it is what makes "no cloud fallback"
# demonstrable instead of asserted. Block this pod's egress and the workbench
# keeps working, because there is nowhere for it to be calling.
#
# The bind address is 127.0.0.1, not 0.0.0.0. Nothing should reach this port
# from outside the pod; the tunnel terminates on the pod's own loopback. If you
# find yourself wanting 0.0.0.0, you want the SSH tunnel instead.
set -euo pipefail

LOG="[start-pod]"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV="$ROOT/.venv"
PIDFILE="/tmp/swb-uvicorn.pid"
LOGFILE="/tmp/swb-uvicorn.log"
PORT="${PORT:-8000}"

# --- env ---------------------------------------------------------------------
# COOKIE_SECURE=0 is REQUIRED under Plan B, and the reason is worth stating
# because it looks like a downgrade. docker-compose.yml sets it to 1, which is
# correct for a TLS-terminated deploy. But Plan B reaches the app over a plain
# HTTP loopback tunnel, and a browser refuses to send a `Secure` cookie over
# http:// - so with COOKIE_SECURE=1 the login POST succeeds and then every
# subsequent request arrives unauthenticated. The symptom is "the app is
# broken", and the cause is a hardening flag. Over loopback there is no wire to
# sniff, so 0 is the correct setting for this topology, not a weakening.
export COOKIE_SECURE="${COOKIE_SECURE:-0}"
# Ollama is on THIS pod. Loopback, not the laptop and not the internet.
export OLLAMA_BASE="${OLLAMA_BASE:-http://127.0.0.1:11434}"
# 16 matches the documented 16 GB profile, so the model the router picks on
# screen is the one the docs describe. Raise it only if you staged t3 and want
# the router to be allowed to choose 14b; the pod then needs the VRAM to match,
# because VRAM_BUDGET is a selection filter, not a reservation.
export VRAM_BUDGET="${VRAM_BUDGET:-16}"
# No Docker in a stock pod, so the code-execution sandbox stays off and the
# document/role paths remain fully usable. Set SANDBOX_MODE=... only once the
# sandbox image is actually built here.
export SANDBOX_MODE="${SANDBOX_MODE:-disabled}"
# auto is honest either way: with laya absent the cascade uses the keyword
# classifier and /api/registry reports "not-installed" rather than claiming a
# lane that never ran.
export LAYA_ENABLED="${LAYA_ENABLED:-auto}"
export PYTHONUNBUFFERED=1

# --- preflight ---------------------------------------------------------------
if [[ ! -f "$ROOT/orchestrator/main.py" ]]; then
  echo "$LOG run this from inside the repo (orchestrator/main.py not found at $ROOT)"; exit 1
fi
if ! curl -fsS -m 3 "$OLLAMA_BASE/api/tags" >/dev/null 2>&1; then
  echo "$LOG ollama is not answering at $OLLAMA_BASE"
  echo "$LOG run: bash gpu-host/stage-models.sh t2"; exit 1
fi
N_MODELS=$(ollama list 2>/dev/null | tail -n +2 | wc -l | tr -d ' ')
if [[ "${N_MODELS:-0}" -eq 0 ]]; then
  echo "$LOG WARNING: ollama has zero models. The UI will load and every"
  echo "$LOG          request will fail. Stage weights first: bash gpu-host/stage-models.sh t2"
fi

# A real project venv. Without this the suite happily runs under whatever
# Python happens to be first on PATH - which on the dev laptop is an unrelated
# agent venv, so a green test run there was never evidence about these pins.
if [[ ! -d "$VENV" ]]; then
  echo "$LOG creating $VENV"
  python3 -m venv "$VENV"
  "$VENV/bin/pip" install -q --upgrade pip
  "$VENV/bin/pip" install -q -r "$ROOT/orchestrator/requirements.txt"
fi

# --- run ---------------------------------------------------------------------
if [[ -f "$PIDFILE" ]] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "$LOG already running (pid $(cat "$PIDFILE")) on 127.0.0.1:$PORT"
else
  echo "$LOG starting uvicorn on 127.0.0.1:$PORT  (log: $LOGFILE)"
  cd "$ROOT"
  nohup "$VENV/bin/python" -m uvicorn orchestrator.main:app \
    --host 127.0.0.1 --port "$PORT" >"$LOGFILE" 2>&1 &
  echo $! > "$PIDFILE"
fi

for i in $(seq 1 40); do
  if curl -fsS -m 2 "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then
    break
  fi
  [[ $i -eq 40 ]] && { echo "$LOG did not come up; last log lines:"; tail -20 "$LOGFILE"; exit 1; }
  sleep 0.5
done

AUTH=$(curl -fsS "http://127.0.0.1:$PORT/api/auth/status" 2>/dev/null || echo '{}')
cat <<EOF

$LOG up.
  health     : ok
  auth       : $AUTH
  bound to   : 127.0.0.1:$PORT  (loopback only, as intended)
  OLLAMA_BASE: $OLLAMA_BASE
  VRAM_BUDGET: ${VRAM_BUDGET} GB
  COOKIE_SECURE: $COOKIE_SECURE
  logs       : $LOGFILE

On your Windows machine, in a second terminal:

  powershell -ExecutionPolicy Bypass -File .\\gpu-host\\tunnel.ps1 -Host <pod-host> -Port <ssh-port>

then open http://127.0.0.1:$PORT

If auth shows setup_required, create the administrator through the UI once and
the session cookie carries the rest of the demo.

To prove the sovereignty claim on this pod, block egress and confirm the
workbench still answers:

  sudo iptables -A OUTPUT -p tcp --dport 443 -j DROP
  # then re-run a chat from the browser. It should still work, because there is
  # no third-party endpoint it was ever calling.

Stop with:  kill \$(cat $PIDFILE)
EOF
