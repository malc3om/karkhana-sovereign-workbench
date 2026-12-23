"""Role Foundry - a governed compiler from an admin's answers to a role bundle.

PRODUCT.md promises a "Role/Skill Compiler": *"compile a working role from
SOPs live, in minutes, without touching code."* Until now the only way to add
a role was to hand-write two YAML files and commit them, so the Ownership
layer did not exist and the UI's "Role Foundry" panel was a read-only
diagnostics view wearing a feature name.

The obvious way to build this - a form that writes ``role.yaml`` - is a
privilege-escalation surface, because ``tools_allowed`` and ``denied_paths``
*are* the security boundary.

What makes it safe here
-----------------------
Three clamps, all server-side. The browser proposes; the server decides.

1. **Catalogue, not free text.** Grants come from ``TOOL_CATALOGUE``, built
   from the real ``orchestrator.tools`` registry. An unknown name is rejected.
2. **The organisation ceiling.** A new bundle may not grant a tool no
   installed bundle holds, nor read a path any installed bundle denies. The
   existing permission surface is the *maximum*, so compiling can only narrow
   the organisation, never widen it.
3. **Server-fixed privilege fields.** ``status`` is written ``draft`` and
   ``autonomy`` ``L1`` regardless of the request. A draft is not selectable,
   so nothing runs until a human calls :func:`approve_bundle`.

Underneath all three is a floor this module cannot touch: ``policy.py`` denies
``web_*`` and malformed tool names *before* reading any role file, confines
writes to ``workspace/``+``outputs/``, and confines sandbox execution to
``outputs/``. A role file can only narrow from that floor, so a defect here
degrades toward it rather than past it.
"""
from __future__ import annotations

import os
import re
import shutil
from dataclasses import dataclass, field
from typing import Any, Iterable

import yaml

from . import config, roles
from .policy import PolicyError

# A role file is read by the gate on every tool call and re-hashed on every
# audit record, so operator input needs a ceiling.
MAX_TEXT = 4000
MAX_LIST = 64
_CONTROL_RE = re.compile(r"[\x00-\x1f\x7f]")
# Every entry is a real tool from orchestrator.tools.ALL_TOOLS. `tier` is review
# guidance; authorisation is the role file plus the policy gate. `why` exists so
# the admin reads a reason at grant time, not a bare identifier.
TOOL_CATALOGUE: tuple[dict[str, str], ...] = (
    {"name": "read_file", "tier": "read", "why": "Read a file inside the approved corpus"},
    {"name": "list_files", "tier": "read", "why": "List what is in an approved directory"},
    {"name": "kb_search", "tier": "read", "why": "Search ingested SOPs and manuals, with citations"},
    {"name": "ocr_vision", "tier": "read", "why": "Read scanned pages, drawings and handwriting"},
    {"name": "extract_findings", "tier": "read", "why": "Turn a document into structured findings"},
    {"name": "gen_excel", "tier": "write", "why": "Produce a spreadsheet deliverable"},
    {"name": "gen_ppt", "tier": "write", "why": "Produce a slide deck deliverable"},
    {"name": "gen_approval_note", "tier": "write", "why": "Draft the signable Word note (needs human signature)"},
    {"name": "write_file", "tier": "write", "why": "Write files inside workspace/ only"},
    {"name": "exec_sandbox", "tier": "execute", "why": "Run generated code, confined to outputs/"},
    {"name": "run_tests", "tier": "execute", "why": "Run generated tests, confined to outputs/"},
)
TOOL_NAMES: frozenset[str] = frozenset(item["name"] for item in TOOL_CATALOGUE)

# Refused by the gate before any role file is read. Listed only so the compiler
# can reject them clearly instead of writing a grant that is never honoured.
ALWAYS_DENIED_PREFIXES = ("web_",)

