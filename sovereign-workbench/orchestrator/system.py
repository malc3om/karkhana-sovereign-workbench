"""Local, dependency-light hardware capability probe for onboarding.

This borrows llmfit's useful idea—show the inputs behind a fit judgement—but
performs the check in-process and never contacts a model catalogue or the
network. Reported fit is a preflight estimate, not a benchmark.

Two hosts, not one
------------------
Every other tool in this space assumes the machine asking the question is the
machine holding the card, and gets away with it because they are single-box
tools. This deployment is not single-box: the orchestrator may run on a laptop
while the engine holding the weights is a GPU pod reached over a tunnel. For
that shape, the card that answers "will this fit?" is on the *other* machine,
and probing locally answers a question nobody asked.

So the accelerator is read from the inference host when the operator names one
(``SWB_INFERENCE_SSH``), and from this host otherwise. That name is an operator
assertion rather than a discovered fact for the same reason the air-gap flag is:
a loopback ``OLLAMA_BASE`` cannot distinguish a local daemon from a tunnel to a
distant one, so nothing in the process can tell them apart. The only outbound
path it adds is one ``ssh`` running ``nvidia-smi`` against the host the operator
named. No catalogue, no telemetry, no egress probe.
"""
from __future__ import annotations

import os
import platform
import re
import shutil
import subprocess
from pathlib import Path

from . import config
from .registry import Registry


def _run(argv: list[str], timeout: int = 4) -> tuple[int, str]:
    try:
        result = subprocess.run(argv, capture_output=True, text=True,
                                timeout=timeout, check=False,
                                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        return result.returncode, (result.stdout or result.stderr or "").strip()
    except (FileNotFoundError, subprocess.TimeoutExpired, OSError) as exc:
        return 127, str(exc)


def _memory_gb() -> float:
    try:
        if os.name == "nt":
            import ctypes
            class MemoryStatus(ctypes.Structure):
                _fields_ = [("length", ctypes.c_ulong), ("memory_load", ctypes.c_ulong),
                            ("total_phys", ctypes.c_ulonglong),
                            ("avail_phys", ctypes.c_ulonglong),
                            ("total_page", ctypes.c_ulonglong),
                            ("avail_page", ctypes.c_ulonglong),
                            ("total_virtual", ctypes.c_ulonglong),
                            ("avail_virtual", ctypes.c_ulonglong),
                            ("avail_ext", ctypes.c_ulonglong)]
            stat = MemoryStatus()
            stat.length = ctypes.sizeof(MemoryStatus)
            if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(stat)):
                return round(stat.total_phys / 1024**3, 1)
        return round(os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 1024**3, 1)
    except (AttributeError, ValueError, OSError):
        return 0.0


def _gpu() -> dict:
    executable = shutil.which("nvidia-smi")
    if not executable:
        return {"present": False, "usable": False, "name": None, "vram_gb": 0,
                "driver": None, "detail": "NVIDIA probe not found"}
    code, output = _run([executable, "--query-gpu=name,memory.total,driver_version",
                         "--format=csv,noheader,nounits"])
    if code != 0 or not output:
        return {"present": True, "usable": False, "name": None, "vram_gb": 0,
                "driver": None, "detail": output[:200] or "nvidia-smi returned no device"}
    first = output.splitlines()[0]
    parts = [part.strip() for part in first.split(",")]
    if len(parts) < 3:
        return {"present": True, "usable": False, "name": first, "vram_gb": 0,
                "driver": None, "detail": "unrecognised nvidia-smi output"}
    try:
        vram = round(float(parts[1]) / 1024, 1)
    except ValueError:
        vram = 0.0
    return {"present": True, "usable": vram > 0, "name": parts[0], "vram_gb": vram,
            "driver": parts[2], "detail": "local nvidia-smi probe"}


def _fit(vram_gb: float) -> dict:
    if vram_gb >= 22:
        return {"profile": "gpu", "label": "GPU only", "reason": "22 GB or more VRAM available"}
    if vram_gb >= 7:
        return {"profile": "hybrid", "label": "Hybrid", "reason": "specialist GPU models with CPU retrieval and overflow"}
    if vram_gb > 0:
        return {"profile": "hybrid", "label": "Hybrid", "reason": "small GPU lane; models will swap or offload"}
    return {"profile": "cpu", "label": "CPU only", "reason": "no usable NVIDIA GPU was detected"}


# --- accelerator transports -------------------------------------------------
# These live here, not in hardware.py, because this module owns subprocess
# probes and the router's hot path, and hardware.py already imports from here.
# Putting the ssh transport in the scoring module would mean importing a higher
# layer back down to answer the one question the router asks, which is how a
# dependency cycle appears in a codebase that had none.
#
# The card dict schema is defined once, here, because the two transports must
# produce interchangeable cards: a remote 96 GB card that compared unequal to an
# identical local 96 GB card would make the fit maths prefer the wrong machine
# for no visible reason.

