"""Local hardware probe and explainable model-fit scoring (llmfit's idea, our code).

Why this module exists
----------------------
``llmfit`` is a Rust CLI whose real contribution is not detection — it is the
discipline that *every estimate ships its inputs*. ``llmfit info`` shows the
VRAM number, the backend, the context length and the arithmetic behind them, so
a reader can disagree with the number without guessing what it assumed.

We are not vendoring, pip-installing or copying any of it. We reimplement the
same idea natively in Python against *our* registry, for one reason: this is a
sovereign, air-gapped appliance, and the commonest way an on-prem deployment
fails in front of a reviewer is a confident number with no visible assumptions.
"It fits" is worthless unless the reader can see which free-VRAM figure, which
quantisation and which bandwidth constant produced it.

What the numbers are, precisely
-------------------------------
Every figure here is a *preflight estimate derived from detected memory*. None
of it is a measured tokens/second benchmark, and nothing downloaded a model
catalogue to find out. ``score()`` returns a ``basis`` sentence beside every
dimension for exactly that reason: if the UI shows "34 tok/s", the same row must
show "assumes 616 GB/s peak, 70% effective, 9.0 GB weights" so a reader can see
the assumption is wrong for their machine. The word "estimate" appears in the
row itself, not only in a docstring nobody reads.

Nothing raises
--------------
This runs during onboarding, on a laptop, in a demo, and on a plant server that
may have no GPU, no ``nvidia-smi``, no Ollama and no network. Every probe
returns a value or the string ``UNAVAILABLE``; the module never raises and never
invents a figure. ``detect()`` degrades to an honest partial picture, because
"the onboarding screen crashed" is a worse outcome than "the onboarding screen
said it could not see the GPU".

Network policy
--------------
There are at most two outbound paths in this file, and both are the operator's
own deployment:

1. a 2-second GET to ``config.OLLAMA_BASE + /api/tags`` — the Ollama daemon,
   which is part of the appliance, reached over loopback or over a tunnel the
   operator opened;
2. when ``SWB_INFERENCE_SSH`` is set, an ``ssh`` invocation that runs
   ``nvidia-smi`` on the machine the operator named as the inference host.

No catalogue fetch, no HuggingFace lookup, no telemetry, no egress probe, and
no outbound call to any address the operator did not name. That is a hard
product constraint, not an optimisation: the deployment is air-gapped, so a
module that "helpfully" enriched its answers from the internet would be useless
on the venue box *and* a sovereignty defect. The ssh path is opt-in and inert
when the variable is unset, which is why a normal install still makes no
outbound call at all.

Registry field names
--------------------
Read from ``orchestrator/registry.py`` and used verbatim: ``id``, ``provider``,
``capabilities``, ``rank``, ``vram_gb``, ``quant``, ``enabled``, ``notes``,
``status``, ``license``, ``digest``, ``family``, ``context``, ``devices``, plus
the derived ``approved`` property (``enabled and status == "approved"``) and
``runs_on(device)``. No field is invented. Where a needed input does not exist
in the registry it is *derived* and the derivation is named in the ``basis``
string rather than hidden — see ``_kv_cache_gb()`` for the worked example.
"""
from __future__ import annotations

import os
import platform
import re
import shutil
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

from . import config
from .registry import CAPABILITY_FALLBACK, TASK_CAPABILITY, ModelEntry, Registry
from .system import (_NVIDIA_CSV, _NVIDIA_QUERY, _cuda_banner, _gpu_inference,
                     _memory_gb, _run, detected_profile, gpu_inference_error,
                     parse_nvidia_csv)

__all__ = ["detect", "score", "recommend", "install_plan",
           "UNAVAILABLE", "SCORE_WEIGHTS", "PS_TASK_CLASSES"]

# Every probe failure funnels through this literal rather than ``None`` so the
# UI can render "unavailable" and a human cannot mistake a missing probe for a
# measured zero. "0 GB of VRAM" and "no GPU detected" are different facts.
UNAVAILABLE = "unavailable"

# detect() may spawn a PowerShell CIM query on Windows (wmic was removed from
# recent Windows builds), which costs ~2 s. Onboarding screens poll this, so the
# probes are cached; the TTL is short enough that a USB GPU or a fresh ollama
# pull appears without a restart.
_PROBE_TTL_S = 60
_probe_cache: dict = {}


# Composite weights for score()["overall"].
#
# Memory dominates: a model that does not load is worth zero to a PSU review,
# and on a 6-8 GB card the difference between "fits" and "swaps to disk" is the
# difference between a demo and a slideshow. Fit is the one dimension where
# being wrong is catastrophic rather than merely disappointing.
#
# Speed is second: an appliance that takes 40 s to answer is judged slow in the
# room, so latency is a delivery risk, not a preference. It sits below memory
# only because slow-but-correct beats fast-and-crashing.
#
# Quality is close behind speed: the product exists to show a capable local
# model, so the registry ordering is a real quality signal. It is third because
# our mapping is a coarse proxy of that rank, not a measured capability score —
# we do not pretend to more resolution than we have. The sub-score spread is
# deliberately narrow (100/80/60/45/30) to show that coarseness.
#
# Context is last: every approved registry model serves at least 32k, so this
# dimension almost never discriminates between two candidates and real weight
# would add noise, not signal. It stays in the composite because an operator
# staging a long-document workflow needs it visible; it earns its place by being
# displayed rather than by moving scores.
SCORE_WEIGHTS = {"memory": 0.40, "speed": 0.25, "quality": 0.25, "context": 0.10}

# The task classes the workbench routes to — the lanes a reviewer will actually
# exercise on stage — so recommend() returns a primary + fallback for each
# rather than one undifferentiated ranking.
PS_TASK_CLASSES = ("code", "vision_doc", "rag_qa", "data_analysis",
                   "conversation", "reasoning")

# GPU peak memory bandwidth, GB/s, keyed by a substring of the device name.
# Used ONLY to turn detected VRAM into a rough throughput figure.
#
# Why a table and not a formula: no local API reports a card bandwidth
# (nvidia-smi exposes clocks and VRAM, not GB/s), and fetching a spec sheet
# online is precisely the network call this product forbids. So these are
# public architectural constants, matched by name, and the *matched constant is
# printed in the basis string*. A card matching nothing gets NO speed estimate
# rather than a guess.
_GPU_BANDWIDTH_GB_S = (
    (r"\bH200\b", 4800), (r"\bH100\b", 3350), (r"\bH800\b", 3350),
    (r"\bA100\b", 1555), (r"\bA30\b", 933), (r"\bA6000\b", 768),
    (r"\bL40S?\b", 864), (r"\bL4\b", 300), (r"\bT4\b", 320),
    (r"\bA10\b", 600), (r"\bV100\b", 900),
    (r"RTX\s*4090", 1008), (r"RTX\s*4080", 717), (r"RTX\s*4070", 504),
    (r"RTX\s*4060", 272), (r"RTX\s*3090", 936), (r"RTX\s*3080", 760),
    (r"RTX\s*3070", 448), (r"RTX\s*3060", 360),
    (r"RTX\s*2080", 616), (r"RTX\s*2070", 448), (r"RTX\s*2060", 336),
    (r"\bGTX\s*1660", 192), (r"\bGTX\s*1080", 360),
)

# Fraction of peak bandwidth a Q4 decode achieves at batch 1. Decode is memory
# bound, so throughput ~= effective bandwidth / weight bytes. 0.70 is a
# deliberately conservative mid-range figure: a stated constant, printed in
# every basis string, not tuned to flatter any particular card.
GPU_EFFECTIVE_FRACTION = 0.70

# CPU inference is compute-bound, not bandwidth-bound, so bandwidth/weights is
# only an upper bound. 20 GB/s is a conservative dual-channel DDR4 figure, well
# under a modern server ~100 GB/s, precisely because an optimistic CPU figure
# would invite a reviewer to try it and be disappointed.
CPU_BANDWIDTH_GB_S = 20.0
CPU_EFFECTIVE_FRACTION = 0.55

# KV cache as a fraction of weight bytes per 4k of context.
#
# DERIVED, not read: ModelEntry carries no layer count, KV-head count or head
# dimension, so the true figure is not in our data. Calibrated on 8B-class
# grouped-query models with f16 KV (Qwen3-8B: 36 layers x 8 KV heads x 128 head
# dim x 2 (K and V) x 2 bytes ~= 0.60 GB at 4k against ~5.2 GB of Q4 weights =>
# 0.115). A 14B lands nearer 0.07, so this over-estimates the big models and
# under-estimates the small ones. That direction is intentional: over-estimating
# KV makes a marginal model look worse than it is, while under-estimating it
# would confidently recommend a model that dies mid-generation. Every basis
# string says this is derived and gives the ratio used.
KV_RATIO_PER_4K = 0.12
DEFAULT_CONTEXT_TOKENS = 4096

