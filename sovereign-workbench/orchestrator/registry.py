"""Model registry: load models/registry.yaml, select candidates per task class.

This module is the concrete implementation of the PS requirement "new open
weight models should be addable later without redesigning the system":
selection is driven purely by data in the registry file.

Placement is part of that data. ``devices`` says where a checkpoint may run
(``gpu``, ``cpu``, or both). That is what lets one codebase span a CPU-only
laptop, a single 6 GB card, and a pooled server without a code fork: the
profile chooses the lane, the registry says which models live in it.

Lifecycle is enforced, not decorative. Only ``status: approved`` entries are
eligible for a run, so a checkpoint that has been staged but not evaluated
cannot silently end up in front of a judge.
"""
from dataclasses import dataclass, field
from pathlib import Path

# task class -> capability tag looked up in the registry
TASK_CAPABILITY = {
    "conversation": "fast",
    "doc_summary": "fast",
    "rag_qa": "general",
    "data_analysis": "code",
    "code": "code",
    "calculation": "reasoning",
    "draft_deliverable": "reasoning",
    "vision_doc": "vision",
    "ocr_transcribe": "ocr",  # pure scan->text lane (PaddleOCR-VL); see tools/ocr_vision.py
}

APPROVED = "approved"
LIFECYCLE = (APPROVED, "pending", "retired")
DEVICES = ("gpu", "cpu")

# If the specialist capability has no approved model, fall back to the next
# best lane rather than failing the task. The fallback is always named in the
# decision reason, so a judge sees the degradation instead of a silent swap.
CAPABILITY_FALLBACK = {"ocr": ("vision", "general")}


class RegistryError(RuntimeError):
    """registry.yaml is missing, unreadable, or contradicts the schema."""


@dataclass
class ModelEntry:
    id: str
    provider: str = "ollama"
    capabilities: list = field(default_factory=list)
    rank: int = 5
    vram_gb: int = 8
    quant: str = ""
    enabled: bool = True
    notes: str = ""
    # --- lifecycle / provenance (all optional; old registries keep working) ---
    status: str = APPROVED
    license: str = ""
    digest: str = ""
    family: str = ""
    context: int = 0
    devices: list = field(default_factory=lambda: ["gpu"])

    def supports(self, capability: str) -> bool:
        return capability in self.capabilities

    @property
    def approved(self) -> bool:
        return self.enabled and self.status == APPROVED

    @property
    def cpu_only(self) -> bool:
        return self.devices == ["cpu"]

    def runs_on(self, device: str) -> bool:
        return device in self.devices

    def public(self) -> dict:
        return {"id": self.id, "provider": self.provider,
                "capabilities": list(self.capabilities), "rank": self.rank,
                "vram_gb": self.vram_gb, "quant": self.quant,
                "enabled": self.enabled, "notes": self.notes,
                "status": self.status, "license": self.license,
                "digest": self.digest, "family": self.family,
                "context": self.context, "devices": list(self.devices)}


def _as_str_list(value, field_name: str, model_id: str) -> list:
    if value is None:
        return []
    if isinstance(value, str) or not isinstance(value, (list, tuple)):
        raise RegistryError(f"model '{model_id}': '{field_name}' must be a list")
    return [str(item) for item in value]


