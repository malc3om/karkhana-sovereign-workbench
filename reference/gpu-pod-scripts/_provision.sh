#!/usr/bin/env bash
# Phase 1 — provision the pod: Ollama (+ version gate) and Docker.
#
# The Ollama version check is the important part. The LOCK manifest records
# that Qwen3-VL needs Ollama >= 0.12.7, and the failure mode is SILENT: an older
# build accepts the vision model, the router selects it, the read returns
# nothing, and C5 looks broken with no error anywhere. So we assert the version
# rather than trusting the installer, and we make the assertion visible.
set -euo pipefail
LOG="[provision]"

echo "$LOG === 1. Ollama ==="
if ! command -v ollama >/dev/null 2>&1; then
  echo "$LOG installing from the official installer"
  curl -fsSL https://ollama.com/install.sh | sh
else
  echo "$LOG already present: $(ollama --version 2>&1 | head -1)"
fi

OV=$(ollama --version 2>&1 | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -1 || echo "0.0.0")
echo "$LOG version: ${OV}"
VER_OK=$(printf '%s\n%s\n' "0.12.7" "$OV" | sort -V | head -1)
if [ "$VER_OK" != "0.12.7" ]; then
  echo "$LOG !! Ollama ${OV} is OLDER than 0.12.7. The Qwen3-VL vision lane will fail"
  echo "$LOG    silently. Upgrade before pulling any model, or C5 is unprovable."
else
  echo "$LOG OK: ${OV} >= 0.12.7, vision lane is safe"
fi

echo "$LOG starting the service"
systemctl enable ollama >/dev/null 2>&1 || true
systemctl restart ollama >/dev/null 2>&1 || (nohup ollama serve >/var/log/ollama.log 2>&1 &)
for _ in $(seq 1 30); do
  curl -fsS -m 2 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && break
  sleep 1
done
curl -fsS -m 3 http://127.0.0.1:11434/api/tags >/dev/null 2>&1 \
  || { echo "$LOG ollama is not answering on 127.0.0.1:11434"; exit 1; }
echo "$LOG service is up"

# Pre-warm flags. The demo budget is 7 minutes and a cold load is 30-90s, so
# the single most valuable setting on this box is to never evict a model.
export OLLAMA_KEEP_ALIVE=-1
export OLLAMA_MAX_LOADED_MODELS=5
echo "$LOG service: $(curl -fsS -m 3 http://127.0.0.1:11434/api/tags | head -c 120)"

echo
echo "$LOG === 2. Docker (needed for the C4 sandbox demo) ==="
if ! command -v docker >/dev/null 2>&1; then
  echo "$LOG installing docker"
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq >/dev/null 2>&1
  apt-get install -y -qq docker.io >/dev/null 2>&1
fi
if command -v docker >/dev/null 2>&1; then
  docker --version
  (nohup dockerd >/var/log/dockerd.log 2>&1 &) || true
  for _ in $(seq 1 20); do
    docker info >/dev/null 2>&1 && break
    sleep 1
  done
  if docker info >/dev/null 2>&1; then
    echo "$LOG docker daemon is up"
  else
    echo "$LOG !! docker CLI present but the daemon did not start."
    echo "$LOG    C4 (sandboxed code execution) needs it. Check /var/log/dockerd.log"
  fi
else
  echo "$LOG !! docker install failed - C4 will not be demonstrable"
fi

echo
echo "$LOG === 3. State ==="
nvidia-smi --query-gpu=name,memory.total,memory.free --format=csv,noheader
free -h | sed -n 2p
df -h /root | tail -1
echo "$LOG done"
