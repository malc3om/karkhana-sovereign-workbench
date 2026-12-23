#!/usr/bin/env bash
# Air-Gapped Offline Bundle Builder for Sovereign Workbench
# This script prepares all dependencies so the workbench can be deployed on a totally isolated machine.

set -euo pipefail

BUNDLE_DIR="offline_bundle"
echo "Creating offline bundle at $BUNDLE_DIR..."
mkdir -p "$BUNDLE_DIR"

# 1. Download Python packages
echo "Downloading Python wheels..."
mkdir -p "$BUNDLE_DIR/pip_packages"
pip download -r orchestrator/requirements.txt -d "$BUNDLE_DIR/pip_packages"
pip download laya==0.3.21 -d "$BUNDLE_DIR/pip_packages"

# 2. Download Laya Models (HuggingFace)
echo "Downloading HuggingFace models for routing..."
mkdir -p "$BUNDLE_DIR/hf_models"
export HF_HUB_CACHE="$BUNDLE_DIR/hf_models"
python -c "
from huggingface_hub import snapshot_download
snapshot_download('convaiinnovations/laya')
"

# 3. Zip the frontend pre-built UI
echo "Copying pre-built UI..."
if [ -d "ui" ]; then
    cp -r ui "$BUNDLE_DIR/"
else
    echo "Warning: ui/ directory not found. Please run 'bun run build' first."
fi

# 4. Generate install script for the target machine
cat << 'EOF' > "$BUNDLE_DIR/install_offline.sh"
#!/usr/bin/env bash
set -e
echo "Installing Sovereign Workbench (Offline)..."

echo "1. Installing Python dependencies..."
pip install --no-index --find-links=pip_packages -r ../orchestrator/requirements.txt
pip install --no-index --find-links=pip_packages laya==0.3.21

echo "2. Setting up model cache..."
mkdir -p ~/.cache/huggingface/hub
cp -r hf_models/* ~/.cache/huggingface/hub/

echo "Offline installation complete."
EOF
chmod +x "$BUNDLE_DIR/install_offline.sh"

echo "Compressing bundle..."
tar -czvf sovereign_workbench_offline.tar.gz "$BUNDLE_DIR"
echo "Bundle complete: sovereign_workbench_offline.tar.gz"