# Speed sub-score breakpoints in tok/s. Deliberately coarse: the input is an
# estimate, so a smooth curve would imply resolution the input cannot support.
_SPEED_CURVE = ((40, 100), (20, 85), (10, 70), (5, 55), (2, 35), (1, 20))

# Air-gap state is an operator assertion, never something we probe. Discovering
# it would mean making the egress call this product forbids, and "the probe timed
# out" is not evidence a host is air-gapped — a pulled cable looks identical.
# So the operator states it and we report it back faithfully.
_OFFLINE_ENV = ("SWB_OFFLINE", "SWB_AIRGAPPED")



# --- small honest helpers ---------------------------------------------------

def _cached(key: str, producer):
    """Memoise a probe for ``_PROBE_TTL_S``.

    Not an optimisation for its own sake: the Windows fallback shells out to
    PowerShell, and a 2-second spawn on every UI poll would make the onboarding
    screen feel broken. The cache is keyed per-probe, so a transient "ollama not
    up yet" answer still re-probes after the TTL instead of sticking.
    """
    hit = _probe_cache.get(key)
    now = time.monotonic()
    if hit and now - hit[0] < _PROBE_TTL_S:
        return hit[1]
    value = producer()
    _probe_cache[key] = (now, value)
    return value


def _as_float(value):
    """Parse a probe string to float, or return ``UNAVAILABLE``.

    Returns the literal rather than 0.0 because "nvidia-smi printed something
    unparseable" and "this card has zero bandwidth" must not look the same.
    """
    try:
        return round(float(str(value).strip()), 1)
    except (TypeError, ValueError):
        return UNAVAILABLE


def _run_capture(argv: list, timeout: int = 6) -> str:
    """``_run`` from system.py, but returning stdout only, "" on failure.

    system.py's ``_run`` returns stdout-or-stderr, which is right for a health
    check and wrong for a CSV parse: a deprecation warning on stderr would then
    be read as the data. Reusing the same helper keeps one subprocess
    convention (timeout, CREATE_NO_WINDOW on Windows, never raising) in the
    codebase instead of a second, subtly different one here.
    """
    code, output = _run(argv, timeout=timeout)
    return output if code == 0 else ""


def _wmic(*args: str) -> str:
    """wmic query, or "" if wmic is not on the host.

    wmic was deprecated in Windows 10 21H1 and *removed* from Windows 11 24H2,
    so "" here is a normal outcome on a current machine, not an error. It stays
    first in the chain because when it does exist it is far faster than the
    PowerShell CIM fallback, which costs about two seconds.
    """
    exe = shutil.which("wmic")
    if not exe:
        return ""
    return _run_capture([exe, *args])


def _windows_cim() -> dict:
    """CPU name, real core count and free RAM from ONE PowerShell spawn.

    Batched deliberately. Probing these separately costs one ~2 s PowerShell
    start-up per field, which measured at 10.7 s for a full ``detect()`` on the
    development host — long enough that an onboarding screen behind an API
    response looks broken. One process emitting all four values brings it to
    roughly a third of that, and the numbers then describe the same instant
    rather than a second apart.

    Only used on Windows without wmic. On Linux both values come from a single
    /proc read; on macOS from ``sysctl``/``vm_stat``.
    """
    empty = {"name": UNAVAILABLE, "physical_cores": UNAVAILABLE,
             "free_memory_kb": UNAVAILABLE}
    exe = shutil.which("powershell") or shutil.which("pwsh")
    if not exe:
        return empty
    script = (
        "$c = Get-CimInstance Win32_Processor | Select-Object -First 1; "
        "'CPU|' + $c.Name + '|' + $c.NumberOfCores + '|' + $c.NumberOfLogicalProcessors; "
        "'RAM|' + (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory")
    out = _run_capture([exe, "-NoProfile", "-NonInteractive", "-Command", script],
                       timeout=15)
    result = dict(empty)
    for line in out.splitlines():
        parts = [p.strip() for p in line.split("|")]
        if parts[0] == "CPU" and len(parts) >= 4:
            result["name"] = parts[1] or UNAVAILABLE
            result["physical_cores"] = int(parts[2]) if parts[2].isdigit() else UNAVAILABLE
            result["logical_cores"] = int(parts[3]) if parts[3].isdigit() else result["logical_cores"]
        elif parts[0] == "RAM" and len(parts) >= 2 and parts[1].isdigit():
            result["free_memory_kb"] = int(parts[1])
    result["source"] = "PowerShell CIM (batched Win32_Processor + Win32_OperatingSystem)"
    return result




# --- CPU --------------------------------------------------------------------

def _xstate_has_avx512():
    """True/False if the OS enabled ZMM state, else ``UNAVAILABLE``.

    Why this cross-check exists: on the development host
    ``IsProcessorFeaturePresent(PF_AVX512F)`` returns True, while
    ``GetEnabledXStateFeatures`` returns 0x807 — x87, SSE and AVX only, with no
    ZMM bits. The silicon has AVX-512 but the OS has not enabled it, so software
    requiring it cannot use it. Reporting the API bit alone would publish a
    capability this host cannot execute. We therefore require *both* the
    feature bit and an enabled ZMM state, and the basis string says the two
    were combined.
    """
    if platform.system() != "Windows":
        return UNAVAILABLE
    try:
        import ctypes
        mask = ctypes.windll.kernel32.GetEnabledXStateFeatures()
    except (AttributeError, OSError, TypeError):
        return UNAVAILABLE
    # XSTATE feature bits 5/6/7 are AVX-512 opmask, ZMM_Hi256 and Hi16_ZMM.
    return bool((mask & (1 << 5)) or (mask & (1 << 6)) or (mask & (1 << 7)))


def _cpu_linux() -> dict:
    """Parse /proc/cpuinfo for model name, real core count and ISA flags."""
    info = {"name": UNAVAILABLE, "physical_cores": UNAVAILABLE,
            "logical_cores": os.cpu_count() or UNAVAILABLE,
            "flags": {f: UNAVAILABLE for f in ("avx2", "avx512", "fma", "sse4_2")}}
    try:
        text = Path("/proc/cpuinfo").read_text(encoding="utf-8", errors="replace")
    except OSError:
        return info
    cores = set()
    physical_id = None
    for line in text.splitlines():
        if ":" not in line:
            continue
        key, _, value = line.partition(":")
        key, value = key.strip(), value.strip()
        if key in ("model name", "Model") and info["name"] == UNAVAILABLE:
            info["name"] = value
        elif key == "physical id":
            physical_id = value
        elif key == "core id":
            # Record on "core id", not on "processor": cpuinfo emits processor N
            # *before* the physical id / core id that describe it, so pairing
            # them the other way round attributes each core to the previous
            # block and undercounts a multi-socket host as a single core.
            cores.add((physical_id, value))
    if cores:
        info["physical_cores"] = len(cores)
    match = re.search(r"^flags\s*:\s*(.+)$", text, re.MULTILINE)
    if match:
        present = set(match.group(1).split())
        # Kernel vintage spells it avx512f or avx_512f; accept both.
        info["flags"] = {
            "avx2": "avx2" in present,
            "avx512": bool(present & {"avx512f", "avx_512f"}),
            "fma": "fma" in present,
            "sse4_2": "sse4_2" in present,
        }
    return info



