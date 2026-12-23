#!/usr/bin/env bash
# Plan B, step 0: scan the box BEFORE touching anything.
#
#   bash gpu-host/scan-pod.sh [path-to-repo]
#
# Read-only. Starts nothing, pulls nothing, writes nothing. The point is to find
# out what is actually on this machine before a plan is built on assumptions
# about it - a scan that reports honestly is worth more than a fast launch that
# dies halfway.
#
# Every probe degrades to "unknown" rather than aborting. A scan that crashes
# because one tool is missing has told you nothing, which is the one thing a
# scan must not do.
#
# Exit codes:  0 = ready   1 = blocked (hard requirement missing)   2 = degraded
set -uo pipefail   # deliberately no -e: a missing probe is data, not a failure

REPO="${1:-$(pwd)}"
W=78
say()  { printf '%s\n' "$*"; }
hdr()  { printf '\n== %s %s\n' "$1" "$(printf '=%.0s' $(seq 1 $((W - ${#1} - 4))))"; }
kv()   { printf '  %-26s %s\n' "$1" "${2:-unknown}"; }
WARN=(); BLOCK=()

say "SCAN  $(date -u '+%Y-%m-%dT%H:%M:%SZ')  host=$(hostname 2>/dev/null || echo '?')"
say "repo  $REPO"

# --- 1. does the repo even exist -------------------------------------------
hdr "REPOSITORY"
if [[ ! -d "$REPO" ]]; then
  say "  MISSING: $REPO does not exist on this host."
  BLOCK+=("repo path not found"); REPO="$(pwd)"
fi
cd "$REPO" 2>/dev/null || cd "$HOME"
if [[ -f orchestrator/main.py ]]; then
  kv "orchestrator/main.py " present
  kv "git HEAD" "$(git rev-parse --short HEAD 2>/dev/null || echo 'not a git repo')"
  kv "git state" "$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ') changed file(s)"
  kv "uncommitted" "$(git status --porcelain 2>/dev/null | grep -q . && echo 'yes - snapshot before demo' || echo 'clean')"
else
  kv "orchestrator/main.py" "ABSENT - not the workbench"
  BLOCK+=("orchestrator/main.py not found under $REPO")
fi
kv "disk on repo" "$(df -h . 2>/dev/null | awk 'NR==2{print $4" free of "$2}')"
kv "disk on \$HOME" "$(df -h "$HOME" 2>/dev/null | awk 'NR==2{print $4" free of "$2}')"

# --- 2. GPU ------------------------------------------------------------------
hdr "GPU"
if command -v nvidia-smi >/dev/null 2>&1; then
  kv "device" "$(nvidia-smi --query-gpu=name --format=csv,noheader 2>/dev/null | head -1 | sed 's/^ *//')"
  V=$(nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits 2>/dev/null | head -1)
  if [[ -n "${V:-}" ]]; then
    kv "VRAM" "$((V / 1024)) GB"
    # The threshold that matters is whether a model can be resident, and the
    # 16 GB profile is the one the docs describe.
    if   (( V >= 45000 )); then TIER="t3 (37GB) fits; also enables 24GB-profile claims"
    elif (( V >= 30000 )); then TIER="t3 (37GB) fits"
    elif (( V >= 22000 )); then TIER="t2 (20GB) fits; 16GB-profile claims are testable"
    elif (( V >= 15000 )); then TIER="t2 (20GB) fits on disk, t1 is the safe choice"
    else                          TIER="t1 (8GB) only"; WARN+=("under 16GB - 16GB-profile claims are NOT testable here")
    fi
    kv "affordable tier" "$TIER"
    U=$(nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits 2>/dev/null | head -1)
    kv "utilisation now" "${U:-?}% (high = something else is resident)"
  else
    kv "VRAM" "UNREADABLE"
    BLOCK+=("nvidia-smi present but cannot read the device")
  fi
  kv "driver" "$(nvidia-smi --query-gpu=driver_version --format=csv,noheader 2>/dev/null | head -1)"
  kv "CUDA" "$(nvidia-smi 2>/dev/null | awk -F'CUDA Version' '/CUDA Version/{print $2}' | tr -d ' :')"
else
  kv "nvidia-smi" "ABSENT - no GPU visible to this host"
  BLOCK+=("no NVIDIA GPU visible; Ollama will fall back to CPU and every tok/s number will be meaningless")
fi
kv "RAM" "$(free -g 2>/dev/null | awk 'NR==2{print $2" GB total, "$7" GB available"}')"