# Roots an operator may scope a role to. A role cannot usefully read a tree
# that does not exist under the workspace.
PATH_ROOTS: tuple[dict[str, str], ...] = (
    {"path": "SOP/**", "why": "Standard operating procedures"},
    {"path": "drawings/**", "why": "P&IDs and engineering drawings"},
    {"path": "inspection/**", "why": "Inspection reports and archives"},
    {"path": "templates/**", "why": "Deliverable templates"},
    {"path": "uploads/**", "why": "Files the operator staged for this run"},
    {"path": "workspace/**", "why": "The workbench workspace"},
)
# Denied by default in every compiled role: a refinery's correspondence and
# finance trees are what a broad read grant would expose.
DEFAULT_DENIED: tuple[str, ...] = ("corr/**", "finance/**")

VALID_CITATIONS = {"required", "optional", "never"}
VALID_REFUSAL = {"strict", "advisory"}
VALID_HONESTY = {"mark_illegible", "never_guess", "flag_low_confidence",
                 "cite_sources", "state_assumptions", "refuse_without_evidence"}
VALID_LANES = {"vision", "reasoning", "code", "general", "data", "tiny"}


class DraftError(ValueError):
    """A draft that must not be compiled. The message names the offending field."""


@dataclass
class DraftResult:
    """A compiled bundle plus the report the operator reviews before install."""
    role_id: str
    policy: dict[str, Any]
    workstation: dict[str, Any]
    findings: list[dict[str, str]] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)

    def as_dict(self) -> dict[str, Any]:
        return {"role_id": self.role_id, "policy": self.policy,
                "workstation": self.workstation, "findings": self.findings,
                "warnings": self.warnings,
                "role_yaml": dump_policy(self.role_id, self.policy),
                "workstation_yaml": dump_workstation(self.role_id, self.workstation)}

# --- input validation -------------------------------------------------------
def _clean_text(value: Any, name: str, *, limit: int = MAX_TEXT,
                required: bool = True) -> str:
    if value is None or not str(value).strip():
        if required:
            raise DraftError(f"'{name}' is required")
        return ""
    text = str(value).strip()
    if len(text) > limit:
        raise DraftError(f"'{name}' is longer than {limit} characters")
    if _CONTROL_RE.search(text):
        raise DraftError(f"'{name}' contains control characters")
    return text


def _clean_choice(value: Any, name: str, allowed: Iterable[str]) -> str:
    text = _clean_text(value, name, limit=64).lower()
    if text not in set(allowed):
        raise DraftError(f"'{name}' must be one of {sorted(allowed)}")
    return text


def _clean_list(value: Any, name: str, *, limit: int = MAX_LIST) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        value = value.split(",")
    if not isinstance(value, (list, tuple)):
        raise DraftError(f"'{name}' must be a list")
    if len(value) > limit:
        raise DraftError(f"'{name}' has more than {limit} entries")
    out: list[str] = []
    for item in value:
        text = _clean_text(item, name, limit=256, required=False)
        if text:
            out.append(text)
    return out


def _clean_scope(value: Any, name: str) -> str:
    """A read/deny scope is a glob, not a real path, so it is checked as text.

    It is still dangerous: ``reads: ["**"]`` would hand the role the whole
    workspace and ``../`` patterns defeat the scope list's intent. These are the
    rules `safe_workspace_relative` applies to a concrete path, applied to the
    pattern form.
    """
    text = _clean_text(value, name, limit=256)
    if text.startswith(("/", "\\", "~")) or re.match(r"^[A-Za-z]:", text):
        raise DraftError(f"'{name}' must be workspace-relative, not absolute")
    normalised = text.replace("\\", "/")
    if ".." in normalised.split("/"):
        raise DraftError(f"'{name}' must not contain parent traversal")
    if not normalised.strip("/"):
        raise DraftError(f"'{name}' must name a path")
    return normalised


# --- the organisation ceiling ----------------------------------------------
def organisation_ceiling() -> dict[str, list[str]]:
    """What this organisation has already granted, across every installed bundle.

    A draft is clamped to this. On a host with no bundles the ceiling is empty,
    so :func:`compile_draft` widens to the full catalogue *only* in that case -
    and the result is still written as `draft`, unselectable until a human
    approves it. The first administrator is the trust root, and the audit
    record says so in as many words.
    """
    tools: set[str] = set()
    denied_paths: set[str] = set()
    for bundle in roles.load_bundles():
        tools |= set(bundle.policy.tools_allowed)
        denied_paths |= set(bundle.policy.denied_paths)
    return {"tools": sorted(tools), "denied_paths": sorted(denied_paths)}