def _cpu_windows() -> dict:
    """Name, real core count and ISA flags on Windows: wmic, then CIM.

    Falls through wmic -> PowerShell CIM -> platform, and records the *source*
    of the CPU facts. The source matters: "8 cores" measured by CIM and
    "12 logical / 2" inferred are both arithmetically plausible and only one is
    a measurement. An onboarding screen that showed a guess as a measurement
    would be precisely the dishonesty this module exists to prevent.
    """
    info = {"name": UNAVAILABLE, "physical_cores": UNAVAILABLE,
            "logical_cores": os.cpu_count() or UNAVAILABLE,
            "flags": {f: UNAVAILABLE for f in ("avx2", "avx512", "fma", "sse4_2")},
            "source": UNAVAILABLE, "flags_source": UNAVAILABLE}
    out = _wmic("cpu", "get", "Name,NumberOfCores,NumberOfLogicalProcessors", "/format:csv")
    if out:
        parts = [p.strip() for p in out.splitlines()[0].split(",")]
        if len(parts) >= 4:
            info["name"] = parts[2]
            info["physical_cores"] = int(parts[0]) if parts[0].isdigit() else UNAVAILABLE
            info["logical_cores"] = int(parts[1]) if parts[1].isdigit() else info["logical_cores"]
            info["source"] = "wmic cpu get"
    if info["physical_cores"] == UNAVAILABLE:
        # wmic is absent on Win11 24H2+, so this is the live path on new hosts.
        # Batched with the free-RAM query so detect() pays one process start-up
        # rather than one per field (measured at 10.7 s unbatched).
        cim = _cached("windows_cim", _windows_cim)
        if cim.get("name") != UNAVAILABLE:
            info["name"] = cim["name"]
        info["physical_cores"] = cim.get("physical_cores", UNAVAILABLE)
        if isinstance(cim.get("logical_cores"), int):
            info["logical_cores"] = cim["logical_cores"]
        info["source"] = cim.get("source", UNAVAILABLE)
    if info["name"] == UNAVAILABLE:
        # PROCESSOR_IDENTIFIER yields the family/model/stepping string rather
        # than a marketing name ("Intel64 Family 6 Model 186 Stepping 2"). It is
        # still more honest than "unknown" and it is how the kernel identifies
        # the part, so we use it and label it as the fallback that it is.
        info["name"] = (os.environ.get("PROCESSOR_IDENTIFIER")
                        or platform.processor() or platform.machine() or UNAVAILABLE)
        info["source"] = "PROCESSOR_IDENTIFIER (raw CPUID family/model, not a marketing name)"

    # ISA flags: the only stdlib-callable source is IsProcessorFeaturePresent,
    # which as shown in _xstate_has_avx512() can be optimistic. Report it, then
    # qualify AVX-512 against the OS XSTATE mask.
    try:
        import ctypes
        pf = ctypes.windll.kernel32.IsProcessorFeaturePresent
        reported = {
            "avx2": bool(pf(38)),    # PF_AVX2_INSTRUCTIONS_AVAILABLE
            "avx512": bool(pf(40)),  # PF_AVX512F_INSTRUCTIONS_AVAILABLE
            "fma": bool(pf(39)),     # PF_FMA3_INSTRUCTIONS_AVAILABLE
            "sse4_2": bool(pf(36)),  # PF_SSE4_2_INSTRUCTIONS_AVAILABLE
        }
        zmm = _xstate_has_avx512()
        if zmm is not UNAVAILABLE:
            reported["avx512"] = reported["avx512"] and bool(zmm)
        info["flags"] = reported
        info["flags_source"] = (
            "kernel32.IsProcessorFeaturePresent"
            + (", with avx512 ANDed against the OS XSTATE ZMM bits" if zmm is not UNAVAILABLE else "")
        )
    except (AttributeError, OSError, TypeError):
        info["flags_source"] = UNAVAILABLE
    return info


def _cpu() -> dict:
    """Dispatch the CPU probe by platform; any other OS reports honestly."""
    system = platform.system()
    if system == "Linux":
        info = _cpu_linux()
        info["source"] = "/proc/cpuinfo"
        info["flags_source"] = "/proc/cpuinfo flags"
    elif system == "Windows":
        info = _cpu_windows()
    else:
        info = {"name": platform.processor() or platform.machine() or UNAVAILABLE,
                "physical_cores": UNAVAILABLE,
                "logical_cores": os.cpu_count() or UNAVAILABLE,
                "flags": {f: UNAVAILABLE for f in ("avx2", "avx512", "fma", "sse4_2")},
                "source": UNAVAILABLE, "flags_source": UNAVAILABLE}
    return info



# --- memory -----------------------------------------------------------------

def _memory() -> dict:
    """Total and available RAM, with the source of each.

    ``total_gb`` is imported from system.py rather than re-probed, so this
    module and the orchestrator own system_status() can never disagree about how
    much RAM the host has — two onboarding screens quoting two totals would be a
    support incident. system.py's ``_memory_gb`` returns total only, and its
    ctypes struct is deliberately not duplicated here: a second copy of a
    Windows struct definition is a second thing to keep in sync.

    ``available_gb`` is what actually decides whether a CPU-offloaded model
    fits, so it earns real work: /proc/meminfo MemAvailable on Linux (the
    kernel own estimate of allocatable memory, more honest than "free"),
    FreePhysicalMemory on Windows, vm_stat page buckets on macOS.
    """
    out = {"total_gb": _memory_gb(), "available_gb": UNAVAILABLE,
           "total_source": "orchestrator.system._memory_gb",
           "available_source": UNAVAILABLE}
    if not out["total_gb"]:
        # Never let a failed total masquerade as a real measurement.
        out["total_gb"] = UNAVAILABLE
        out["total_source"] = UNAVAILABLE

    system = platform.system()
    if system == "Linux":
        try:
            for line in Path("/proc/meminfo").read_text(errors="replace").splitlines():
                if line.startswith("MemAvailable:"):
                    out["available_gb"] = round(int(line.split()[1]) / 1024**2, 1)
                    out["available_source"] = "/proc/meminfo MemAvailable"
                    break
        except (OSError, IndexError, ValueError):
            pass
    elif system == "Windows":
        for line in _wmic("OS", "get", "FreePhysicalMemory", "/value").splitlines():
            if line.strip().startswith("FreePhysicalMemory="):
                out["available_gb"] = round(int(line.split("=", 1)[1]) / 1024**2, 1)
                out["available_source"] = "wmic OS FreePhysicalMemory"
        if out["available_gb"] == UNAVAILABLE:
            # Shares the batched CIM spawn with the CPU probe instead of
            # starting a second PowerShell for one number.
            cim = _cached("windows_cim", _windows_cim)
            kb = cim.get("free_memory_kb")
            if isinstance(kb, int):
                out["available_gb"] = round(kb / 1024**2, 1)
                out["available_source"] = cim.get("source", UNAVAILABLE)
    elif system == "Darwin":
        # macOS exposes no single "available" figure; vm_stat buckets are closest.
        free = inactive = speculative = 0
        for line in _run_capture(["vm_stat"]).splitlines():
            key, _, value = line.partition(":")
            value = value.strip().rstrip(".")
            if not value.isdigit():
                continue
            if key == "Pages free":
                free = int(value)
            elif key == "Pages inactive":
                inactive = int(value)
            elif key == "Pages speculative":
                speculative = int(value)
        pages = free + inactive + speculative
        if pages:
            out["available_gb"] = round(pages * 4096 / 1024**3, 1)
            out["available_source"] = "vm_stat (free + inactive + speculative pages)"
    return out


# --- disk -------------------------------------------------------------------

def _disk() -> dict:
    """Free and total space on the volume holding the repo.

    The repo root specifically, not the system drive: an operator who mounts the
    model SSD or a workbench volume at another path would otherwise be told they
    have space they do not have. ``config.REPO_ROOT`` is the same constant
    system.py reports, so the two surfaces agree.
    """
    try:
        usage = shutil.disk_usage(config.REPO_ROOT)
        return {"path": str(config.REPO_ROOT),
                "free_gb": round(usage.free / 1024**3, 1),
                "total_gb": round(usage.total / 1024**3, 1)}
    except OSError as exc:
        return {"path": str(config.REPO_ROOT), "free_gb": UNAVAILABLE,
                "total_gb": UNAVAILABLE, "error": str(exc)}



# --- GPU --------------------------------------------------------------------
# The transports themselves (local nvidia-smi, and ssh to the declared inference
# host) and the card dict schema they both emit live in system.py, which owns
# subprocess probing and the router's hot path. Only this module's own concern --
# which cards the INFERENCE path may use, and in what order -- belongs here.

def _gpu_nvidia() -> list:
    """Every NVIDIA GPU on THIS host, as a list.

    A LIST, not a single dict, because a two-card host is a real deployment (two
    8 GB cards is a common way to reach a 16 GB profile) and collapsing them to
    the first would understate the machine. All per-GPU fields come from one
    nvidia-smi call, so the numbers in a row are consistent with each other
    rather than sampled moments apart.
    """
    exe = shutil.which("nvidia-smi")
    if not exe:
        return []

    def run(args):
        return _run_capture([exe] + args)

    out = run(["--query-gpu=" + _NVIDIA_QUERY, _NVIDIA_CSV])
    if not out:
        return []
    return parse_nvidia_csv(out, _cuda_banner(run),
                            "nvidia-smi --query-gpu on the orchestrator host",
                            "orchestrator", "local")