UNAVAILABLE = "unavailable"

# One query string for every transport. If the local and remote probes asked for
# different fields, a card could come back with UNAVAILABLE where an identical
# card on the other host has a number.
_NVIDIA_QUERY = "index,name,memory.total,memory.free,driver_version"
_NVIDIA_CSV = "--format=csv,noheader,nounits"


def _as_float(value):
    try:
        return round(float(str(value).strip()), 1)
    except (TypeError, ValueError):
        return UNAVAILABLE


def parse_nvidia_csv(out: str, cuda, source: str, host: str, transport: str) -> list:
    """One nvidia-smi CSV dump -> card dicts, whatever produced the dump.

    ``host`` is the machine the card is physically in, and it travels with the
    card for the rest of the product's life: every later question -- which lane
    are we in, whose VRAM budget is this, what do we tell the operator -- depends
    on it, and it cannot be recovered from the device name afterwards.
    """
    cards = []
    for line in (out or "").splitlines():
        parts = [p.strip() for p in line.split(",")]
        if len(parts) < 5:
            continue
        total_mib, free_mib = _as_float(parts[2]), _as_float(parts[3])
        # nvidia-smi reports MiB; the rest of the product thinks in GB.
        cards.append({
            "vendor": "nvidia", "index": parts[0], "name": parts[1],
            "vram_total_gb": (round(total_mib / 1024, 1)
                              if total_mib != UNAVAILABLE else UNAVAILABLE),
            "vram_free_gb": (round(free_mib / 1024, 1)
                             if free_mib != UNAVAILABLE else UNAVAILABLE),
            "driver": parts[4], "cuda": cuda,
            "host": host, "transport": transport, "source": source,
        })
    return cards


def _cuda_banner(run) -> str:
    """CUDA version from a banner probe, or ``UNAVAILABLE``.

    A driver-level fact rather than a per-GPU one, so it costs one extra call
    per host and is the number an operator needs to decide whether a CUDA-class
    checkpoint can run at all.
    """
    match = re.search(r"CUDA Version:\s*([0-9.]+)", run([]) or "")
    return match.group(1) if match else UNAVAILABLE


def _ssh_prefix() -> list:
    """Argv prefix for a non-interactive ssh to the declared inference host.

    Returns ``[]`` when no host is declared, which is the normal case and must
    cost nothing: no process spawn, no config read, no key read.

    ``BatchMode=yes`` is not optional. Without it ssh will try to read a
    passphrase from a TTY, on a machine that may have no TTY at all -- an
    onboarding screen -- and block until a human notices. The intent is either
    key auth that works unattended, or an immediate and reportable failure.

    ``StrictHostKeyChecking=accept-new`` takes an unseen host key and still
    refuses a *changed* one, so first contact is unattended while a redirected
    host remains a hard error. Requiring a pre-seeded known_hosts would make the
    very first scan fail against a freshly created pod, which is the common case.

    The key is passed with ``-i`` and never logged; the ``source`` strings built
    from this prefix name the target host, never the key path.
    """
    target = (config.INFERENCE_SSH or "").strip()
    if not target:
        return []
    user, _, hostport = target.rpartition("@")
    host, _, port = hostport.partition(":")
    if not host.strip():
        return []
    ssh = shutil.which("ssh") or "ssh"
    argv = [ssh, "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=accept-new",
            "-o", "ConnectTimeout=" + str(max(1, config.INFERENCE_SSH_TIMEOUT_S))]
    if config.INFERENCE_SSH_KEY:
        argv += ["-i", config.INFERENCE_SSH_KEY]
    if port.strip().isdigit():
        argv += ["-p", port.strip()]
    argv.append((user + "@" + host.strip()) if user else host.strip())
    return argv


def _gpu_inference() -> list:
    """Accelerators on the declared INFERENCE host, read over ssh.

    This is what makes a remote engine honest. "Will this model fit?" is answered
    by the machine that loads the weights; when the engine is a GPU pod that
    machine is not the one running this code, so asking the local card answers a
    question nobody asked.

    An empty list is a normal outcome and never raises: no host declared, no
    ssh on PATH, wrong key, host down, or a remote with no NVIDIA card. Each case
    degrades to the local picture with the reason recorded, so a misconfigured
    key shows up as a stated absence rather than as a wrong number.
    """
    prefix = _ssh_prefix()
    if not prefix:
        return []

    def run(args) -> str:
        # The remote command runs through ssh's own shell, so the query string
        # is not re-quoted here. These arguments are ours, not user input.
        code, output = _run(prefix + ["nvidia-smi"] + args,
                            timeout=config.INFERENCE_SSH_TIMEOUT_S + 4)
        return output if code == 0 else ""

    out = run(["--query-gpu=" + _NVIDIA_QUERY, _NVIDIA_CSV])
    if not out:
        return []
    return parse_nvidia_csv(out, _cuda_banner(run),
                           "nvidia-smi --query-gpu over ssh to " + config.INFERENCE_SSH,
                           "inference", "ssh")


