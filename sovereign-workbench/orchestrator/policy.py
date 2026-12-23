"""Server-side persona policy and workspace path confinement.

The browser may choose among personas assigned to the authenticated principal,
but it can never widen a role. Denials always win and missing policy fails
closed. ``workstation.yaml`` remains presentation-only.
"""
from __future__ import annotations

import fnmatch
import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

import yaml

from . import config

_PERSONA_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,63}$")
_CONTROL_RE = re.compile(r"[\x00-\x1f\x7f]")

# A role bundle is only offered to operators once it has been authored and
# reviewed. Anything else stays loadable (so the Role Foundry can inspect it)
# but is never selectable for a run.
SELECTABLE_STATUSES = frozenset({"seed", "active", "approved"})
KNOWN_STATUSES = SELECTABLE_STATUSES | {"draft", "retired", "deprecated"}


class PolicyError(ValueError):
    """A role bundle on disk is missing, unreadable, or contradicts the schema."""


@dataclass(frozen=True)
class PersonaPolicy:
    persona_id: str
    version: str
    status: str
    owner: str
    description: str
    tools_allowed: frozenset[str]
    tools_denied: frozenset[str]
    reads: tuple[str, ...]
    denied_paths: tuple[str, ...]
    citations: str
    refusal_policy: str
    autonomy: str
    model_preferences: tuple[str, ...]
    model_forbidden: tuple[str, ...]
    max_steps: int
    max_tool_calls: int
    wall_clock_s: int
    verifier: tuple[str, ...]
    honesty: tuple[str, ...]
    output_template: str
    escalation: str
    evals: str
    policy_hash: str

    @property
    def selectable(self) -> bool:
        return self.status in SELECTABLE_STATUSES

    def tool_decision(self, tool_name: str, args: dict) -> tuple[bool, str]:
        if _CONTROL_RE.search(tool_name) or tool_name.startswith("web_"):
            return False, "outbound or malformed tool denied"
        if any(fnmatch.fnmatch(tool_name, pat) or tool_name == pat
               for pat in self.tools_denied):
            return False, f"tool '{tool_name}' is denied by persona policy"
        if not any(fnmatch.fnmatch(tool_name, pat) or tool_name == pat
                   for pat in self.tools_allowed):
            return False, f"tool '{tool_name}' is not assigned to this persona"
        for key in ("path", "test_path"):
            if key not in args:
                continue
            tool_writes = (tool_name == "write_file" or
                           tool_name in {"exec_sandbox", "run_tests"})
            ok, reason = self.path_decision(str(args[key]), write=tool_writes)
            if not ok:
                return False, reason
            if tool_name in {"exec_sandbox", "run_tests"}:
                try:
                    rel = safe_workspace_relative(str(args[key]))
                except ValueError as exc:
                    return False, str(exc)
                if not rel.parts or rel.parts[0] != "outputs":
                    return False, "sandbox code and tests are confined to outputs/"
        return True, "allowed by persona policy"

    def path_decision(self, raw: str, write: bool = False) -> tuple[bool, str]:
        try:
            rel = safe_workspace_relative(raw)
        except ValueError as exc:
            return False, str(exc)
        posix = rel.as_posix()
        if any(fnmatch.fnmatch(posix, pat) for pat in self.denied_paths):
            return False, f"path '{posix}' is explicitly denied"
        roots = self.reads
        if not any(fnmatch.fnmatch(posix, pat) for pat in roots):
            return False, f"path '{posix}' is outside the persona data scope"
        if write and not (posix.startswith("outputs/") or posix.startswith("workspace/")):
            return False, "writes are confined to workspace/ or outputs/"
        return True, "path in persona scope"


def resolve_step_budget(policy: PersonaPolicy, requested: int | None) -> tuple[int, str]:
    """Reconcile a step-budget request against the role's own ceiling.

    Returns ``(effective_steps, source)``.

    The role bundle is the ceiling and nothing else may raise it. The browser
    is allowed to ask for FEWER steps than the bundle allows -- that only makes
    the governed loop stop sooner, which is the safe direction -- but a request
    above the ceiling is clamped down rather than honoured. The same rule the
    persona policy already applies to tools and paths applies here: the API does
    not re-decide policy, it only refuses to widen it.

    ``source`` is returned so the audit trail and the plan event can state where
    the number came from. A budget the operator typed and a budget silently
    reduced by a clamp must never look the same in the record.
    """
    ceiling = policy.max_steps
    if requested is None:
        return ceiling, "role_default"
    if requested > ceiling:
        return ceiling, "clamped_to_role_ceiling"
    if requested < 1:
        return 1, "clamped_to_minimum"
    return requested, "operator"