def _gpu_apple() -> list:
    """Apple Silicon / Metal, detected from the architecture alone.

    There is no VRAM figure to report, because there is no discrete VRAM: the
    GPU shares the same physical memory as the CPU. Publishing a made-up "8 GB
    VRAM" here would be the most misleading thing this module could do, since
    every downstream fit calculation would then budget against a number that
    does not exist. So the accelerator is reported present with VRAM
    *unavailable* and the fit maths falls back to system RAM — the physically
    correct pool on that hardware.
    """
    if platform.system() != "Darwin" or platform.machine() != "arm64":
        return []
    name = "Apple Silicon (unified memory, Metal)"
    brand = _run_capture(["sysctl", "-n", "machdep.cpu.brand_string"])
    if brand:
        name = brand.strip()
    return [{"vendor": "apple", "index": "0", "name": name,
             "vram_total_gb": UNAVAILABLE, "vram_free_gb": UNAVAILABLE,
             "driver": UNAVAILABLE, "cuda": "n/a (Metal, not CUDA)",
             "host": "orchestrator", "transport": "local",
             "source": "platform.machine() == arm64 on Darwin",
             "note": ("Apple Silicon uses unified memory: there is no discrete VRAM "
                      "pool, so fit is computed against system RAM.")}]


def _gpus() -> list:
    """All accelerators available to the INFERENCE path, remote first.

    This is the list every fit decision reads, so the order and membership both
    carry meaning: when the operator declared an inference host, that host's
    cards are the ones that will load weights, and the local card -- if there is
    one -- is a fallback, not the subject of the question. Remote-first ordering
    makes the intent explicit without relying on the caller to sort.

    The local list is not dropped. A box with a local card and a pod behind it
    is a legitimate hybrid, and hiding the local card would make the report
    describe a machine the operator does not own.

    An empty list is still a legitimate, common result -- a CPU-only venue
    laptop -- and callers read it as "route every model to the CPU lane", not as
    an error. A CPU-only host is a supported deployment in this product, not a
    defect.
    """
    try:
        remote = _cached("gpus_inference", _gpu_inference)
        local = _gpus_local()
        return remote + local
    except (OSError, subprocess.SubprocessError, ValueError):
        return _gpus_local()


def _gpus_local() -> list:
    """Accelerators physically in the machine running this code."""
    try:
        return _gpu_nvidia() + _gpu_apple()
    except (OSError, subprocess.SubprocessError, ValueError):
        return []



# --- Ollama -----------------------------------------------------------------

def _ollama_name(model_id: str) -> set:
    """Every spelling ``/api/tags`` might legitimately use for one registry id.

    Ollama is inconsistent about naming: ``/api/tags`` may return
    ``qwen3:4b-instruct``, or the fully qualified
    ``registry.ollama.ai/library/qwen3:4b-instruct`` depending on version and on
    how the model was pulled. A naive equality check therefore reports "not
    pulled" for a model already on disk, and the operator is told to run a pull
    that is a no-op.

    The ``:latest`` suffix is only ever valid for an UNTAGGED name, so it is
    added only when the id carries no tag. An earlier version appended it
    unconditionally by splitting on the last colon, which turned
    ``qwen3:4b-instruct`` into the bogus ``qwen3:latest`` — a false positive
    that would have reported a 4B as staged because a *different* base model
    happened to be pulled, and would then recommended a model the operator never
    staged. Getting this wrong is worse than reporting "not pulled", because the
    failure is silent.
    """
    base = model_id.strip()
    variants = {base}
    if ":" not in base.rsplit("/", 1)[-1]:
        variants.add(base + ":latest")
    return variants | {"registry.ollama.ai/library/" + v for v in variants}


def _ollama() -> dict:
    """Probe the local Ollama daemon and report which registry ids are pulled.

    The one network call in the module, and a 2-second GET to loopback. httpx
    is already a dependency (orchestrator/llm.py uses it), so this adds no
    package to an air-gapped install that must vendor its wheels offline.

    The timeout is short on purpose. This runs inside an onboarding screen
    behind an API response, and an engine that is installed but not started
    would otherwise turn a fast page into a slow one. A 2-second connect timeout
    cannot hang the scan: httpx raises ConnectError or ReadTimeout and both are
    handled by returning a "not reachable" answer that names the exception.
    """
    result = {"reachable": False, "base": config.OLLAMA_BASE,
              "models_pulled": [], "registry_pulled": [],
              "detail": UNAVAILABLE, "source": UNAVAILABLE,
              "engine_host": (config.INFERENCE_SSH or "this host")}
    try:
        import httpx
    except ImportError:
        result["detail"] = "httpx is not installed; cannot probe the local engine"
        return result
    try:
        response = httpx.get(config.OLLAMA_BASE + "/api/tags", timeout=2.0)
        response.raise_for_status()
        names = [m.get("name", "") for m in response.json().get("models", [])]
    except Exception as exc:  # noqa: BLE001 - any failure means "not reachable"
        # Deliberately broad: httpx raises from a family of types (ConnectError,
        # ReadTimeout, RemoteProtocolError) and JSONDecodeError from the body,
        # and the only correct response to all of them is the same — the engine
        # is not serving. Naming the exception keeps the failure debuggable.
        result["detail"] = exc.__class__.__name__ + ": " + str(exc)[:160]
        return result
    result["reachable"] = True
    result["models_pulled"] = sorted(n for n in names if n)
    # "loopback only" was true when this module could only see a local daemon.
    # It stopped being true the moment an operator pointed OLLAMA_BASE at a
    # tunnel to a pod, and a source string that understates where the model list
    # came from is precisely what this module exists to prevent -- it is read
    # aloud as provenance in the evidence pack.
    if (config.INFERENCE_SSH or "").strip():
        result["source"] = ("GET " + config.OLLAMA_BASE + "/api/tags (loopback tunnel "
                            "to the engine on " + config.INFERENCE_SSH + ")")
        result["engine_host"] = config.INFERENCE_SSH
    else:
        result["source"] = "GET " + config.OLLAMA_BASE + "/api/tags (loopback only)"
        result["engine_host"] = "this host"
    try:
        entries = Registry.load(config.REGISTRY_PATH).all_entries
    except Exception as exc:  # noqa: BLE001
        result["detail"] = ("engine is up, but the registry could not be read to match "
                            "pulled models (" + exc.__class__.__name__ + ")")
        return result
    present = set(names)
    result["registry_pulled"] = sorted(
        e.id for e in entries if _ollama_name(e.id) & present)
    return result



# --- detect -----------------------------------------------------------------

def _network_access() -> str:
    """Describe this module's own outbound paths, truthfully and specifically.

    Composed rather than hardcoded because the honest answer changed shape: with
    no inference host declared it is the old loopback-only sentence, and with one
    declared it has to name the ssh call. A hardcoded string would have gone on
    asserting "no egress" while the module shelled out to a datacenter, which is
    the precise failure mode an evidence pack must not contain.
    """
    base = ("Ollama /api/tags at " + config.OLLAMA_BASE
            + " (loopback, or a tunnel the operator opened)")
    if (config.INFERENCE_SSH or "").strip():
        return base + "; one ssh call running nvidia-smi on " + config.INFERENCE_SSH
    return base + "; no other outbound call, no catalogue, no telemetry"