def gpu_inference_error() -> str:
    """Why the remote probe found nothing, or "" when never attempted.

    Named in the report rather than swallowed, because the dangerous outcome is
    not "no remote card" -- it is "no remote card" that an operator reads as
    "the pod has no GPU" when in fact the key was wrong.
    """
    target = (config.INFERENCE_SSH or "").strip()
    if not target:
        return ""
    if not _ssh_prefix():
        return ("SWB_INFERENCE_SSH=" + target + " could not be parsed as "
                "[user@]host[:port]")
    if not shutil.which("ssh"):
        return "ssh is not on PATH, so the inference host could not be probed"
    if not _gpu_inference():
        return ("ssh did not yield a card from " + target + " (connection failed, or "
                "nvidia-smi reported no device); check SWB_SSH_KEY")
    return ""


def inference_vram_gb() -> float:
    """Largest VRAM on the declared inference host, or 0.0 when there is none.

    The single number the router's profile turns on. It is deliberately just a
    float: ``detected_profile`` needs a budget, and importing the whole card
    schema to read one figure would couple the hot path to the report format.
    """
    best = 0.0
    for card in _gpu_inference():
        vram = card.get("vram_total_gb")
        if isinstance(vram, (int, float)) and not isinstance(vram, bool) and vram > best:
            best = float(vram)
    return best


# --- execution profile ------------------------------------------------------
# The profile decides which lane the router may use. It is derived from a local
# probe, and an operator can override it (a RunPod box, a pooled plant server).
# The override is recorded as an override, never presented as a probe result.
_profile_cache: dict = {"at": 0.0, "value": None}
PROFILE_ENV = os.getenv("SWB_PROFILE", "auto").strip().lower()
_PROFILE_NAMES = ("cpu", "hybrid", "gpu")


def detected_profile(ttl_s: int = 60) -> dict:
    """Cached, cheap hardware verdict for the router's hot path.

    The budget this turns on is the INFERENCE host's VRAM, not this machine's.
    That is the whole fix for a deployment whose engine is a GPU pod: the card
    that decides whether a model loads is the one on the box that loads it.
    Measuring locally here is what let the scan and the router disagree --
    a scan that reported "no GPU, cpu lane" above a router that was already
    serving a 96 GB card, with both surfaces reading the same function name.

    When no inference host is declared, ``inference_vram_gb()`` is 0.0 and this
    falls back to the local probe, so a single-box install is unchanged and the
    remote path costs no subprocess when it is not configured.
    """
    now = __import__("time").time()
    cached = _profile_cache["value"]
    if cached and (now - _profile_cache["at"]) < ttl_s:
        return cached

    gpu = _gpu()
    local_vram = gpu["vram_gb"]
    remote_vram = inference_vram_gb() if (config.INFERENCE_SSH or "").strip() else 0.0
    if remote_vram > local_vram:
        vram, where, source = remote_vram, "inference host " + config.INFERENCE_SSH, "remote probe"
    else:
        vram, where, source = local_vram, "this host", "local probe"

    probe = _fit(vram)
    if PROFILE_ENV in _PROFILE_NAMES:
        value = {"profile": PROFILE_ENV,
                 "label": {"cpu": "CPU only", "hybrid": "Hybrid", "gpu": "GPU only"}[PROFILE_ENV],
                 "reason": f"operator set SWB_PROFILE={PROFILE_ENV}",
                 "source": "operator override",
                 "probe_says": probe["profile"],
                 "probe_disagrees": probe["profile"] != PROFILE_ENV}
    else:
        value = {**probe,
                 "reason": probe["reason"] + " (measured on " + where + ")",
                 "source": source, "probe_says": probe["profile"],
                 "probe_disagrees": False}
    value["vram_gb"] = vram
    value["vram_host"] = where
    value["gpu_usable"] = vram > 0
    _profile_cache.update({"at": now, "value": value})
    return value


