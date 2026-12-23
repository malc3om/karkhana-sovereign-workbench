"""NEW-T3 — pre-flight plan validator.

The router produces a plan before the agent loop starts. Historically that plan
was shown to the operator and then trusted: if it needed more tool calls than
the persona's budget allowed, or referenced a tool the role may not use, the
operator found out only after approving and the run died mid-flight.

This module validates the plan *before* approval and returns a verdict the UI
renders next to the approve button. It is deliberately deterministic and
dependency-free: a validator that guesses is worse than no validator, because
it manufactures false confidence in exactly the place the operator is asked to
trust the system.

What it checks
--------------
1. **Unknown tools** — a step naming a tool that does not exist in the registry.
2. **Policy-denied tools** — a step naming a tool the active role may not call.
3. **Step budget** — more steps than ``loop_budget.steps`` allows.
4. **Tool-call budget** — more tool steps than ``loop_budget.tool_calls`` allows.
5. **Write conflicts** — two steps writing the same artefact, which in a linear
   loop silently overwrites the first attempt and destroys the evidence trail.
6. **Dependency cycles** — steps may declare ``after=<other step>``; a cycle
   means the plan can never become executable no matter how long it runs.
7. **Critical path** — the longest dependency chain, estimated against
   ``wall_clock_s`` so the operator sees a plan that cannot finish in budget.

Verdicts: ``ok`` (proceed), ``warn`` (proceed, operator informed), ``blocked``
(do not start; the loop would fail or overrun).
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

_AFTER = re.compile(r"\bafter\s*=\s*([^,;]+)", re.I)
# Verb roots, matched so that `write_file` counts as a write but `rewrite` and
# `writes` do not. The lookahead allows an underscore so snake_case tool names
# are still recognised.
_WRITE_HINT = re.compile(r"(?<![a-z])(write|create|generate|render|save|emit|append)(?![a-z])", re.I)
_ARTEFACT = re.compile(r"\b([\w./-]+\.(?:docx|pptx|xlsx|csv|json|py|md|png|svg))\b", re.I)


@dataclass
class Preflight:
    """The verdict for one plan. Serialisable straight to a run event."""

    verdict: str = "ok"                     # ok | warn | blocked
    findings: list[dict] = field(default_factory=list)
    steps: int = 0
    tool_steps: int = 0
    unknown_tools: list[str] = field(default_factory=list)
    denied_tools: list[str] = field(default_factory=list)
    write_conflicts: list[str] = field(default_factory=list)
    cycles: list[list[str]] = field(default_factory=list)
    critical_path: list[str] = field(default_factory=list)
    est_s: int = 0
    budget: dict = field(default_factory=dict)
    summary: str = "plan not checked"

    @property
    def blocking(self) -> bool:
        return self.verdict == "blocked"

    def add(self, level: str, code: str, detail: str, **extra) -> None:
        self.findings.append({"level": level, "code": code, "detail": detail, **extra})
        if level == "block":
            self.verdict = "blocked"
        elif level == "warn" and self.verdict == "ok":
            self.verdict = "warn"

    def as_event(self) -> dict:
        return {"type": "plan_preflight", "verdict": self.verdict,
                "summary": self.summary, "findings": self.findings,
                "steps": self.steps, "tool_steps": self.tool_steps,
                "unknown_tools": self.unknown_tools,
                "denied_tools": self.denied_tools,
                "write_conflicts": self.write_conflicts,
                "cycles": self.cycles, "critical_path": self.critical_path,
                "est_s": self.est_s, "budget": self.budget}


def _referenced_tools(step: str, tool_names: set[str]) -> list[str]:
    """Registered tools a step names. Longest names first so `run_tests` wins."""
    found = []
    for name in sorted(tool_names, key=len, reverse=True):
        if re.search(rf"(?<![a-z0-9_]){re.escape(name)}(?![a-z0-9_])", step, re.I):
            found.append(name)
    return found


# A snake_case identifier that starts with one of these verbs is treated as a
# tool call even when it is not registered — that is how a typo like `kb_serch`
# or a removed tool like `gen_pdf` gets caught. Prose that merely contains the
# word "run" or "read" is not snake_case, so it is never flagged.
_TOOL_VERBS = ("read", "write", "list", "exec", "run", "gen", "kb", "ocr",
               "extract", "search", "delete", "move", "copy", "fetch")


def _unregistered_tools(step: str, tool_names: set[str]) -> list[str]:
    out = []
    for ident in re.findall(r"(?<![a-z0-9_])[a-z][a-z0-9]*(?:_[a-z0-9]+)+(?![a-z0-9_])",
                            step, re.I):
        low = ident.lower()
        if low in tool_names or low in out:
            continue
        if low.startswith(_TOOL_VERBS):
            out.append(low)
    return out


def _dependencies(steps: list[str]) -> dict[int, list[int]]:
    """Parse ``after=<step text>`` into an index graph."""
    deps: dict[int, list[int]] = {i: [] for i in range(len(steps))}
    for i, step in enumerate(steps):
        match = _AFTER.search(step)
        if not match:
            continue
        target = match.group(1).strip().strip("'\"").lower()
        for j, other in enumerate(steps):
            if j == i:
                continue
            if target in other.lower() or other.lower().strip() in target:
                deps[i].append(j)
    return deps


def _cycles(deps: dict[int, list[int]]) -> list[list[str]]:
    """Depth-first cycle detection. Returns each distinct cycle once."""
    cycles: list[list[str]] = []
    seen: set[tuple] = set()
    state = {node: 0 for node in deps}          # 0 unseen, 1 on stack, 2 done
    path: list[int] = []

    def visit(node: int) -> None:
        state[node] = 1
        path.append(node)
        for nxt in deps.get(node, []):
            if state.get(nxt, 0) == 1:
                cycle = path[path.index(nxt):]
                key = tuple(sorted(cycle))
                if key not in seen:
                    seen.add(key)
                    cycles.append(list(cycle))
            elif state.get(nxt, 0) == 0:
                visit(nxt)
        path.pop()
        state[node] = 2

    for node in sorted(deps):
        if state[node] == 0:
            visit(node)
    return cycles


def _rebuild(deps: dict[int, list[int]], depth) -> list[int]:
    """Walk the chain of most-deepest nodes so the UI can show an order."""
    if not deps:
        return []
    node = max(deps, key=lambda n: depth(n))
    chain = [node]
    guard = 0
    while deps.get(node) and guard <= len(deps):
        node = max(deps[node], key=lambda n: depth(n))
        if node in chain:
            break
        chain.append(node)
        guard += 1
    chain.reverse()
    return chain


def validate(plan: list[str], policy, tool_names: set[str] | None = None,
             per_step_seconds: int | None = None) -> Preflight:
    """Validate ``plan`` against the persona policy and the tool registry.

    ``policy`` is an ``orchestrator.policy.PersonaPolicy``. ``tool_names`` is
    the set of tools that actually exist; when omitted it is read from the
    registry so the validator never assumes a tool the host cannot run.
    """
    if tool_names is None:
        try:
            from .tools import ALL_TOOLS
            tool_names = {tool.name for tool in ALL_TOOLS}
        except Exception:  # noqa: BLE001 - validator must never block a run
            tool_names = set()

    steps = [str(s).strip() for s in (plan or []) if str(s).strip()]
    result = Preflight(steps=len(steps), budget={
        "steps": getattr(policy, "max_steps", None),
        "tool_calls": getattr(policy, "max_tool_calls", None),
        "wall_clock_s": getattr(policy, "wall_clock_s", None)})

    if not steps:
        result.add("warn", "empty_plan", "The plan has no steps; the loop will answer directly.")
        result.summary = "empty plan"
        return result

    # 1/2 — tool existence and persona permission, per step.
    tool_steps = 0
    for index, step in enumerate(steps):
        for name in _unregistered_tools(step, tool_names):
            if name not in result.unknown_tools:
                result.unknown_tools.append(name)
                result.add("warn", "unknown_tool",
                           f"Step {index + 1} names '{name}', which is not a registered "
                           "tool. The loop will have to improvise or ask the operator.",
                           step=index + 1, tool=name)
        for name in _referenced_tools(step, tool_names):
            try:
                allowed, reason = policy.tool_decision(name, {})
            except Exception as exc:  # noqa: BLE001
                allowed, reason = False, f"policy check failed: {exc}"
            if not allowed:
                if name not in result.denied_tools:
                    result.denied_tools.append(name)
                    result.add("block", "tool_denied",
                               f"Step {index + 1} needs '{name}', which the active role may "
                               f"not call: {reason}", step=index + 1, tool=name)
        if _referenced_tools(step, tool_names) or _unregistered_tools(step, tool_names):
            tool_steps += 1
        elif re.search(r"\b(run|execute|search|render|analyze|read|write)\b", step, re.I):
            tool_steps += 1
    result.tool_steps = tool_steps

    # 3/4 — budget fit.
    max_steps = getattr(policy, "max_steps", None)
    if max_steps is not None and len(steps) > max_steps:
        result.add("block", "step_budget",
                   f"The plan has {len(steps)} steps but the role budget allows {max_steps}. "
                   "The loop would stop before the last step.")
    max_tools = getattr(policy, "max_tool_calls", None)
    if max_tools is not None and tool_steps > max_tools:
        result.add("block", "tool_budget",
                   f"The plan needs about {tool_steps} tool calls but the role budget allows "
                   f"{max_tools}. Narrow the plan or raise loop_budget.tool_calls.")

    # 5 — two steps writing the same artefact means the first attempt is lost.
    writers: dict[str, list[int]] = {}
    for index, step in enumerate(steps):
        if not _WRITE_HINT.search(step):
            continue
        for artefact in _ARTEFACT.findall(step):
            writers.setdefault(artefact.lower(), []).append(index)
    for artefact, indices in writers.items():
        if len(indices) > 1:
            result.write_conflicts.append(artefact)
            result.add("warn", "write_conflict",
                       f"Steps {[i + 1 for i in indices]} all write '{artefact}'. The later "
                       "write replaces the earlier one and the audit trail loses the attempt.",
                       artefact=artefact, steps=[i + 1 for i in indices])

    # 6/7 — dependency graph, cycles, critical path, wall clock.
    deps = _dependencies(steps)
    result.cycles = _cycles(deps)
    for cycle in result.cycles:
        result.add("block", "dependency_cycle",
                   "Steps " + " -> ".join(str(i + 1) for i in cycle) +
                   " wait on each other. This plan can never become executable.",
                   cycle=[i + 1 for i in cycle])
    if not result.cycles:
        result.critical_path = [i + 1 for i in _rebuild(deps, _depth_fn(deps))]

    wall = getattr(policy, "wall_clock_s", None)
    seconds = per_step_seconds if per_step_seconds is not None else 12
    result.est_s = len(steps) * max(1, int(seconds))
    if wall is not None and result.est_s > wall:
        result.add("warn", "wall_clock_risk",
                   f"At ~{seconds}s per step this plan needs about {result.est_s}s of a "
                   f"{wall}s wall-clock budget. Long steps may be cut off mid-run.",
                   est_s=result.est_s, wall_clock_s=wall)

    if result.verdict == "ok":
        result.summary = (f"{len(steps)} steps, about {tool_steps} tool calls, "
                           f"~{result.est_s}s estimated — within budget.")
    elif result.verdict == "warn":
        result.summary = (f"{len(steps)} steps, about {tool_steps} tool calls. "
                           f"{len(result.findings)} issue(s) to review before approving.")
    else:
        result.summary = (f"{len(steps)} steps cannot run as written: "
                           f"{len(result.findings)} blocking issue(s). Edit the plan or deny it.")
    return result


def _depth_fn(deps: dict[int, list[int]]):
    memo: dict[int, int] = {}

    def depth(node: int, seen: frozenset = frozenset()) -> int:
        if node in memo:
            return memo[node]
        if node in seen:
            return 1
        best = 1 + max((depth(n, seen | {node}) for n in deps.get(node, [])), default=0)
        memo[node] = best
        return best

    return depth