def detect(registry=None, probe_engine: bool = True) -> dict:
    """Full local hardware picture. No network, no catalogue, never raises.

    Returns ``cpu``, ``memory``, ``gpu`` (always a LIST), ``gpu_summary``,
    ``disk``, ``ollama`` and ``registry_match``. Every leaf is either a real
    measured value or the string ``"unavailable"``; there is no third state in
    which a probe failed and a number appeared anyway.

    ``gpu_summary`` exists because "is this a GPU box?" is the one question the
    router asks on every request, and making each caller re-derive it from the
    list is how a CPU host comes to believe it owns a card. It carries the
    largest detected VRAM plus the lane decision and the reason behind it.

    ``probe_engine=False`` skips the loopback Ollama call for hot paths that
    only need the hardware shape.
    """
    reg = registry
    if reg is None:
        try:
            reg = Registry.load(config.REGISTRY_PATH)
        except Exception:  # noqa: BLE001 - a bad registry must not break detect
            reg = None

    cpu = _cached("cpu", _cpu)
    memory = _cached("memory", _memory)
    gpus = _cached("gpus", _gpus)
    disk = _cached("disk", _disk)
    if probe_engine:
        ollama = _cached("ollama", _ollama)
    else:
        ollama = {"reachable": False, "base": config.OLLAMA_BASE,
                  "models_pulled": [], "registry_pulled": [],
                  "detail": "not probed (probe_engine=False)", "source": UNAVAILABLE}

    best_vram, best_card = 0.0, None
    for card in gpus:
        vram = card.get("vram_total_gb")
        if isinstance(vram, (int, float)) and not isinstance(vram, bool) and vram > best_vram:
            # Strict >, and _gpus() is remote-first, so a tie goes to the
            # declared inference host. Choosing the local card because it
            # happened to be listed first would reintroduce exactly the bug
            # this ordering exists to prevent.
            best_vram, best_card = float(vram), card

    # The LANE is the router's decision, not this module's, so it is read from
    # the same function the router reads. Deriving it here from a local probe
    # is what produced a scan that said "cpu" above a router that was already
    # serving GPU models: two surfaces, two answers, one of them wrong.
    #
    # ``physical`` stays measurement-only and carries no policy, so an operator
    # comparing this report against nvidia-smi on either machine still has the
    # raw facts. ``effective`` carries the policy and names its source, so an
    # override is never mistaken for a probe result.
    effective = detected_profile()
    lane = effective["profile"]

    if best_card is not None:
        where = best_card.get("host") or "unknown"
        where_phrase = ("on the declared inference host" if where == "inference"
                        else "on the orchestrator host")
        reason = (best_card["name"] + " reports " + str(best_vram) + " GB VRAM "
                  + where_phrase + " (driver " + str(best_card.get("driver"))
                  + ", CUDA " + str(best_card.get("cuda")) + "); the compute lane is '"
                  + lane + "' because " + effective["reason"])
    elif gpus:
        # Apple Silicon, or a card that exists but reports no discrete VRAM.
        lane_probe = "metal" if gpus[0].get("vendor") == "apple" else "cpu"
        reason = (gpus[0].get("note")
                  or "accelerator present but no discrete VRAM pool reported")
        if effective["source"] == "operator override":
            reason += ("; lane is '" + lane + "' by operator override, not by the "
                       + lane_probe + " this probe alone would imply")
    else:
        detail = gpu_inference_error()
        lane_probe = "cpu"
        reason = ("no NVIDIA GPU and no Apple Silicon detected on the orchestrator "
                  "host" + (", and " + detail if detail else ""))
        if effective["source"] == "operator override":
            reason += ("; lane is '" + lane + "' by operator override even though no "
                       "card was measured anywhere")

    physical = {
        "count": len(gpus),
        "cards": [{"name": c.get("name"), "host": c.get("host"),
                   "vram_total_gb": c.get("vram_total_gb"),
                   "source": c.get("source")} for c in gpus],
        "inference_host": (config.INFERENCE_SSH if config.INFERENCE_SSH
                           else "this host (no SWB_INFERENCE_SSH set)"),
        "inference_probe": ("ok" if best_card is not None and
                            (best_card.get("host") == "inference")
                            else (gpu_inference_error() or "not attempted")),
    }

    pulled = set(ollama.get("registry_pulled") or [])
    match = {
        "registry_read": reg is not None,
        "registry_path": str(config.REGISTRY_PATH),
        "models_in_registry": len(reg.all_entries) if reg else UNAVAILABLE,
        "models_approved": len(reg.entries) if reg else UNAVAILABLE,
        "pulled": sorted(pulled),
        "not_pulled": (sorted({e.id for e in reg.all_entries} - pulled)
                       if reg else UNAVAILABLE),
        "engine_reachable": bool(ollama.get("reachable")),
    }
    return {
        "detected_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "host": {"platform": platform.system(), "release": platform.release(),
                 "machine": platform.machine(), "python": platform.python_version(),
                 "node": platform.node()},
        # Stated in the payload, not only the docstring: this dict is what an
        # operator screenshots into a PSU evidence pack. The old wording
        # ("loopback only") became false the moment an operator pointed the
        # engine at a pod, and a false network claim in an evidence pack is
        # worse than no claim at all.
        "network_access": _network_access(),
        "cpu": cpu,
        "memory": memory,
        "gpu": gpus,
        "gpu_summary": {"count": len(gpus), "present": bool(gpus),
                        "max_vram_gb": best_vram if best_card else 0.0,
                        "lane": lane, "reason": reason,
                        "best_card": best_card or UNAVAILABLE,
                        "best_card_host": ((best_card or {}).get("host")
                                           if best_card else UNAVAILABLE),
                        "physical": physical,
                        "effective": {"profile": effective["profile"],
                                      "label": effective["label"],
                                      "source": effective["source"],
                                      "reason": effective["reason"],
                                      "vram_gb": effective["vram_gb"]}},
        "disk": disk,
        "ollama": ollama,
        "registry_match": match,
        "limitations": [
            "Every fit and speed figure here is an estimate computed from detected "
            "memory. None of it is a measured tokens/second benchmark.",
            "GPU bandwidth constants are matched from the device NAME by substring; an "
            "unrecognised card gets no speed estimate rather than a guessed one.",
            "Physical core count and free RAM come from local OS probes; wmic was "
            "removed in Windows 11 24H2, so the PowerShell CIM fallback is used.",
            "Nothing here proves a model would actually run: driver compatibility, "
            "Ollama build flags and thermal throttling are only observable on a run.",
        ],
    }



# --- score ------------------------------------------------------------------

def _entry_context(entry: ModelEntry) -> int:
    """``ModelEntry.context`` when the registry states one, else 0.

    ``context`` defaults to 0 in the dataclass, which means "not stated" rather
    than "a model with no context". Treating 0 as a real context length would
    make every unstated model look free, so the caller substitutes
    ``DEFAULT_CONTEXT_TOKENS`` and says in the basis that it substituted.
    """
    value = getattr(entry, "context", 0)
    return int(value) if isinstance(value, int) and not isinstance(value, bool) and value > 0 else 0


def _kv_cache_gb(weights_gb: float, context_tokens: int) -> tuple:
    """Estimate the KV cache, and return the sentence justifying it.

    DERIVED, not measured: ModelEntry stores no layer count, KV-head count or
    head dimension, so the exact figure does not exist in our data. We use
    ``KV_RATIO_PER_4K`` (0.12) of the weight size per 4k tokens of context,
    calibrated on 8B-class grouped-query models in f16 KV.

    Two things are worth stating about the constant. First, it errs in the safe
    direction: it over-estimates KV for a 14B (nearer 0.07) and under-estimates
    it for a 1B, so a marginal model tends to look slightly worse than it is
    rather than better. Second, a quantised KV cache (the usual production
    choice) would roughly halve it, and we deliberately do not assume that: a
    model configured for f16 KV is common enough that assuming q8 would let us
    recommend something that dies at a long context.

    Returns ``(gb, basis)``; the basis names the ratio and the context used, so
    a reader can recompute the number by hand.
    """
    if not weights_gb:
        return 0.0, ("registry vram_gb is 0, so this checkpoint is registered as "
                     "CPU-resident and no KV cache is budgeted against VRAM")
    ctx = context_tokens or DEFAULT_CONTEXT_TOKENS
    gb = round(weights_gb * KV_RATIO_PER_4K * (ctx / 4096.0), 2)
    return gb, ("derived: " + str(weights_gb) + " GB weights x " + str(KV_RATIO_PER_4K)
                + " KV ratio x (" + str(ctx) + "/4096 ctx) = " + str(gb)
                + " GB. ModelEntry stores no layer/head config, so this is the 8B-class "
                  "f16-KV rule of thumb, not a measured allocation; assumes f16 KV "
                  "(q8 would halve it)")


def _bandwidth(name: str) -> tuple:
    """Match a GPU name to a peak bandwidth constant, or report the miss.

    Returns ``(gb_per_s, basis)``. A miss returns ``None`` for the bandwidth,
    which propagates to a ``None`` speed: an unrecognised card gets no tok/s
    figure at all. Publishing a default bandwidth for an unknown card would be
    the worst outcome available here, because the number would look measured and
    the whole point of this module is that it never does.
    """
    for pattern, gb_s in _GPU_BANDWIDTH_GB_S:
        if re.search(pattern, name or "", re.IGNORECASE):
            return float(gb_s), ("assumes " + str(gb_s) + " GB/s peak for '" + str(name)
                                 + "' (public spec constant matched by name, not probed)")
    return None, ("no bandwidth constant matches GPU '" + str(name) + "'. Refusing to "
                  "guess: no local API reports VRAM bandwidth, and a made-up figure "
                  "would look measured. Add the card to _GPU_BANDWIDTH_GB_S")


