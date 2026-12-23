#!/usr/bin/env bash
# Phase 0 — architecture recon for the KARKHANA GPU pod.
# Read-only. Nothing is installed or modified here; this only reports what the
# box actually is, so we can decide whether to trust it before spending GPU
# hours on a 37 GB pull.

echo "================ KARKHANA POD RECON ================"
echo "timestamp: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo

echo "---- GPU ----"
if command -v nvidia-smi >/dev/null 2>&1; then
  nvidia-smi --query-gpu=index,name,memory.total,memory.free,driver_version,compute_cap \
             --format=csv,noheader
  echo
  echo "GPU count: $(nvidia-smi --query-gpu=index --format=csv,noheader | wc -l)"
  echo "GPU utilisation / memory:"
  nvidia-smi --query-gpu=index,utilization.gpu,memory.used --format=csv,noheader
else
  echo "!! nvidia-smi NOT PRESENT — this is a phantom/absent GPU box."
  echo "   Every model would run on CPU at 3-8 tok/s. Do not pull anything."
fi
echo

echo "---- CPU ----"
echo "logical cores: $(nproc)"
echo "model: $(grep -m1 'model name' /proc/cpuinfo 2>/dev/null | cut -d: -f2- | sed 's/^ //' || echo unknown)"
echo

echo "---- RAM ----"
free -h | sed -n '1,2p'
echo

echo "---- DISK ----"
df -h /root /tmp 2>/dev/null | sed -n '1,5p'
echo

echo "---- OS / KERNEL ----"
uname -srm
if [ -r /etc/os-release ]; then . /etc/os-release; echo "$PRETTY_NAME"; fi
echo

echo "---- PYTHON ----"
python3 --version 2>&1 || echo "python3 MISSING"
echo

echo "---- OLLAMA  (must be >= 0.12.7 for the Qwen3-VL vision lane) ----"
if command -v ollama >/dev/null 2>&1; then
  ollama --version 2>&1 | head -3
  echo "binary: $(command -v ollama)"
  if curl -fsS -m 3 http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
    echo "service: RESPONDING on 127.0.0.1:11434"
    echo "models staged:"
    ollama list
  else
    echo "service: NOT responding on 127.0.0.1:11434 (not started yet)"
  fi
else
  echo "!! ollama NOT INSTALLED"
fi
echo

echo "---- CONTAINER TOOLS (needed for the C4 sandbox demo) ----"
for t in docker podman; do
  if command -v $t >/dev/null 2>&1; then
    echo "$t: $(command -v $t) ($( $t --version 2>&1 | head -1 ))"
  else
    echo "$t: not installed"
  fi
done
if [ -S /var/run/docker.sock ]; then echo "docker.sock: present"; else echo "docker.sock: absent (docker runs inside the pod, not on the host)"; fi
echo

echo "---- EXISTING WORKSPACE ----"
if [ -d /root/sovereign-workbench ]; then
  echo "/root/sovereign-workbench EXISTS ($(du -sh /root/sovereign-workbench 2>/dev/null | cut -f1))"
else
  echo "no repo staged yet at /root/sovereign-workbench"
fi
echo
echo "================ END RECON ================"