# --- 3. ollama + which weights are actually staged ---------------------------
hdr "OLLAMA AND STAGED WEIGHTS"
if command -v ollama >/dev/null 2>&1; then
  kv "binary" "$(command -v ollama)"
  if curl -fsS -m 3 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
    kv "service" "up on 127.0.0.1:11434"
    PRESENT=$(ollama list 2>/dev/null | tail -n +2 | awk '{print $1}')
    N=$(printf '%s' "$PRESENT" | grep -c . || true)
    kv "models staged" "${N:-0}"
    # Cross-check against the approved set rather than counting rows: an
    # unrelated pull leaves N>0 and the router still fails at request time.
    for m in qwen3:4b-instruct qwen3-vl:4b-instruct qwen3-embedding:0.6b qwen3:8b qwen2.5-coder:7b qwen3:14b qwen3-vl:8b; do
      if printf '%s' "$PRESENT" | grep -qx "$m"; then kv "  $m" "present"
      else kv "  $m" "MISSING"; fi
    done
    for req in qwen3:4b-instruct qwen3-vl:4b-instruct qwen3-embedding:0.6b; do
      printf '%s' "$PRESENT" | grep -qx "$req" || BLOCK+=("$req not staged; t1 is the minimum that demos")
    done
  else
    kv "service" "NOT RUNNING (port 11434 silent)"
    BLOCK+=("ollama installed but not running")
  fi
else
  kv "ollama" "ABSENT"
  BLOCK+=("ollama not installed")
fi

# --- 4. egress, because it decides whether weights can be fetched -----------
hdr "EGRESS"
if curl -fsS -m 5 -o /dev/null https://huggingface.co 2>/dev/null; then
  kv "outbound HTTPS" "works - can pull weights and reach a HF token endpoint"
else
  kv "outbound HTTPS" "BLOCKED - cannot pull new weights"
  WARN+=("no egress: only already-staged models are usable, and PaddleOCR GGUF is unreachable")
fi

# --- 5. python environment ---------------------------------------------------
hdr "PYTHON ENVIRONMENT"
kv "python3" "$(python3 -V 2>&1 | tr -d '\n')"
if [[ -d .venv ]]; then
  kv ".venv" "present"
  if .venv/bin/python -c 'import fastapi,uvicorn' 2>/dev/null; then
    kv "core imports" "ok"
    MISS=$(.venv/bin/python -m pip check 2>/dev/null | grep -c 'broken' || true)
    kv "dependency set" "${MISS:-0} broken requirement(s)"
  else
    kv "core imports" "FAILED - reinstall from orchestrator/requirements.txt"
    BLOCK+=(".venv present but fastapi/uvicorn do not import")
  fi
else
  kv ".venv" "absent - start-pod.sh will create one"
  WARN+=("no project venv; a green suite on this host may just mean an unrelated interpreter was first on PATH")
fi

# --- 6. generated UI freshness ----------------------------------------------
hdr "WEB UI"
if [[ -d ui && -f ui/index.html ]]; then
  STALE=$(find frontend/src -type f -newer ui/index.html 2>/dev/null | head -1)
  if [[ -n "$STALE" ]]; then
    kv "ui/index.html" "STALE - $STALE is newer; the browser will load stale assets"
    BLOCK+=("ui/ is older than frontend/src; rebuild before demoing")
  else
    kv "ui/index.html" "current with frontend/src"
  fi
else
  kv "ui/" "absent - needs 'bun run build' in frontend/"
  BLOCK+=("ui/ not built")
fi

# --- verdict -----------------------------------------------------------------
hdr "VERDICT"
for w in "${WARN[@]:-}";  do [[ -n "$w" ]] && say "  WARN  $w"; done
for b in "${BLOCK[@]:-}"; do [[ -n "$b" ]] && say "  BLOCK $b"; done
if   (( ${#BLOCK[@]} == 0 )); then
  say "  READY. Next:  bash gpu-host/stage-models.sh t2 && bash gpu-host/start-pod.sh"
  say "  then, on your laptop:  powershell -File .\\gpu-host\\tunnel.ps1 -Host <host> -Port <port>"
  exit 0
elif (( ${#BLOCK[@]} == 1 )) && [[ -n "${WARN[0]:-}" ]]; then
  say "  READY WITH WARNINGS. Review the WARN lines; they change what you may claim, not whether you can start."
  exit 0
else
  say "  NOT READY. Resolve the BLOCK lines above before staging anything."
  say "  Staging now would half-populate Ollama and the router would then fail at request time."
  exit 1
fi