def _speed_score(tok_s) -> int:
    """Map tok/s onto 0-100 through a coarse ladder.

    Coarse on purpose: the input is an estimate built from two constants, so a
    smooth curve would advertise precision the input does not have.
    """
    if tok_s is None:
        return 0
    for threshold, value in _SPEED_CURVE:
        if tok_s >= threshold:
            return value
    return 10



def score(entry: ModelEntry, hw: dict) -> dict:
    """Score ONE registry entry against detected hardware, with its arithmetic.

    Returns a ``verdict`` plus the four dimensions (``memory``, ``speed``,
    ``quality``, ``context``), each shipping the numbers it was computed from
    and a ``basis`` sentence naming its assumption. A reader who disagrees with
    the verdict can find the exact input they disagree with — that is the
    design goal, borrowed from ``llmfit info`` and reimplemented against our own
    registry.

    Verdict values, in the order recommend() prefers them:

    ``not_approved``    status is not ``approved`` (or ``enabled: false``), so
                        the entry is not eligible for a run at all. Checked
                        FIRST, before hardware, because such a model is
                        ineligible on every machine and its fit numbers would be
                        a distraction rather than information.
    ``wrong_device``    ``devices`` names nothing this host can run. Preferred
                        over ``will_not_fit`` because adding RAM will not fix a
                        CPU-only entry in a GPU-only lane: the operator needs a
                        different model, not a bigger host.
    ``will_not_fit``    weights plus KV exceed what is free.
    ``fits_with_swap``  it fits, but only after evicting something else or
                        spilling to system RAM. Usable, honestly labelled.
    ``recommended``     fits with headroom.

    ``missing_reason`` is the operator-facing sentence for any verdict that is
    not ``recommended`` (None when the model is simply ready) and is the string
    an onboarding UI should show beneath the row.
    """
    devices = list(getattr(entry, "devices", []) or [])
    approved = bool(getattr(entry, "approved", False))
    vram = float(getattr(entry, "vram_gb", 0) or 0)
    ctx = _entry_context(entry)
    ctx_used = ctx or DEFAULT_CONTEXT_TOKENS
    ctx_stated = bool(ctx)

    memory_info = hw.get("memory") or {}
    ram_total = memory_info.get("total_gb", UNAVAILABLE)
    ram_free = memory_info.get("available_gb", UNAVAILABLE)
    best = hw.get("gpu_summary") or {}
    vram_total = best.get("max_vram_gb") or 0.0
    card = best.get("best_card")
    card = card if isinstance(card, dict) else None

    # Capacity is TOTAL VRAM; free VRAM is an observation, not the budget.
    #
    # This used to budget against nvidia-smi memory.free, which is right for a
    # pinned process and wrong for Ollama: the engine holds idle models resident
    # until keep_alive expires and then unloads them to make room. So "free right
    # now" measures the engine's cache policy, not the hardware's capacity. On a
    # pod kept deliberately warm -- seven models resident to avoid a cold load on
    # every request -- free VRAM reads ~1 GB of 95.6 GB, and budgeting against it
    # declared every GPU model will_not_fit on a card that could hold all of them
    # at once. The scan was reporting a scheduling detail as a hardware limit.
    #
    # Free is still read and still reported, because "the card is 90% occupied"
    # is worth an operator knowing. It is labelled as an observation so nobody
    # budgets against it by accident.
    vram_budget = float(vram_total or 0.0)
    vram_free, vram_free_src = 0.0, "no GPU detected"
    if card and card.get("vram_free_gb") not in (None, UNAVAILABLE):
        vram_free, vram_free_src = float(card["vram_free_gb"]), "nvidia-smi memory.free"
    elif vram_total:
        vram_free = float(vram_total)
        vram_free_src = "total VRAM (free not reported by this driver)"

    card_host = (card.get("host") if card else None) or "orchestrator"
    remote_pool = (card_host == "inference")

    kv_gb, kv_basis = _kv_cache_gb(vram, ctx_used)
    needed = round(vram + kv_gb, 2)

    gpu_runnable = bool(vram_total) and "gpu" in devices
    cpu_runnable = "cpu" in devices
    missing_reason = None
    if not approved:
        verdict = "not_approved"
        missing_reason = ("status is '" + str(getattr(entry, "status", UNAVAILABLE))
                          + "', enabled=" + str(getattr(entry, "enabled", True))
                          + "; only approved entries may run")
    elif not gpu_runnable and not cpu_runnable:
        verdict = "wrong_device"
        missing_reason = ("registry devices are " + str(devices or ["(none)"])
                          + " and this host can run neither")
    elif gpu_runnable:
        # Thresholds match system.py budget convention (0.75 comfortable, 1.0
        # swap) so the two surfaces cannot disagree about the same host.
        verdict = ("recommended" if needed <= vram_budget * 0.75 else
                   "fits_with_swap" if needed <= vram_budget else "will_not_fit")
        card_name = (card.get("name", "this GPU") if card else "this GPU")
        if verdict == "will_not_fit":
            missing_reason = (str(needed) + " GB of weights+KV exceeds the "
                              + str(vram_budget) + " GB of VRAM on " + card_name)
        elif verdict == "fits_with_swap":
            missing_reason = (str(needed) + " GB fits the " + str(vram_budget)
                              + " GB of VRAM on " + card_name
                              + " but leaves under 25% headroom; expect a model swap")
    elif isinstance(ram_total, (int, float)) and not isinstance(ram_total, bool) and ram_total:
        verdict = ("recommended" if needed <= ram_total * 0.75 else
                   "fits_with_swap" if needed <= ram_total else "will_not_fit")
        if verdict == "will_not_fit":
            missing_reason = (str(needed) + " GB of weights+KV exceeds the " + str(ram_total)
                              + " GB system RAM budget on this CPU-only host")
        elif verdict == "fits_with_swap":
            missing_reason = (str(needed) + " GB fits " + str(ram_total)
                              + " GB RAM but leaves little headroom; expect swapping to disk")
    else:
        verdict = "will_not_fit"
        missing_reason = ("system RAM total is unavailable, so a CPU fit cannot be "
                          "confirmed; refusing to assume it fits")


    quant = getattr(entry, "quant", "") or "unquantised"
    pool_note = ""
    if remote_pool:
        pool_note = (" Capacity budget is TOTAL VRAM on the remote inference host: "
                     "its Ollama evicts idle models on keep_alive, so the resident "
                     "set is a cache, not an allocation. Observed free VRAM right "
                     "now is " + str(vram_free) + " GB (" + vram_free_src + ").")
    memory_block = {
        "weights_gb": vram,
        "kv_cache_gb": kv_gb,
        "required_gb": needed,
        "vram_free_gb": vram_free,
        "vram_total_gb": vram_total or UNAVAILABLE,
        "vram_budget_gb": vram_budget or UNAVAILABLE,
        "vram_free_is_observation": True,
        "ram_free_gb": ram_free,
        "ram_total_gb": ram_total,
        "lane": "gpu" if gpu_runnable else "cpu",
        "basis": ("weights " + str(vram) + " GB (registry vram_gb = the " + quant
                  + " on-disk size the LOCK manifest verified) + KV " + str(kv_gb)
                  + " GB [" + kv_basis + "]. Budgeted against " + str(vram_budget)
                  + " GB of VRAM on the " + card_host + " host"
                  + pool_note
                  + ((" and " + str(ram_free) + " GB free of " + str(ram_total)
                      + " GB RAM (" + str(memory_info.get("available_source", UNAVAILABLE)) + ")")
                     if ram_free != UNAVAILABLE else "")
                  + ". ESTIMATE from detected memory, not a measured load test."),
    }
    # Memory sub-score: headroom driven, and 0 for anything that cannot run at
    # all, so a "will_not_fit" row can never out-score a runnable one.
    if verdict in ("not_approved", "wrong_device", "will_not_fit"):
        mem_score = 0
    elif vram == 0:
        mem_score = 100
    else:
        reference = vram_budget if gpu_runnable else (ram_total or vram_budget)
        headroom = ((reference - needed) / reference) if reference else 0.0
        mem_score = max(20, min(100, round(60 + headroom * 40)))

    # --- speed -------------------------------------------------------------
    tok_s, speed_why = None, ""
    if vram == 0:
        speed_why = ("registry vram_gb is 0: this checkpoint is an embedder with no "
                     "generative decode, so tokens/second does not apply")
    elif gpu_runnable and card:
        bandwidth, why = _bandwidth(card.get("name", ""))
        if bandwidth is None:
            speed_why = why
        else:
            tok_s = round(bandwidth * GPU_EFFECTIVE_FRACTION / vram, 1)
            speed_why = (why + "; at " + str(int(GPU_EFFECTIVE_FRACTION * 100))
                         + "% effective of peak over " + str(vram)
                         + " GB of quantised weights => " + str(tok_s)
                         + " tok/s. ESTIMATE from detected memory, NOT a measured benchmark")
    elif cpu_runnable:
        # CPU decode is compute-bound, so this is an upper bound by construction.
        tok_s = round(CPU_BANDWIDTH_GB_S * CPU_EFFECTIVE_FRACTION / vram, 1)
        speed_why = ("assumes " + str(CPU_BANDWIDTH_GB_S) + " GB/s of system memory "
                     "bandwidth at " + str(int(CPU_EFFECTIVE_FRACTION * 100))
                     + "% effective over " + str(vram) + " GB of weights => ~" + str(tok_s)
                     + " tok/s UPPER BOUND. CPU inference is compute-bound, so this "
                       "overstates real speed. ESTIMATE from detected memory, NOT a "
                       "measured benchmark")
    speed_block = {"tok_s": tok_s, "score": _speed_score(tok_s), "basis": speed_why}

    # --- quality -----------------------------------------------------------
    # Registry rank as a coarse capability proxy. The mapping is deliberately
    # coarse: rank is an ordering the team assigned, not a benchmark result, and
    # we do not manufacture resolution we do not have.
    rank = int(getattr(entry, "rank", 5) or 5)
    tier = "reference" if rank == 1 else "strong" if rank == 2 else "workhorse"
    q_score = 100 if rank == 1 else 80 if rank == 2 else 60 if rank == 3 else 45 if rank == 4 else 30
    quality_block = {
        "tier": tier, "score": q_score, "rank": rank,
        "basis": ("registry rank " + str(rank) + " mapped to '" + tier + "'. This is a "
                  "COARSE PROXY: rank is the team ordering within a capability, not a "
                  "measured quality score, so a one-rank difference carries no meaning"),
    }

    # --- context -----------------------------------------------------------
    # vram_gb 0 means CPU-resident, so its context competes for RAM, not VRAM.
    pool = vram_free if gpu_runnable else (ram_free if ram_free != UNAVAILABLE else ram_total)
    pool_label = "free VRAM" if gpu_runnable else "free RAM"
    if not ctx_stated:
        ctx_fits = None
        ctx_why = ("ModelEntry.context is 0 (not stated in models/registry.yaml), so the "
                   "KV estimate assumed the " + str(DEFAULT_CONTEXT_TOKENS)
                   + "-token default. Add a `context:` value to make this real")
    else:
        remaining = (pool - vram) if isinstance(pool, (int, float)) and not isinstance(pool, bool) else UNAVAILABLE
        ctx_fits = bool(remaining != UNAVAILABLE and remaining >= kv_gb)
        ctx_why = (str(ctx) + " tokens against a " + pool_label + " pool of "
                   + str(remaining if remaining != UNAVAILABLE else UNAVAILABLE)
                   + " GB after weights, versus a " + str(kv_gb) + " GB KV estimate ("
                   + str(KV_RATIO_PER_4K) + " of weights per 4k, derived — ModelEntry has "
                   "no layer/head config)")
    context_block = {"tokens": ctx if ctx_stated else UNAVAILABLE,
                     "assumed_tokens": ctx_used, "kv_cache_gb": kv_gb,
                     "fits": ctx_fits,
                     "score": 50 if ctx_fits is None else (100 if ctx_fits else 20),
                     "basis": ctx_why}


    # --- composite ---------------------------------------------------------
    # A verdict that cannot run is forced to 0 regardless of its dimension
    # scores, so a 14B that is ineligible never outranks a 4B that works.
    # ``fits_with_swap`` is the deliberate exception: it IS runnable, merely
    # tight, and its memory sub-score is already penalised for missing headroom.
    if verdict in ("not_approved", "wrong_device", "will_not_fit"):
        overall = 0.0
    else:
        parts = {"memory": mem_score, "speed": speed_block["score"],
                 "quality": q_score, "context": context_block["score"]}
        overall = round(sum(SCORE_WEIGHTS[k] * v for k, v in parts.items()), 1)

    pulled_ids = set((hw.get("registry_match") or {}).get("pulled") or [])
    return {
        "id": entry.id,
        "verdict": verdict,
        "overall": overall,
        "weights": dict(SCORE_WEIGHTS),
        "scores": {"memory": mem_score, "speed": speed_block["score"],
                   "quality": q_score, "context": context_block["score"]},
        "memory": memory_block,
        "speed": speed_block,
        "quality": quality_block,
        "context": context_block,
        "license": getattr(entry, "license", "") or UNAVAILABLE,
        "devices": devices,
        "vram_gb": vram,
        "capabilities": list(getattr(entry, "capabilities", []) or []),
        "quant": getattr(entry, "quant", "") or UNAVAILABLE,
        "pulled": entry.id in pulled_ids,
        "missing_reason": missing_reason,
    }