def safe_workspace_relative(raw: str) -> Path:
    if not raw or len(raw) > 1024 or _CONTROL_RE.search(raw):
        raise ValueError("empty, overlong, or control-character path")
    value = raw.replace("\\", "/")
    if value.startswith("//") or re.match(r"^[A-Za-z]:", value):
        raise ValueError("absolute, UNC, or device paths are denied")
    parts = [part for part in PurePosixPath(value).parts if part not in ("", ".")]
    if any(part == ".." for part in parts):
        raise ValueError("parent traversal is denied")
    if not parts:
        raise ValueError("path is required")
    rel = Path(*parts)
    root = config.WORKSPACE.resolve()
    cursor = root
    for part in rel.parts:
        cursor = cursor / part
        if cursor.is_symlink():
            raise ValueError("symbolic links are denied")
    candidate = (root / rel).resolve(strict=False)
    try:
        candidate.relative_to(root)
    except ValueError as exc:
        raise ValueError("resolved path escapes the workspace") from exc
    return rel


def _string_list(value, field_name: str, origin: str) -> tuple[str, ...]:
    """Accept both YAML list form and the comma-separated shorthand.

    The shipped role bundles write `honesty: mark_illegible, never_guess`, so
    both forms have to work. A comma-separated string is unambiguous here: none
    of these fields can legitimately contain a comma.
    """
    if value is None:
        return ()
    if isinstance(value, str):
        return tuple(part.strip() for part in value.split(",") if part.strip())
    if not isinstance(value, (list, tuple)):
        raise PolicyError(f"{origin}: '{field_name}' must be a list or comma-separated string")
    return tuple(str(item).strip() for item in value if str(item).strip())


def _positive_int(value, field_name: str, origin: str, default: int) -> int:
    if value is None:
        return default
    try:
        parsed = int(value)
    except (TypeError, ValueError) as exc:
        raise PolicyError(f"{origin}: '{field_name}' must be an integer") from exc
    if parsed <= 0:
        raise PolicyError(f"{origin}: '{field_name}' must be greater than zero")
    return parsed


def load_policy(persona_id: str) -> PersonaPolicy:
    if not _PERSONA_RE.fullmatch(persona_id):
        raise PolicyError("invalid persona id")
    path = config.ROLES_DIR / persona_id / "role.yaml"
    origin = f"roles/{persona_id}/role.yaml"
    if not path.is_file():
        raise PolicyError(f"{origin}: role bundle not found")
    try:
        raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    except yaml.YAMLError as exc:
        raise PolicyError(f"{origin}: not valid YAML ({exc.__class__.__name__})") from exc
    if not isinstance(raw, dict):
        raise PolicyError(f"{origin}: top level must be a mapping")
    if raw.get("role") != persona_id:
        raise PolicyError(f"{origin}: 'role' must match the folder name")

    status = str(raw.get("status", "draft")).strip().lower()
    if status not in KNOWN_STATUSES:
        raise PolicyError(
            f"{origin}: status '{status}' is not one of {sorted(KNOWN_STATUSES)}")

    budget = raw.get("loop_budget") or {}
    if not isinstance(budget, dict):
        raise PolicyError(f"{origin}: 'loop_budget' must be a mapping")
    models = raw.get("models") or {}
    if not isinstance(models, dict):
        raise PolicyError(f"{origin}: 'models' must be a mapping")

    honesty = _string_list(raw.get("honesty"), "honesty", origin)
    canonical = json.dumps(raw, sort_keys=True, separators=(",", ":"))
    return PersonaPolicy(
        persona_id=persona_id,
        version=str(raw.get("version", "0")),
        status=status,
        owner=str(raw.get("owner", "")),
        description=" ".join(str(raw.get("description", "")).split()),
        tools_allowed=frozenset(raw.get("tools_allowed") or []),
        tools_denied=frozenset(raw.get("tools_denied") or []),
        reads=_string_list(raw.get("reads"), "reads", origin),
        denied_paths=_string_list(raw.get("denied"), "denied", origin),
        citations=str(raw.get("citations", "optional")).strip().lower(),
        refusal_policy=str(raw.get("refusal_policy", "strict")).strip().lower(),
        autonomy=str(raw.get("autonomy", "L1")).strip().upper(),
        model_preferences=_string_list(models.get("prefer"), "models.prefer", origin),
        model_forbidden=_string_list(models.get("forbid"), "models.forbid", origin),
        max_steps=min(_positive_int(budget.get("steps"), "loop_budget.steps", origin,
                                    config.MAX_STEPS), config.MAX_STEPS),
        max_tool_calls=min(_positive_int(budget.get("tool_calls"),
                                         "loop_budget.tool_calls", origin,
                                         config.MAX_STEPS * 2), config.MAX_STEPS * 3),
        wall_clock_s=min(_positive_int(budget.get("wall_clock_s"), "loop_budget.wall_clock_s",
                                       origin, config.MAX_WALL_CLOCK_S),
                         config.MAX_WALL_CLOCK_S),
        verifier=_string_list(raw.get("verifier"), "verifier", origin),
        honesty=honesty,
        output_template=str(raw.get("output_template", "")),
        escalation=str(raw.get("escalation", "")),
        evals=str(raw.get("evals", "")),
        policy_hash=hashlib.sha256(canonical.encode("utf-8")).hexdigest(),
    )