def catalogue() -> dict[str, Any]:
    """Everything the browser needs to render the grant step, and nothing more."""
    ceiling = organisation_ceiling()
    return {
        "tools": list(TOOL_CATALOGUE),
        "path_roots": list(PATH_ROOTS),
        "default_denied": list(DEFAULT_DENIED),
        "ceiling_tools": ceiling["tools"],
        "ceiling_denied_paths": ceiling["denied_paths"],
        "honesty": sorted(VALID_HONESTY),
        "panels": sorted(roles.KNOWN_PANELS),
        "artifacts": sorted(roles.KNOWN_ARTIFACT_KINDS),
        "lanes": sorted(VALID_LANES),
        "fixed": {"status": "draft", "autonomy": "L1",
                  "note": "Status and autonomy are decided by the server, not the form."},
    }

# --- the compiler -----------------------------------------------------------
def compile_draft(payload: dict[str, Any]) -> DraftResult:
    """Validate an admin's answers into a bundle. Writes nothing.

    Check order is deliberate: identity first, then grants against the ceiling,
    then presentation. A rejected draft never reaches the YAML emitter, so
    there is no partially-valid role file left on disk to clean up.
    """
    if not isinstance(payload, dict):
        raise DraftError("draft must be an object")

    role_id = _clean_text(payload.get("role_id"), "role_id", limit=64)
    if not roles._ROLE_ID_RE.fullmatch(role_id):
        raise DraftError("'role_id' must be lowercase letters, digits and dashes")
    if role_id in roles.discover_role_ids():
        raise DraftError(f"a bundle named '{role_id}' already exists on disk")

    ceiling = organisation_ceiling()
    bootstrapping = not ceiling["tools"]
    allowed_tools = TOOL_NAMES if bootstrapping else frozenset(ceiling["tools"])

    granted: list[str] = []
    for tool in _clean_list(payload.get("tools_allowed"), "tools_allowed"):
        if tool.startswith(ALWAYS_DENIED_PREFIXES):
            raise DraftError(f"'{tool}' is outbound and can never be granted")
        if tool not in TOOL_NAMES:
            raise DraftError(f"'{tool}' is not a tool this build has")
        if tool not in allowed_tools:
            raise DraftError(
                f"'{tool}' exceeds the organisation ceiling - no installed role "
                f"holds it, so a new role may not claim it")
        granted.append(tool)
    if not granted:
        raise DraftError("grant at least one tool, or the role cannot do anything")

    # Denied wins over allowed, exactly as the gate applies it. Writing a grant
    # the gate would immediately refuse would be a lie written to disk.
    denied_tools = [t for t in _clean_list(payload.get("tools_denied"), "tools_denied")
                    if t in TOOL_NAMES]
    granted = [t for t in granted if t not in set(denied_tools)]

    reads = [_clean_scope(item, "reads") for item in
             _clean_list(payload.get("reads"), "reads")]
    if not reads:
        raise DraftError("declare at least one readable path")
    denied_paths = [_clean_scope(item, "denied") for item in
                    _clean_list(payload.get("denied"), "denied")]
    denied_paths += [i for i in DEFAULT_DENIED if i not in denied_paths]
    # A role may not read through a path any installed role already denies.
    # Checked by prefix containment rather than equality: a read scope of
    # `SOP/**` covers a subtree denied as `SOP/secret/**`, and an exact
    # comparison would wave that through while the gate refused every call.
    for blocked in ceiling["denied_paths"]:
        if blocked in denied_paths:
            continue
        blocked_root = _glob_root(blocked)
        for scope in reads:
            if blocked_root.startswith(_glob_root(scope)):
                raise DraftError(
                    f"'{scope}' covers '{blocked}', which is denied "
                    f"organisation-wide by an installed role")

    prefer = [lane for lane in _clean_list(payload.get("prefer"), "prefer")
              if lane in VALID_LANES] or ["general"]
    honesty = _clean_list(payload.get("honesty"), "honesty") or ["never_guess"]
    for rule in honesty:
        if rule not in VALID_HONESTY:
            raise DraftError(f"honesty rule '{rule}' is not recognised")
    policy: dict[str, Any] = {
        "role": role_id,
        "version": "0.1.0",
        # Server-fixed. `draft` is not in SELECTABLE_STATUSES, so installing a
        # bundle grants nothing runnable until a human approves it.
        "status": "draft",
        "autonomy": "L1",
        "owner": _clean_text(payload.get("owner"), "owner", limit=200),
        "description": _clean_text(payload.get("description"), "description"),
        "reads": reads,
        "denied": denied_paths,
        "tools_allowed": sorted(granted),
        "tools_denied": sorted(set(denied_tools) | {t for t in TOOL_NAMES if t not in granted}),
        "models": {"prefer": prefer, "fallback": ["general"], "forbid": []},
        "citations": _clean_choice(payload.get("citations", "required"),
                                   "citations", VALID_CITATIONS),
        "refusal_policy": _clean_choice(payload.get("refusal_policy", "strict"),
                                        "refusal_policy", VALID_REFUSAL),
        "honesty": honesty,
        "escalation": "human_sign_required_before_send",
        "loop_budget": {"steps": 12, "tool_calls": 16, "wall_clock_s": 540},
        "verifier": ["citation_coverage", "no_unsupported_claims"],
        "evals": f"evals/{role_id}.jsonl",
    }
    workstation: dict[str, Any] = {
        "role": role_id,
        "title": _clean_text(payload.get("title"), "title", limit=120),
        "subtitle": _clean_text(payload.get("subtitle"), "subtitle",
                                limit=240, required=False),
        "persona": _clean_text(payload.get("persona"), "persona", limit=200),
        "panels": [p for p in _clean_list(payload.get("panels"), "panels")
                   if p in roles.KNOWN_PANELS] or ["my_tasks", "recent_artifacts"],
        "artifacts": [a for a in _clean_list(payload.get("artifacts"), "artifacts")
                      if a in roles.KNOWN_ARTIFACT_KINDS],
        "uploads": {"hint": _clean_text(payload.get("upload_hint"), "upload_hint",
                                        limit=240, required=False)},
        "todo": {"default_view": "my_tasks", "can_assign": False},
        "plan_gate": {"require_plan_approval": "always", "allow_step_editing": False},
    }

    findings: list[dict[str, str]] = []
    warnings: list[str] = []
    if not workstation["artifacts"]:
        findings.append({"level": "info", "code": "NO_ARTIFACT_KIND",
                         "detail": "No deliverable kind selected, so this role can "
                                   "produce files but cannot name their format."})
    if policy["citations"] != "required":
        warnings.append("Citations are not required, so an answer may be produced "
                        "without a source.")
    if any(t["name"] in granted and t["tier"] in {"write", "execute"}
           for t in TOOL_CATALOGUE):
        warnings.append("This role can write or execute. Every output stays "
                        "report-only until a human signs it.")
    if bootstrapping:
        warnings.append("No bundles were installed, so this draft defines the "
                        "organisation's first permission surface. Approving it is a "
                        "governance act and is recorded as one.")
    return DraftResult(role_id, policy, workstation, findings, warnings)