# --- recommend --------------------------------------------------------------

def _capability_for(task_class: str) -> tuple:
    """Map a PS task class to the registry capability it needs.

    Reuses ``registry.TASK_CAPABILITY`` so this hardware view can never route a
    task to a different lane than the live router does. Two names in the brief
    are capability tags rather than task classes (``reasoning``, ``general``),
    so they are resolved explicitly instead of silently defaulting — an
    unrecognised class is reported as such rather than quietly landing on the
    general lane.
    """
    if task_class in TASK_CAPABILITY:
        return TASK_CAPABILITY[task_class], False
    if task_class in ("reasoning", "calculation", "draft_deliverable"):
        return "reasoning", False
    if task_class == "general":
        return "general", False
    return "general", True



def recommend(hw: dict, entries, task_classes=None) -> dict:
    """Rank the whole registry and pick a primary + fallback per task class.

    Two hard rules govern selection, both taken from the router own policy in
    registry.py rather than invented here:

    1. ``entry.devices`` is honoured against the detected profile. A
       ``devices: [gpu]`` entry is never recommended on a CPU-only host even
       when it would technically fit in system RAM — Ollama would run it, badly,
       and a reviewer would time it.
    2. A model that ``will_not_fit`` is never recommended. Candidates are
       filtered to ``recommended`` and ``fits_with_swap`` only. A swap verdict is
       allowed as a PRIMARY because it is genuinely runnable, and it is named in
       the ``why`` string so the degradation is visible rather than implied.

    ``rows`` holds every scored row sorted best-first, including the rejected
    ones. Showing an operator why the 14B was not chosen is more useful than
    hiding it: the absence of a model is a finding, not a detail.

    ``limitations`` repeats the module-level caveats plus anything specific to
    this host (no GPU, no engine, an unreadable registry).
    """
    classes = list(task_classes) if task_classes else list(PS_TASK_CLASSES)
    rows = [score(entry, hw) for entry in entries]
    order = {"recommended": 0, "fits_with_swap": 1, "will_not_fit": 2,
             "wrong_device": 3, "not_approved": 4}
    rows.sort(key=lambda r: (order.get(r["verdict"], 9), -(r["overall"] or 0),
                             r["vram_gb"], r["id"]))

    lanes = {}
    for task_class in classes:
        cap, guessed = _capability_for(task_class)
        chain = (cap,) + tuple(CAPABILITY_FALLBACK.get(cap, ()))
        runnable = [r for r in rows if r["verdict"] in ("recommended", "fits_with_swap")]
        chosen_cap, primary, fallback, notes = None, None, None, []
        for candidate_cap in chain:
            pool = [r for r in runnable if candidate_cap in r["capabilities"]]
            if not pool:
                continue
            chosen_cap = candidate_cap
            primary = pool[0]
            fallback = pool[1] if len(pool) > 1 else None
            if candidate_cap != cap:
                notes.append("no runnable model advertises '" + cap + "', so the '"
                             + candidate_cap + "' lane served this task")
            break
        if primary is None:
            lanes[task_class] = {
                "primary": None, "fallback": None,
                "why": ("task '" + task_class + "' -> capability '" + cap + "': no approved "
                        "model on this host both advertises the capability and fits. "
                        + ("capability is not a known task class" if guessed else
                           "check the verdict column for why each candidate was rejected"))}
            continue
        lane = primary["memory"]["lane"]
        # Quote the pool this lane actually competes for. Printing the VRAM
        # figure while naming RAM is worse than printing nothing: on a CPU-only
        # host vram_free is 0.0, so the sentence read "needs 3.4 GB against
        # 0.0 GB free RAM" — a number that looks like a contradiction. The
        # verdict itself was correct; only the summary of it was wrong.
        if lane == "gpu":
            pool_word, pool_value = "VRAM", primary["memory"]["vram_free_gb"]
        else:
            pool_word = "RAM"
            pool_value = (primary["memory"]["ram_total_gb"]
                          if primary["memory"]["ram_total_gb"] != UNAVAILABLE
                          else primary["memory"]["ram_free_gb"])
        why = ("task '" + task_class + "' -> capability '" + chosen_cap + "' on the "
               + lane + " lane; " + primary["id"] + " (" + str(primary["vram_gb"]) + " GB "
               + primary["quant"] + ", rank " + str(primary["quality"]["rank"]) + ", "
               + primary["verdict"] + ", overall " + str(primary["overall"])
               + "/100) needs " + str(primary["memory"]["required_gb"]) + " GB against "
               + str(pool_value) + " GB of " + pool_word
               + (" (total, the CPU lane budgets against system RAM)"
                  if lane == "cpu" else " free"))
        if primary["verdict"] == "fits_with_swap":
            why += "; tight fit, expect a model swap or disk spill"
        if fallback:
            why += ("; fallback " + fallback["id"] + " (" + str(fallback["vram_gb"])
                    + " GB, " + fallback["verdict"] + ")")
        else:
            why += "; no second approved model fits this lane, so there is no fallback"
        if not primary["pulled"]:
            why += ("; NOT staged on this host yet — `ollama pull` (or the offline "
                    "bundle) is required before use")
        why += "".join("; " + n for n in notes)
        lanes[task_class] = {"primary": primary["id"],
                             "fallback": fallback["id"] if fallback else None,
                             "why": why}

    limitations = list(hw.get("limitations") or [])
    if not (hw.get("gpu") or []):
        limitations.append("No GPU was detected, so every lane here is CPU-only; the "
                           "tokens/second figures are upper bounds, not predictions.")
    if not (hw.get("ollama") or {}).get("reachable"):
        limitations.append("The local Ollama engine is not reachable, so no model is "
                           "reported as pulled. Stage weights from the offline bundle "
                           "before the demo; `ollama pull` needs egress this host may "
                           "not have.")
    return {"hardware": hw, "weights": dict(SCORE_WEIGHTS), "lanes": lanes,
            "rows": rows, "task_classes": classes, "limitations": limitations}



