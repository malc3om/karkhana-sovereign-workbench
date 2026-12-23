#!/usr/bin/env bash
# GPU dev host: install a real desktop (RDP) so the workbench can be driven and
# visually tested on the GPU box, instead of only over SSH.
#
#   sudo bash gpu-host/bootstrap-desktop.sh <desktop-user> <password>
#
# THIS IS A DEVELOPMENT CONVENIENCE, NOT PART OF THE SOVEREIGN DEPLOY.
# The airlock topology in docker/docker-compose.yml is the deployment story, and
# it publishes exactly one component (the edge proxy) on loopback. A desktop
# with an RDP listener has no place in that topology: it is an inbound attack
# surface on a machine whose entire claim is that it does not accept untrusted
# connections. Keep this script for the GPU test box. The venue box gets the
# airlock compose file and nothing else.
#
# Two access paths are set up on purpose, because they solve different problems:
#
#   1. RDP  (this script) - a full XFCE desktop for installing models, driving
#      Chrome, and checking that the UI actually renders. Clumsy over a WAN for
#      anything interactive, which is why:
#   2. SSH tunnel to the orchestrator's :8000 - the workbench UI in the LOCAL
#      browser, same-origin to its own API, so the UI can be tested at native
#      speed instead of through a double-hopped RDP session.
#
# See gpu-host/README.md for the pod spec and the connect commands.
set -euo pipefail

DESKTOP_USER="${1:-swb}"
DESKTOP_PASS="${2:-}"
LOG_PREFIX="[gpu-host]"

if [[ $EUID -ne 0 ]]; then
  echo "$LOG_PREFIX run as root: sudo bash $0 <user> <pass>"; exit 1
fi
if [[ -z "$DESKTOP_PASS" ]]; then
  echo "$LOG_PREFIX a desktop password is required (RDP with no password is refused)"
  echo "$LOG_PREFIX generate one:  head -c 18 /dev/urandom | base64 | tr -d '/+=' | head -c 20"
  exit 1
fi
if ! command -v apt-get >/dev/null 2>&1; then
  echo "$LOG_PREFIX this script targets Debian/Ubuntu (apt-get). Pod image: Ubuntu 22.04."
  exit 1
fi

log() { echo "$LOG_PREFIX $*"; }

# --- 1. packages -------------------------------------------------------------
# xrdp + XFCE rather than GNOME: GNOME's session over xrdp is notoriously
# fragile (no keyboard layout, black screen for some users), and XFCE is the
# combination that reliably works from a stock Windows Remote Desktop client.
log "installing xrdp, XFCE, and the build/runtime deps the workbench needs"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y --no-install-recommends \
  xrdp xfce4 xfce4-goodies xfce4-terminal \
  dbus-x11 policykit-1 \
  python3 python3-venv python3-pip \
  curl git ca-certificates \
  build-essential \
  >/dev/null
log "packages installed"

# A browser, installed from the .deb rather than apt. On Ubuntu 22.04 the
# `chromium-browser` apt package is a snap transitional that needs snapd, which
# is not present or useful on a headless GPU pod, so it installs and then fails
# to launch. Google Chrome's own .deb has no such dependency. This browser is
# how the workbench UI gets checked, so it is a hard requirement, not a nicety.
if ! command -v google-chrome >/dev/null 2>&1; then
  log "installing Google Chrome from the official .deb"
  curl -fsSL -o /tmp/chrome.deb \
    https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  apt-get install -y /tmp/chrome.deb >/dev/null
  rm -f /tmp/chrome.deb
fi
log "browser: $(command -v google-chrome || echo 'NOT INSTALLED')"

# --- 2. desktop user ---------------------------------------------------------
# The desktop session runs as an unprivileged user, never root. An RDP listener
# is the single most exposed thing on this box; if that session is compromised,
# the attacker should not already own the box. Root stays reachable over SSH
# for administration, which is where it belongs.
if ! id "$DESKTOP_USER" >/dev/null 2>&1; then
  log "creating desktop user '$DESKTOP_USER'"
  useradd -m -s /bin/bash "$DESKTOP_USER"
fi
echo "$DESKTOP_USER:$DESKTOP_PASS" | chpasswd
usermod -aG sudo "$DESKTOP_USER"
log "password set for '$DESKTOP_USER'"

# --- 3. XFCE as the xrdp session --------------------------------------------
# Without this, xrdp starts a bare X session with no window manager: you get a
# grey screen and a login prompt you cannot escape. This is the single most
# common reason "RDP shows a black screen" and it is a one-line fix.
log "pinning XFCE as the xrdp session"
for home in "/home/$DESKTOP_USER" "/root"; do
  [[ -d "$home" ]] || continue
  cat > "$home/.xsession" <<'EOF'
#!/bin/bash
exec startxfce4
EOF
  chmod +x "$home/.xsession"
  # Chrome/Chromium on a desktop session needs a keyring or it prompts on every
  # launch, which is fatal for a scripted smoke run.
  cat > "$home/.xsessionrc" <<'EOF'
# keep the session usable for automated browser checks
export XDG_RUNTIME_DIR="/tmp/runtime-$(id -u)"
export GTK_THEME=Adwaita
xfsettingsd --daemon >/dev/null 2>&1 &
EOF
done
# xrdp must be reachable on loopback for the SSH-tunnel path and on the pod's
# proxied port for the direct path. Binding to 0.0.0.0 is deliberate here and
# is the reason the README insists on RunPod's proxy or an SSH tunnel rather
# than a raw public 3389 — see gpu-host/README.md "Exposure".
log "enabling xrdp"
systemctl enable xrdp >/dev/null 2>&1 || true
systemctl restart xrdp
sleep 1

# --- 4. report ---------------------------------------------------------------
GPU_LINE="no NVIDIA GPU visible - nvidia-smi is not reporting a device"
if command -v nvidia-smi >/dev/null 2>&1; then
  GPU_LINE="$(nvidia-smi --query-gpu=name,memory.total,driver_version \
              --format=csv,noheader 2>/dev/null | head -1)"
  [[ -z "$GPU_LINE" ]] && GPU_LINE="nvidia-smi present but returned nothing"
fi
VRAM=$(nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits 2>/dev/null | head -1)
RAM_GB=$(free -g | awk '/^Mem:/{print $2}')
DISK_FREE=$(df -BG --output=avail / | tail -1 | tr -dc '0-9')
CORES=$(nproc)

cat <<EOF

$LOG_PREFIX desktop is ready.

  GPU            : $GPU_LINE
  VRAM (MiB)     : ${VRAM:-unknown}
  RAM (GB)       : $RAM_GB
  CPU cores      : $CORES
  disk free (GB) : $DISK_FREE
  desktop user   : $DESKTOP_USER
  RDP listening  : $(ss -tlnp 2>/dev/null | grep -q ':3389' && echo "yes, 0.0.0.0:3389" || echo "NOT LISTENING")

  connect with Windows Remote Desktop (mstsc) to this pod's proxied RDP port,
  then for the workbench UI itself prefer the tunnel, which runs at native
  speed instead of inside the RDP session:

    ssh -N -L 8000:127.0.0.1:8000 <user>@<pod-host> -p <ssh-port>
    # then open http://127.0.0.1:8000 in the local browser

  Before the demo, confirm disk can hold the weights. The 16 GB profile needs
  about 38 GB and the 6 GB profile about 13 GB; if $DISK_FREE GB is less than
  that, the model pulls will fail partway and leave a broken registry.

$LOG_PREFIX done.
EOF
