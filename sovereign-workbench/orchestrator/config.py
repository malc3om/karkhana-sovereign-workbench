"""Central config, env-driven.

Every *service* the orchestrator talks to is reached over loopback or over a
tunnel the operator opened, so the URLs below all point at localhost. The one
exception is deliberately not a URL: ``INFERENCE_SSH`` names a machine rather
than connecting to one, and it exists only so the accelerator probe can be run
on the host that really holds the card.
"""
import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

# --- inference ---
OLLAMA_BASE = os.getenv("OLLAMA_BASE", "http://127.0.0.1:11434")
LLM_TIMEOUT_S = float(os.getenv("LLM_TIMEOUT_S", "240"))

# Where the accelerator that runs models actually lives, when it is not this
# host. Empty means "this host", which is a whole normal install and must keep
# working with no extra configuration.
#
# An operator assertion, for the same reason SWB_OFFLINE is one: *which machine
# holds the engine* is a fact about the deployment, not something a probe can
# discover. A loopback OLLAMA_BASE cannot answer it either, because an ssh
# tunnel presents a remote daemon as 127.0.0.1 and is indistinguishable from a
# local one. So the operator states it, and the single thing done with it is run
# nvidia-smi THERE to read the card that will really execute the models.
# Format: [user@]host[:port] — the same shape ssh itself accepts.
INFERENCE_SSH = os.getenv("SWB_INFERENCE_SSH", "").strip()
INFERENCE_SSH_KEY = os.getenv("SWB_SSH_KEY", "").strip()
INFERENCE_SSH_TIMEOUT_S = int(os.getenv("SWB_SSH_TIMEOUT", "8"))

# --- routing ---
VRAM_BUDGET_GB = int(os.getenv("VRAM_BUDGET", "16"))
REGISTRY_PATH = Path(os.getenv("REGISTRY_PATH", REPO_ROOT / "models" / "registry.yaml"))
USE_LLM_JUDGE = os.getenv("USE_LLM_JUDGE", "1") == "1"  # L2 cascade stage
JUDGE_MODEL = os.getenv("JUDGE_MODEL", "qwen3:4b-instruct")

# --- agent ---
MAX_STEPS = int(os.getenv("MAX_STEPS", "12"))
# Hard ceiling for a role's own loop_budget.wall_clock_s. A role may ask for
# less; it may never ask for more than the operator has allowed this host.
MAX_WALL_CLOCK_S = int(os.getenv("MAX_WALL_CLOCK_S", "900"))

# --- roles ---
# Single source of truth for where role bundles live. Both the policy gate and
# the workstation loader resolve roles through this, so a bundle can never be
# found by one and missed by the other.
ROLES_DIR = Path(os.getenv("ROLES_DIR", REPO_ROOT / "roles"))

# --- workspace / sandbox ---
WORKSPACE = Path(os.getenv("WORKSPACE", REPO_ROOT / "workspace"))
UPLOADS = WORKSPACE / "uploads"
OUTPUTS = WORKSPACE / "outputs"
DATA_DIR = WORKSPACE / "state"
SANDBOX_MODE = os.getenv("SANDBOX_MODE", "demo")  # disabled | docker | demo
SANDBOX_IMAGE = os.getenv("SANDBOX_IMAGE", "swb-sandbox:latest")

# --- knowledge base ---
KB_STORE = Path(os.getenv("KB_STORE", REPO_ROOT / "kb" / "store.jsonl"))
# Curated organisation knowledge in Open Knowledge Format (docs/01 Amendment 2).
# One concept per markdown file with YAML frontmatter. It is a file-format
# convention, not a runtime: no service, no index process, no new dependency.
OKF_DIR = Path(os.getenv("OKF_DIR", REPO_ROOT / "kb" / "okf"))
# Minimum score for the OKF lane to answer instead of raw-evidence retrieval.
OKF_STRONG_MATCH = float(os.getenv("OKF_STRONG_MATCH", "1.0"))
# Relevance floor for concepts shown inside the OKF lane. Body-word overlap
# alone always scores something, and a reader handed four concepts when one is
# relevant treats all four as equally authoritative.
OKF_MIN_SCORE = float(os.getenv("OKF_MIN_SCORE", "0.5"))

# --- audit ---
AUDIT_LOG = Path(os.getenv("AUDIT_LOG", REPO_ROOT / "logs" / "audit.jsonl"))

# --- local identity / HTTP boundary ---
AUTH_DB = Path(os.getenv("AUTH_DB", WORKSPACE / "state" / "auth.sqlite3"))
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "0") == "1"
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(100 * 1024 * 1024)))
ALLOWED_UPLOAD_SUFFIXES = {
    ".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp",
    ".csv", ".xlsx", ".xls", ".docx", ".txt", ".md", ".py", ".json",
}

# --- decision engines (optional, never policy authority) ---
LAYA_MODE = os.getenv("LAYA_ENABLED", "auto").strip().lower()
LAYA_ENABLED = LAYA_MODE in ("1", "auto", "true", "yes")
# Strict mode: an operator who sets LAYA_ENABLED=1 is asserting the semantic
# lane must be there. Silently degrading to the keyword classifier would be
# the exact failure this project exists to avoid - a run that looks correct
# while using a different engine than the operator approved. So `1` refuses to
# start the routing lane when the package is missing, and says why.
LAYA_REQUIRED = LAYA_MODE in ("1", "true", "yes")
# Needle is a different case. It was evaluated as a second L1 opinion and
# rejected: the cascade's L1 slot is a single typed-choice call, and Needle's
# retrieval-augmented answering duplicates what kb_search + the L2 judge
# already do while adding a second runtime to justify. It stays off and the
# registry reports "not-integrated" so the deck and the product agree.
# Kept as a flag so a future evaluation is a one-line change, not a rewrite.
NEEDLE_ENABLED = os.getenv("NEEDLE_ENABLED", "0") == "1"

for _d in (WORKSPACE, UPLOADS, OUTPUTS, AUDIT_LOG.parent, AUTH_DB.parent):
    _d.mkdir(parents=True, exist_ok=True)

# Uploads and outputs must remain inside the workspace even on hosts where an
# administrator pre-created one of these paths as a symlink. AUTH_DB remains
# operator-configurable, but AuthStore restricts its own permissions.
_workspace_root = WORKSPACE.resolve()
for _workspace_child in (UPLOADS, OUTPUTS):
    try:
        _workspace_child.resolve().relative_to(_workspace_root)
    except ValueError as exc:
        raise RuntimeError(f"workspace child escapes WORKSPACE: {_workspace_child}") from exc