# --- install plan -----------------------------------------------------------

def _air_gapped():
    """Read the operator air-gap assertion, or ``UNAVAILABLE`` if unset.

    Deliberately NOT probed. Establishing egress state would mean making the
    outbound call this product forbids, and "the probe timed out" is not proof a
    host is air-gapped — an unplugged cable and a blocked port look identical
    from inside. So the operator asserts it (``SWB_OFFLINE=1``) and we report
    that back. With nothing set we return ``UNAVAILABLE`` and every plan row
    says so, because "I do not know whether this host can download" is the
    honest state, and this deployment is air-gapped by design anyway.
    """
    for name in _OFFLINE_ENV:
        raw = os.getenv(name)
        if raw is not None and raw.strip():
            value = raw.strip().lower()
            if value in ("1", "true", "yes", "on"):
                return True
            if value in ("0", "false", "no", "off"):
                return False
    return UNAVAILABLE


def install_plan(model_ids, hw: dict, registry=None) -> list:
    """One row per model id: the exact command, the size, and how to stage it.

    The product constraint that shapes this function: **never tell an operator a
    model will download automatically if the host is air-gapped.** This
    deployment is installed with zero internet by design (see
    docker/offline-bundle.md), so a plan saying "run ollama pull and it will
    fetch" is a plan that fails in the room.

    ``stageable_offline`` is therefore True in exactly two cases, and ``note``
    says which:

    * the model is ALREADY in the local engine — nothing to fetch at all; or
    * the deployment is declared air-gapped — it must be staged from the
      offline bundle (a tar of ~/.ollama, or ``ollama create`` from a GGUF for the
      checkpoints with no official tag), and the pull command is recorded only
      so the operator has the exact string for a connected staging host.

    When the air-gap state is merely *unknown* the row is deliberately NOT
    marked stageable, and the note says to assume the pull will fail. Assuming
    the friendly case is how an air-gapped demo breaks at the worst moment.

    ``size_gb`` is the registry ``vram_gb``, the on-disk Q4 size the LOCK
    manifest verified. ``size_basis`` says so, because an operator comparing
    this against ``ollama list`` (which reports actual bytes, a slightly
    different number) should know why they differ rather than assume one is
    wrong.
    """
    reg = registry
    if reg is None:
        try:
            reg = Registry.load(config.REGISTRY_PATH)
        except Exception:  # noqa: BLE001
            reg = None
    by_id = {e.id: e for e in reg.all_entries} if reg else {}
    pulled = set((hw.get("registry_match") or {}).get("pulled") or [])
    air_gap = _air_gapped()
    reachable = bool((hw.get("ollama") or {}).get("reachable"))
    have_gpu = bool((hw.get("gpu_summary") or {}).get("max_vram_gb"))

    rows = []
    for model_id in model_ids:
        entry = by_id.get(model_id)
        if entry is not None:
            size = getattr(entry, "vram_gb", None)
            devices = list(getattr(entry, "devices", []) or [])
            lane = "gpu" if ("gpu" in devices and have_gpu) else (
                "cpu" if "cpu" in devices else UNAVAILABLE)
        else:
            size, devices, lane = None, [], UNAVAILABLE
        # Emitted even for an unknown id: that is usually a typo or a model not
        # yet in the registry, and the operator needs the exact string either way.
        command = "ollama pull " + str(model_id)

        if model_id in pulled:
            stageable = True
            note = ("already present in the local Ollama engine — nothing to download, "
                    "it can run now")
        elif entry is None:
            # Unknown id: nothing is staged and no bundle contains it, so this is
            # NOT stageable however the air gap is configured. Calling it
            # stageable would promise a restore from a bundle that does not
            # have the weights in it — the exact false assurance this plan
            # exists to prevent.
            stageable = False
            note = ("this id is not in models/registry.yaml, so it is in no offline "
                    "bundle and its size is unknown. Add it to the registry and stage "
                    "it before the demo; the pull command above is what would fetch it "
                    "on a connected host")
        elif air_gap is True:
            stageable = True
            note = ("deployment is declared air-gapped (SWB_OFFLINE=1): `ollama pull` "
                    "will NOT work here. Stage the weights from the offline bundle "
                    "(docker/offline-bundle.md) on a connected staging host, tar "
                    "~/.ollama, and restore it on this box; the pull command above is "
                    "for the staging host only")
        elif air_gap is False:
            stageable = False
            note = ("operator declared this host NOT air-gapped (SWB_OFFLINE=0), so the "
                    "pull above is expected to fetch over the network. If that is wrong, "
                    "stage from the offline bundle instead")
        else:
            stageable = False
            note = ("air-gap state is unknown (set SWB_OFFLINE=1 to declare it). This "
                    "deployment is air-gapped by design, so assume the pull WILL FAIL "
                    "and stage from the offline bundle. Local Ollama is "
                    + ("reachable" if reachable else "not reachable") + " right now")
        if entry is None:
            note += ("; this id is not in models/registry.yaml, so size and lane are "
                     "unknown — verify before staging")
        rows.append({
            "id": model_id,
            "vram_gb": size if size is not None else UNAVAILABLE,
            "device": lane,
            "command": command,
            "size_gb": size if size is not None else UNAVAILABLE,
            "stageable_offline": stageable,
            "note": note,
            "size_basis": ("registry vram_gb: the Q4_K_M on-disk size the LOCK manifest "
                           "verified; `ollama list` reports actual bytes, which differ"
                           if entry is not None else UNAVAILABLE),
            "devices": devices,
            "air_gap_state": air_gap,
            "pulled": model_id in pulled,
        })
    return rows