def _advice_for(entry, profile: str, budget: int) -> dict:
    """One row of the model recommendation list. Words first, numbers second."""
    device_ok = profile in entry.devices or (
        profile == "hybrid" and ("gpu" in entry.devices or "cpu" in entry.devices))
    if not entry.approved:
        return {"id": entry.id, "verdict": "not_approved", "devices": list(entry.devices),
                "vram_gb": entry.vram_gb, "license": entry.license,
                "reason": f"status is '{entry.status}'; not eligible for a run yet"}
    if not device_ok:
        return {"id": entry.id, "verdict": "wrong_device", "devices": list(entry.devices),
                "vram_gb": entry.vram_gb, "license": entry.license,
                "reason": f"needs {'/'.join(entry.devices)}; this host profile is {profile}"}
    if entry.vram_gb == 0:
        return {"id": entry.id, "verdict": "recommended", "devices": list(entry.devices),
                "vram_gb": entry.vram_gb, "license": entry.license,
                "reason": "runs on CPU and never competes for the GPU budget"}
    if entry.vram_gb <= budget * 0.75:
        return {"id": entry.id, "verdict": "recommended", "devices": list(entry.devices),
                "vram_gb": entry.vram_gb, "license": entry.license,
                "reason": f"{entry.vram_gb} GB fits the {budget} GB budget with headroom"}
    if entry.vram_gb <= budget:
        return {"id": entry.id, "verdict": "fits_with_swap", "devices": list(entry.devices),
                "vram_gb": entry.vram_gb, "license": entry.license,
                "reason": f"{entry.vram_gb} GB fits {budget} GB but leaves little room; "
                          "expect a model swap"}
    return {"id": entry.id, "verdict": "will_not_fit", "devices": list(entry.devices),
            "vram_gb": entry.vram_gb, "license": entry.license,
            "reason": f"{entry.vram_gb} GB exceeds the {budget} GB budget on this host"}


def model_advice(registry: Registry | None = None, profile: str | None = None,
                 budget: int | None = None) -> list[dict]:
    reg = registry or Registry.load(config.REGISTRY_PATH)
    resolved = profile or detected_profile()["profile"]
    limit = config.VRAM_BUDGET_GB if budget is None else budget
    rows = [_advice_for(entry, resolved, limit) for entry in reg.all_entries]
    order = {"recommended": 0, "fits_with_swap": 1, "will_not_fit": 2,
             "wrong_device": 3, "not_approved": 4}
    rows.sort(key=lambda row: (order.get(row["verdict"], 9), row["vram_gb"]))
    return rows


def system_status() -> dict:
    usage = shutil.disk_usage(config.REPO_ROOT)
    gpu = _gpu()
    profile = detected_profile()
    sandbox_mode = config.SANDBOX_MODE
    docker = shutil.which("docker")
    docker_code, _docker_detail = _run([docker, "info", "--format", "{{.ServerVersion}}"]) if docker else (127, "Docker CLI not found")
    docker_ready = docker_code == 0
    checks = [
        {"id": "api", "label": "Orchestrator API", "status": "pass",
         "detail": "Python API process is responding", "fix": None},
        {"id": "egress", "label": "Egress enforcement", "status": "unverified",
         "detail": "Application code has no allowlist; host firewall state cannot be proven here",
         "fix": "Run the compose/airlock deployment and execute the egress drill"},
        {"id": "sandbox", "label": "Code sandbox",
         "status": "partial" if sandbox_mode == "docker" and docker_ready else "fail",
         "detail": (f"{sandbox_mode} mode; Docker daemon "
                    f"{'reachable' if docker_ready else 'unreachable'}; command isolation still requires target validation"),
         "fix": None if docker_ready else "Install/start Docker or keep generated-code execution disabled"},
    ]
    sandbox_check = next((item for item in checks if item["id"] == "sandbox"), None)
    if sandbox_check:
        sandbox_check["detail"] += "; agent code is disabled unless Docker sandbox mode is active"
    return {
        "generated_at": __import__("datetime").datetime.now(
            __import__("datetime").timezone.utc).isoformat(timespec="seconds"),
        "network_access": "local probe only",
        "cpu": {"name": platform.processor() or platform.machine(),
                "logical_cores": os.cpu_count() or 0},
        "memory_gb": _memory_gb(),
        "disk": {"path": str(config.REPO_ROOT), "free_gb": round(usage.free / 1024**3, 1),
                 "total_gb": round(usage.total / 1024**3, 1)},
        "gpu": gpu,
        "recommended": {"profile": profile["profile"], "label": profile["label"],
                        "reason": profile["reason"]},
        "profile": profile,
        "vram_budget_gb": config.VRAM_BUDGET_GB,
        "registry_models": Registry.load(config.REGISTRY_PATH).model_ids(),
        "model_advice": model_advice(profile=profile["profile"]),
        "checks": checks,
        "limitations": [
            "Fit is estimated from detected memory; it is not a tokens/second benchmark.",
            "Driver usability, Ollama model pull state, host firewall enforcement, and "
            "sandbox isolation must be validated on the target machine.",
        ],
    }
