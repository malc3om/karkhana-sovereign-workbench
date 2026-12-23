"""Role bundle discovery and loading.

A role is a folder under ``roles/`` holding two data files:

* ``role.yaml``        — governance. Consumed by the policy gate and the router.
* ``workstation.yaml`` — presentation. Consumed by the browser.

Adding a role therefore means dropping a folder, not editing code. This module
is what makes that true: nothing in the request path hard-codes a role id.

Presentation can never widen governance. If ``workstation.yaml`` asks for
something ``role.yaml`` forbids, the policy gate still refuses at call time;
the loader only ever reports the mismatch.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

import yaml

from . import config
from .policy import PersonaPolicy, PolicyError, load_policy

_ROLE_ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,63}$")
_PLAN_GATES = frozenset({"always", "writes_only", "never"})
_TODO_VIEWS = frozenset({"my_tasks", "team_board"})
# Panel ids the browser knows how to render. An unknown id is dropped, not
# rendered as a blank card.
KNOWN_PANELS = frozenset({
    "router_decision", "sovereignty_witness", "my_tasks",
    "recent_artifacts", "evidence", "policy", "sandbox_runs",
})
KNOWN_ARTIFACT_KINDS = frozenset({"docx", "xlsx", "pptx", "csv", "txt", "md", "json", "py"})


@dataclass(frozen=True)
class QuickTask:
    label: str
    prompt: str


@dataclass(frozen=True)
class Workstation:
    """Presentation half of a role bundle. Never authoritative for policy."""

    role_id: str
    title: str
    subtitle: str
    persona: str
    icon: str
    quick_tasks: tuple[QuickTask, ...] = ()
    panels: tuple[str, ...] = ()
    artifacts: tuple[str, ...] = ()
    upload_hint: str = ""
    upload_accept: tuple[str, ...] = ()
    todo_default_view: str = "my_tasks"
    can_assign: bool = False
    require_plan_approval: str = "always"
    allow_step_editing: bool = False


@dataclass(frozen=True)
class RoleBundle:
    policy: PersonaPolicy
    workstation: Workstation
    warnings: tuple[str, ...] = field(default_factory=tuple)

    @property
    def id(self) -> str:
        return self.policy.persona_id

    def presentation(self) -> dict:
        """The shape the browser consumes for one role card."""
        policy, station = self.policy, self.workstation
        return {
            "id": policy.persona_id,
            "version": policy.version,
            "status": policy.status,
            "selectable": policy.selectable,
            "owner": policy.owner,
            "description": policy.description,
            "title": station.title,
            "subtitle": station.subtitle,
            "persona": station.persona,
            "icon": station.icon,
            "tools_allowed": sorted(policy.tools_allowed),
            "tools_denied": sorted(policy.tools_denied),
            "reads": list(policy.reads),
            "denied_paths": list(policy.denied_paths),
            "citations": policy.citations,
            "refusal_policy": policy.refusal_policy,
            "autonomy": policy.autonomy,
            "honesty": list(policy.honesty),
            "verifier": list(policy.verifier),
            "output_template": policy.output_template,
            "escalation": policy.escalation,
            "evals": policy.evals,
            "loop_budget": {"steps": policy.max_steps,
                            "tool_calls": policy.max_tool_calls,
                            "wall_clock_s": policy.wall_clock_s},
            "quick_tasks": [{"label": task.label, "prompt": task.prompt}
                            for task in station.quick_tasks],
            "panels": list(station.panels),
            "artifacts": list(station.artifacts),
            "upload_hint": station.upload_hint,
            "upload_accept": list(station.upload_accept),
            "todo": {"default_view": station.todo_default_view,
                     "can_assign": station.can_assign},
            "plan_gate": {"require_plan_approval": station.require_plan_approval,
                          "allow_step_editing": station.allow_step_editing},
            "policy_hash": policy.policy_hash,
            "warnings": list(self.warnings),
        }


def discover_role_ids() -> list[str]:
    """Every role folder on disk, valid name or not. Sorted for stable output."""
    if not config.ROLES_DIR.is_dir():
        return []
    return sorted(entry.name for entry in config.ROLES_DIR.iterdir()
                  if entry.is_dir() and not entry.name.startswith((".", "_")))


def _load_workstation(role_id: str, warnings: list[str]) -> Workstation:
    path = config.ROLES_DIR / role_id / "workstation.yaml"
    origin = f"roles/{role_id}/workstation.yaml"
    if not path.is_file():
        warnings.append(f"{origin}: missing; using defaults from role.yaml")
        return Workstation(role_id=role_id, title=role_id, subtitle="",
                           persona=role_id, icon="")
    try:
        raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    except yaml.YAMLError as exc:
        raise PolicyError(f"{origin}: not valid YAML ({exc.__class__.__name__})") from exc
    if not isinstance(raw, dict):
        raise PolicyError(f"{origin}: top level must be a mapping")
    if raw.get("role") not in (None, role_id):
        raise PolicyError(f"{origin}: 'role' must match the folder name")

    quick_tasks: list[QuickTask] = []
    for index, item in enumerate(raw.get("quick_tasks") or []):
        if not isinstance(item, dict) or not item.get("label") or not item.get("prompt"):
            warnings.append(f"{origin}: quick_tasks[{index}] needs both 'label' and 'prompt'")
            continue
        quick_tasks.append(QuickTask(label=str(item["label"]), prompt=str(item["prompt"])))

    panels = tuple(str(item) for item in (raw.get("panels") or []))
    unknown_panels = [item for item in panels if item not in KNOWN_PANELS]
    if unknown_panels:
        warnings.append(f"{origin}: unknown panels ignored: {sorted(unknown_panels)}")
        panels = tuple(item for item in panels if item in KNOWN_PANELS)

    artifacts = tuple(str(item).lstrip(".").lower() for item in (raw.get("artifacts") or []))
    unknown_artifacts = [item for item in artifacts if item not in KNOWN_ARTIFACT_KINDS]
    if unknown_artifacts:
        warnings.append(f"{origin}: unknown artifact kinds ignored: {sorted(unknown_artifacts)}")
        artifacts = tuple(item for item in artifacts if item in KNOWN_ARTIFACT_KINDS)

    uploads = raw.get("uploads") or {}
    if not isinstance(uploads, dict):
        warnings.append(f"{origin}: 'uploads' must be a mapping; ignored")
        uploads = {}
    accept = tuple(str(item).lower() for item in (uploads.get("accept") or []))
    rejected = [item for item in accept if item not in config.ALLOWED_UPLOAD_SUFFIXES]
    if rejected:
        warnings.append(
            f"{origin}: upload suffixes not accepted by this host were dropped: {sorted(rejected)}")
        accept = tuple(item for item in accept if item in config.ALLOWED_UPLOAD_SUFFIXES)

    todo = raw.get("todo") or {}
    if not isinstance(todo, dict):
        todo = {}
    default_view = str(todo.get("default_view", "my_tasks")).strip().lower()
    if default_view not in _TODO_VIEWS:
        warnings.append(f"{origin}: todo.default_view '{default_view}' is not one of {sorted(_TODO_VIEWS)}")
        default_view = "my_tasks"

    gate = raw.get("plan_gate") or {}
    if not isinstance(gate, dict):
        gate = {}
    require_approval = str(gate.get("require_plan_approval", "always")).strip().lower()
    if require_approval not in _PLAN_GATES:
        warnings.append(
            f"{origin}: plan_gate.require_plan_approval '{require_approval}' is not one of "
            f"{sorted(_PLAN_GATES)}; defaulting to 'always'")
        require_approval = "always"

    return Workstation(
        role_id=role_id,
        title=str(raw.get("title") or role_id),
        subtitle=str(raw.get("subtitle") or ""),
        persona=str(raw.get("persona") or role_id),
        icon=str(raw.get("icon") or ""),
        quick_tasks=tuple(quick_tasks),
        panels=panels,
        artifacts=artifacts,
        upload_hint=str(uploads.get("hint") or ""),
        upload_accept=accept,
        todo_default_view=default_view,
        can_assign=bool(todo.get("can_assign", False)),
        require_plan_approval=require_approval,
        allow_step_editing=bool(gate.get("allow_step_editing", False)),
    )


def load_bundle(role_id: str) -> RoleBundle:
    """Load one role folder. Raises PolicyError with a fixable message."""
    if not _ROLE_ID_RE.fullmatch(role_id):
        raise PolicyError("invalid role id")
    warnings: list[str] = []
    policy = load_policy(role_id)
    station = _load_workstation(role_id, warnings)
    if not policy.selectable:
        warnings.append(
            f"roles/{role_id}/role.yaml: status '{policy.status}' is not selectable; "
            "this role can be inspected but not run")
    return RoleBundle(policy=policy, workstation=station, warnings=tuple(warnings))


def load_bundles(role_ids: list[str] | None = None) -> list[RoleBundle]:
    """Load every discoverable role, skipping (not crashing on) broken folders.

    A half-authored role must never take the workbench down; it is reported as
    a warning instead so the Role Foundry can show the author what to fix.
    """
    bundles: list[RoleBundle] = []
    for role_id in role_ids if role_ids is not None else discover_role_ids():
        try:
            bundles.append(load_bundle(role_id))
        except PolicyError:
            continue
    return bundles


def bundle_index() -> dict[str, RoleBundle]:
    return {bundle.id: bundle for bundle in load_bundles()}


def role_diagnostics() -> list[dict]:
    """Every role folder with either its summary or the reason it will not load."""
    results: list[dict] = []
    for role_id in discover_role_ids():
        try:
            bundle = load_bundle(role_id)
        except PolicyError as exc:
            results.append({"id": role_id, "loaded": False, "error": str(exc)})
            continue
        results.append({
            "id": role_id,
            "loaded": True,
            "status": bundle.policy.status,
            "selectable": bundle.policy.selectable,
            "version": bundle.policy.version,
            "title": bundle.workstation.title,
            "policy_hash": bundle.policy.policy_hash,
            "warnings": list(bundle.warnings),
        })
    return results