# --- emitters ---------------------------------------------------------------
def _yaml_scalar(value: str) -> str:
    """Quote a scalar that YAML could otherwise reinterpret.

    Plain scalars are left plain so the files stay readable to a PSU reviewer
    doing `git diff`, which is the whole point of roles-as-data. Anything that
    could change meaning when parsed is quoted.
    """
    if value == "":
        return '""'
    risky = (value[0] in "-?:,[]{}#&*!|>'\"%@`"
             or value != value.strip()
             or ": " in value or " #" in value
             or value.lower() in {"true", "false", "null", "yes", "no", "on", "off", "~"}
             or re.match(r"^[-+]?[0-9.]+$", value))
    if risky:
        return '"' + value.replace("\\", "\\\\").replace('"', '\\"') + '"'
    return value


def _yaml_list(key: str, values: list[str], indent: str = "") -> str:
    if not values:
        return f"{indent}{key}: []\n"
    body = "".join(f"{indent}  - {_yaml_scalar(v)}\n" for v in values)
    return f"{indent}{key}:\n{body}"


def dump_policy(role_id: str, policy: dict[str, Any]) -> str:
    """Render role.yaml.

    Hand-written rather than yaml.dump for two reasons: the key order matches
    the PSU-facing bundle contract, and the output is byte-stable across runs so
    a git diff shows the operator's change rather than re-serialisation noise.
    """
    out = ["# Role bundle compiled by the KARKHANA Role Foundry.\n",
           "# Governance only. The server enforces every field below at call time.\n",
           f"role: {role_id}\n",
           f"version: {_yaml_scalar(policy['version'])}\n",
           f"status: {policy['status']}\n",
           f"autonomy: {policy['autonomy']}\n",
           f"owner: {_yaml_scalar(policy['owner'])}\n",
           f"description: >\n  {_yaml_scalar(policy['description'])}\n"]
    out.append(_yaml_list("reads", policy["reads"]))
    out.append(_yaml_list("denied", policy["denied"]))
    out.append(_yaml_list("tools_allowed", policy["tools_allowed"]))
    out.append(_yaml_list("tools_denied", policy["tools_denied"]))
    models = policy["models"]
    out.append(f"models:\n  prefer: [{', '.join(models['prefer'])}]\n"
               f"  fallback: [{', '.join(models['fallback'])}]\n"
               f"  forbid: [{', '.join(models['forbid'])}]\n")
    out.append(f"citations: {policy['citations']}\n")
    out.append(f"refusal_policy: {policy['refusal_policy']}\n")
    out.append(f"honesty: {', '.join(policy['honesty'])}\n")
    out.append(f"escalation: {policy['escalation']}\n")
    budget = policy["loop_budget"]
    out.append(f"loop_budget: {{steps: {budget['steps']}, "
               f"tool_calls: {budget['tool_calls']}, "
               f"wall_clock_s: {budget['wall_clock_s']}}}\n")
    out.append(_yaml_list("verifier", policy["verifier"]))
    out.append(f"evals: {policy['evals']}\n")
    return "".join(out)