class Registry:
    def __init__(self, entries: list[ModelEntry]):
        self.all_entries = list(entries)
        self.entries = [e for e in entries if e.approved]

    @classmethod
    def load(cls, path: Path) -> "Registry":
        try:
            import yaml
        except ImportError as e:
            raise RegistryError(
                "pip install pyyaml (see orchestrator/requirements.txt)") from e
        try:
            raw = yaml.safe_load(Path(path).read_text(encoding="utf-8")) or {}
        except FileNotFoundError as exc:
            raise RegistryError(f"registry not found at {path}") from exc
        except yaml.YAMLError as exc:
            raise RegistryError(f"registry is not valid YAML: {exc.__class__.__name__}") from exc
        if not isinstance(raw, dict):
            raise RegistryError("registry top level must be a mapping")
        entries: list[ModelEntry] = []
        for index, item in enumerate(raw.get("registry") or []):
            if not isinstance(item, dict) or not item.get("id"):
                raise RegistryError(f"registry[{index}] needs an 'id'")
            model_id = str(item["id"])
            status = str(item.get("status", APPROVED)).strip().lower()
            if status not in LIFECYCLE:
                raise RegistryError(
                    f"model '{model_id}': status '{status}' is not one of {list(LIFECYCLE)}")
            devices = _as_str_list(item.get("devices", ["gpu"]), "devices", model_id) or ["gpu"]
            unknown = [d for d in devices if d not in DEVICES]
            if unknown:
                raise RegistryError(
                    f"model '{model_id}': devices {unknown} are not one of {list(DEVICES)}")
            try:
                entries.append(ModelEntry(
                    id=model_id,
                    provider=str(item.get("provider", "ollama")),
                    capabilities=_as_str_list(item.get("capabilities"), "capabilities", model_id),
                    rank=int(item.get("rank", 5)),
                    vram_gb=int(item.get("vram_gb", 8)),
                    quant=str(item.get("quant", "")),
                    enabled=bool(item.get("enabled", True)),
                    notes=" ".join(str(item.get("notes", "")).split()),
                    status=status,
                    license=str(item.get("license", "")),
                    digest=str(item.get("digest", "")),
                    family=str(item.get("family", "")),
                    context=int(item.get("context", 0)),
                    devices=devices,
                ))
            except (TypeError, ValueError) as exc:
                raise RegistryError(f"model '{model_id}': bad field value ({exc})") from exc
        return cls(entries)

    def get(self, model_id: str, approved_only: bool = True):
        pool = self.entries if approved_only else self.all_entries
        return next((m for m in pool if m.id == model_id), None)

    def select(self, task_class: str, vram_budget_gb: int | None = None,
               preferred_capabilities: list[str] | None = None,
               forbidden_capabilities: list[str] | None = None,
               device: str | None = None):
        """Return (primary, fallbacks, reason).

        Prefers the lowest rank that fits the VRAM budget. If nothing fits, the
        smallest candidate is returned with an explicit "runtime swap" reason —
        an honest degradation instead of a silent failure. If the specialist
        capability has no approved model, the fallback lane is used and named.
        """
        forbidden = forbidden_capabilities or []
        base_cap = TASK_CAPABILITY.get(task_class, "general")
        chain = (base_cap,) + CAPABILITY_FALLBACK.get(base_cap, ())
        scope = f" on {device}" if device else ""
        degraded_from: str | None = None
        cap = base_cap
        eligible: list[ModelEntry] = []

        for index, candidate_cap in enumerate(chain):
            pool = [m for m in self.entries if m.supports(candidate_cap)]
            if device:
                pool = [m for m in pool if m.runs_on(device)]
            pool = [m for m in pool if not any(m.supports(tag) for tag in forbidden)]
            if pool:
                cap, eligible = candidate_cap, pool
                degraded_from = base_cap if index else None
                break

        if not eligible:
            return None, [], (
                f"task '{task_class}' -> capability '{base_cap}'{scope}; persona forbids "
                f"{sorted(forbidden)} and no eligible model remains")

        if preferred_capabilities:
            preference = next((item for item in preferred_capabilities
                               if any(m.supports(item) for m in eligible)), None)
            if preference:
                eligible = [m for m in eligible if m.supports(preference)]
                cap = f"{cap}+{preference}"

        candidates = sorted(eligible, key=lambda m: (m.rank, m.vram_gb))
        if not candidates:
            return None, [], f"no enabled model advertises capability '{cap}'"

        budget = vram_budget_gb if vram_budget_gb is not None else 10**9
        fitting = [m for m in candidates if m.vram_gb <= budget]
        if fitting:
            primary, fallbacks = fitting[0], fitting[1:] + [
                m for m in candidates if m not in fitting
            ]
            reason = (
                f"task '{task_class}' -> capability '{cap}'; selected {primary.id} "
                f"(rank {primary.rank}, {primary.vram_gb} GB <= budget {budget} GB, {primary.quant})"
            )
        else:
            primary, fallbacks = candidates[0], candidates[1:]
            reason = (
                f"task '{task_class}' -> capability '{cap}'; nothing fits the "
                f"{budget} GB budget, using smallest candidate {primary.id} "
                f"({primary.vram_gb} GB) with runtime swap"
            )
        if degraded_from:
            reason += (f"; no approved '{degraded_from}' model is staged, so the "
                       f"'{cap}' lane served this task")
        return primary, fallbacks, reason

    def model_ids(self):
        return [m.id for m in self.entries]

    def lifecycle_summary(self) -> dict:
        return {
            "approved": [m.id for m in self.all_entries if m.status == APPROVED],
            "pending": [m.id for m in self.all_entries if m.status == "pending"],
            "retired": [m.id for m in self.all_entries if m.status == "retired"],
            "disabled": [m.id for m in self.all_entries if not m.enabled],
        }
