#!/usr/bin/env bash
# Plan B, step 1: stage the model weights on the GPU pod.
#
#   bash gpu-host/stage-models.sh [t1|t2|t3|all]      (default: t2)
#
# Plan B puts the orchestrator AND Ollama on the same pod, talking over
# 127.0.0.1, and leaves the laptop as a browser. That is the whole point: the
# workbench never makes a third-party call, so blocking egress on the pod does
# not break it. This script only fetches weights, and only once.
#
# Tiers, because a 100 GB disk and a 60 GB disk are both realistic and a failed
# pull halfway through leaves a half-populated Ollama store that the router will
# happily route to and then fail on:
#
#   t1  ~8 GB   4b-instruct + VL-4B + embedder. Enough for the L2 judge, the
#                fast lane, vision, and KB retrieval. The minimum that demos.
#   t2  ~20 GB  + 8b + coder-7b. The documented 16 GB profile, and the honest
#                default: the numbers on screen then match the profile in the
#                docs instead of implying a bigger card than the venue has.
#   t3  ~37 GB  + 14b + VL-8B. Only if the pod is large AND you intend to raise
#                VRAM_BUDGET to match - see gpu-host/README.md.
#   all everything above plus the two `pending` registry entries.
#
# PaddleOCR-VL is deliberately NOT in these tiers. It has no official Ollama
# tag, so `ollama pull` cannot fetch it; it needs a GGUF plus a Modelfile, and
# the registry still marks it `status: pending` because that path is unverified.
# Use gpu-host/stage-paddle.sh for it, and treat a failure there as an expected
# outcome rather than a broken box: the router already degrades ocr_transcribe
# to the vision lane and names the degradation in its reason.
set -euo pipefail

TIER="${1:-t2}"
LOG="[stage-models]"

TIER1=(qwen3:4b-instruct qwen3-vl:4b-instruct qwen3-embedding:0.6b)
TIER2=(qwen3:8b qwen2.5-coder:7b)
TIER3=(qwen3:14b qwen3-vl:8b)
EXTRA=(phi4-mini-instruct:3.8b)

# Declared vram_gb from models/registry.yaml, used only to warn about disk
# before starting. Ollama's real on-disk size differs; this is a floor check,
# not an accounting.
declare -A GB=( [qwen3:4b-instruct]=3 [qwen3-vl:4b-instruct]=4 \
               [qwen3-embedding:0.6b]=1 [qwen3:8b]=6 [qwen2.5-coder:7b]=6 \
               [qwen3:14b]=10 [qwen3-vl:8b]=7 [phi4-mini-instruct:3.8b]=3 )

case "$TIER" in
  t1) MODELS=("${TIER1[@]}") ;;
  t2) MODELS=("${TIER1[@]}" "${TIER2[@]}") ;;
  t3) MODELS=("${TIER1[@]}" "${TIER2[@]}" "${TIER3[@]}") ;;
  all) MODELS=("${TIER1[@]}" "${TIER2[@]}" "${TIER3[@]}" "${EXTRA[@]}") ;;
  *) echo "$LOG usage: bash $0 [t1|t2|t3|all]"; exit 1 ;;
esac

command -v ollama >/dev/null 2>&1 || { echo "$LOG ollama not installed"; exit 1; }
if ! curl -fsS -m 3 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  echo "$LOG starting the ollama service"
  systemctl enable ollama >/dev/null 2>&1 || true
  systemctl restart ollama || (nohup ollama serve >/var/log/ollama-stage.log 2>&1 &)
  for _ in $(seq 1 30); do
    curl -fsS -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && break
    sleep 1
  done
fi
curl -fsS -m 3 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 \
  || { echo "$LOG ollama is not answering on 127.0.0.1:11434"; exit 1; }

have() { ollama list 2>/dev/null | awk '{print $1}' | grep -qx "$1"; }

NEED=0
for m in "${MODELS[@]}"; do have "$m" || NEED=$((NEED + ${GB[$m]:-0})); done
FREE=$(df -BG --output=avail "$HOME" | tail -1 | tr -dc '0-9')
log() { echo "$LOG $*"; }

log "tier=$TIER  need≈${NEED}GB  free=${FREE}GB"
if (( NEED > FREE )); then
  log "WARNING: not enough room. A partial pull leaves Ollama with some"
  log "         checkpoints and not others; the router selects per task class"
  log "         and will fail at request time on whichever is missing. Either"
  log "         free space, attach a bigger volume, or drop to t1."
  (( NEED - FREE > 0 )) && log "         short by about $((NEED - FREE))GB"
  [[ "$TIER" == "t3" || "$TIER" == "all" ]] && { log "aborting: try t1 or t2"; exit 1; }
fi

PULLED=(); SKIPPED=(); FAILED=()
for m in "${MODELS[@]}"; do
  if have "$m"; then log "have    $m"; SKIPPED+=("$m"); continue; fi
  log "pulling $m  (~${GB[$m]:-?}GB, this is the slow part)"
  if ollama pull "$m"; then PULLED+=("$m"); else FAILED+=("$m"); fi
done

log "---------------------------------------------"
log "pulled ${#PULLED[@]}  already-present ${#SKIPPED[@]}  failed ${#FAILED[@]}"
(( ${#FAILED[@]} )) && log "failed: ${FAILED[*]}"
log "note: a GPU that is busy or a driver without permissions shows up here as"
log "      a pull failure. If qwen3:4b-instruct failed, nothing else matters"
log "      yet - fix that first, it is the fast lane and the router judge."
log "---------------------------------------------"
ollama list

V=$(nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits 2>/dev/null | head -1 || echo "?")
log "pod VRAM: ${V} MiB. When starting the orchestrator, set VRAM_BUDGET to a"
log "value your staged models actually fit inside, or the router will refuse a"
log "checkpoint the pod could have run. See gpu-host/README.md."