def dump_workstation(role_id: str, station: dict[str, Any]) -> str:
    out = ["# Presentation half of a Foundry-compiled bundle.\n",
           "# Cannot widen governance: the gate still refuses anything role.yaml denies.\n",
           f"role: {role_id}\n",
           f"title: {_yaml_scalar(station['title'])}\n"]
    if station.get("subtitle"):
        out.append(f"subtitle: {_yaml_scalar(station['subtitle'])}\n")
    out.append(f"persona: {_yaml_scalar(station['persona'])}\n")
    out.append(_yaml_list("panels", station["panels"]))
    out.append(_yaml_list("artifacts", station["artifacts"]))
    out.append(f"uploads:\n  hint: {_yaml_scalar(station['uploads'].get('hint', ''))}\n")
    out.append(f"todo:\n  default_view: {station['todo']['default_view']}\n"
               f"  can_assign: {str(station['todo']['can_assign']).lower()}\n")
    gate = station["plan_gate"]
    out.append(f"plan_gate:\n  require_plan_approval: {gate['require_plan_approval']}\n"
               f"  allow_step_editing: {str(gate['allow_step_editing']).lower()}\n")
    return "".join(out)

# --- install / approve ------------------------------------------------------
def _atomic_write(path, text: str) -> None:
    """Write via a temp file and os.replace.

    A half-written role.yaml is a bundle the loader will reject on the next
    request, which would take the whole role library offline until someone
    noticed. os.replace is atomic on the same filesystem, so a reader sees
    either the old file or the new one, never a truncated one.
    """
    tmp = path.with_name(path.name + ".foundry-tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def install_draft(draft: DraftResult) -> dict[str, Any]:
    """Write a compiled draft to disk. Never overwrites an existing bundle.

    Returns a summary for the audit record. The caller owns logging: this module
    has no opinion about audit policy, so the HTTP layer controls the actor and
    the event vocabulary.
    """
    target = config.ROLES_DIR / draft.role_id
    if target.exists():
        raise DraftError(f"'{draft.role_id}' already exists on disk")
    try:
        target.mkdir(parents=True)
    except OSError as exc:
        raise DraftError(f"could not create roles/{draft.role_id}: {exc}") from exc
    try:
        _atomic_write(target / "role.yaml", dump_policy(draft.role_id, draft.policy))
        _atomic_write(target / "workstation.yaml",
                      dump_workstation(draft.role_id, draft.workstation))
    except OSError as exc:
        shutil.rmtree(target, ignore_errors=True)
        raise DraftError(f"could not write the bundle: {exc}") from exc

    # The compiled text must actually load. A draft the loader rejects would sit
    # on disk looking installable while every request silently skips it, so the
    # bundle is loaded back and removed on failure.
    try:
        bundle = roles.load_bundle(draft.role_id)
    except PolicyError as exc:
        shutil.rmtree(target, ignore_errors=True)
        raise DraftError(f"the compiled bundle did not load back: {exc}") from exc

    return {"role_id": draft.role_id, "version": bundle.policy.version,
            "status": bundle.policy.status, "autonomy": bundle.policy.autonomy,
            "policy_hash": bundle.policy.policy_hash,
            "tools_allowed": sorted(bundle.policy.tools_allowed),
            "reads": list(bundle.policy.reads),
            "selectable": bundle.policy.selectable}


def approve_bundle(role_id: str) -> dict[str, Any]:
    """Promote a draft to `approved`, making it selectable.

    Deliberately separate from installation: creating a bundle and granting it
    authority are different decisions, and an audit trail that merges them
    cannot answer the question a regulator actually asks, which is "who approved
    this role to read the safety SOPs".

    Only `draft` may be promoted, so an approved role cannot be silently
    re-approved over a later edit to its file.
    """
    if not roles._ROLE_ID_RE.fullmatch(role_id):
        raise DraftError("'role_id' is not a valid bundle name")
    path = config.ROLES_DIR / role_id / "role.yaml"
    if not path.is_file():
        raise DraftError(f"roles/{role_id}/role.yaml not found")
    text = path.read_text(encoding="utf-8")
    try:
        raw = yaml.safe_load(text) or {}
    except yaml.YAMLError as exc:
        raise DraftError(f"roles/{role_id}/role.yaml is not valid YAML") from exc
    if not isinstance(raw, dict):
        raise DraftError(f"roles/{role_id}/role.yaml is not a mapping")
    if raw.get("status") != "draft":
        raise DraftError(f"'{role_id}' is '{raw.get('status')}', not a draft")
    _atomic_write(path, "".join(
        "status: approved\n" if line.startswith("status:") else line
        for line in text.splitlines(keepends=True)))
    try:
        bundle = roles.load_bundle(role_id)
    except PolicyError as exc:
        raise DraftError(f"approval left the bundle unloadable: {exc}") from exc
    return {"role_id": role_id, "status": bundle.policy.status,
            "policy_hash": bundle.policy.policy_hash,
            "selectable": bundle.policy.selectable}

def _glob_root(pattern: str) -> str:
    """The literal directory prefix of a glob, up to its first wildcard.

    `SOP/secret/**` -> `SOP/secret/` and `SOP/**` -> `SOP/`. Comparing these
    roots answers the question the ceiling clamp actually cares about: could a
    read scope reach into a subtree another role already denies? Exact pattern
    equality cannot answer it, because `SOP/**` and `SOP/secret/**` are
    different strings covering the same files.
    """
    head = pattern.split("*", 1)[0].split("?", 1)[0]
    return head if head.endswith("/") else head + "/"