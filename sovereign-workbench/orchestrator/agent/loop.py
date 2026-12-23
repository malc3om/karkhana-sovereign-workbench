"""Governed tool loop with explicit, inspectable decision events.

The UI receives plans, router reasons, policy decisions, tool calls, evidence,
and results. It never receives hidden model chain-of-thought.
"""
import json
import re
import time

from .. import audit
from ..llm import chat
from ..policy import PersonaPolicy
from ..tools import ALL_TOOLS
from .prompts import SYSTEM_TEMPLATE

_CITATION = re.compile(r"\[([^\],]+),\s*([^\]]+)\]")


def _extract_json(text: str):
    match = re.search(r"\{.*\}", text, re.S)
    if not match:
        return None
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        return None


def _evidence_pages(observation: str) -> dict[str, set[str]]:
    try:
        payload = json.loads(observation)
    except (json.JSONDecodeError, TypeError):
        return {}
    if not isinstance(payload, dict) or not isinstance(payload.get("evidence", []), list):
        return {}
    pages: dict[str, set[str]] = {}
    for item in payload.get("evidence", []):
        if not isinstance(item, dict):
            continue
        source = str(item.get("source", "")).strip()
        page = str(item.get("page", "")).strip()
        if source and page:
            pages.setdefault(source, set()).add(page)
    return pages


def _grounded_final(answer: str, evidence: dict[str, set[str]], policy: PersonaPolicy) -> tuple[bool, str]:
    if policy.citations != "required":
        return True, "citations optional for this role"
    citations = {(source.strip(), page.strip()) for source, page in _CITATION.findall(answer)}
    if not evidence:
        return False, "no approved evidence was retrieved; answer refused"
    if not citations:
        return False, "final answer has no [source, page] citations; answer refused"
    unknown_sources = {source for source, _ in citations if source not in evidence}
    if unknown_sources:
        return False, f"citation source not present in retrieved evidence: {sorted(unknown_sources)}"
    unknown_pages = sorted(f"{source}, {page}" for source, page in citations
                           if page not in evidence[source])
    if unknown_pages:
        return False, f"citation page not present in retrieved evidence: {unknown_pages}"
    return True, "citations match retrieved evidence sources and pages"


def run(task_id: str, decision, user_text: str, attachments: list[dict],
        policy: PersonaPolicy, actor: str, step_budget: int | None = None,
        step_budget_source: str = "role_default") -> list[dict]:
    """Execute the governed loop for one run.

    ``step_budget`` is the already-clamped ceiling the operator resolved (see
    ``policy.resolve_step_budget``). The loop must not re-read
    ``policy.max_steps`` here: doing so would silently discard a budget the
    operator deliberately lowered, and the step counter they were shown would
    stop being the step counter that actually ran.
    """
    max_steps = step_budget if step_budget and step_budget > 0 else policy.max_steps
    tools = [tool for tool in ALL_TOOLS
             if policy.tool_decision(tool.name, {})[0]]
    tool_docs = "\n".join(
        f"- {tool.name}: {tool.description} | args: {tool.args_schema}" for tool in tools)
    system = SYSTEM_TEMPLATE.format(
        task_class=decision.task_class, model=decision.model,
        reason=decision.reason, plan=" -> ".join(decision.plan), tool_docs=tool_docs,
        persona=policy.persona_id, policy_version=policy.version)
    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": _user_block(user_text, attachments)},
    ]
    events: list[dict] = []
    evidence: dict[str, set[str]] = {}
    tool_calls = 0
    deadline = time.monotonic() + policy.wall_clock_s
    if not decision.model:
        reason = getattr(decision, "reason", "no eligible local model")
        events.append({"type": "error", "code": "NO_ELIGIBLE_MODEL",
                       "error": "No enabled local model satisfies the task, hardware budget, and persona policy.",
                       "next": reason[:300]})
        audit.log("routing_blocked", task=task_id, actor=actor,
                  persona=policy.persona_id, reason=reason)
        return events
    audit.log("run_started", task=task_id, actor=actor, persona=policy.persona_id,
              policy_version=policy.version, policy_hash=policy.policy_hash,
              task_class=decision.task_class, model=decision.model,
              step_budget=max_steps, step_budget_source=step_budget_source,
              step_budget_role_ceiling=policy.max_steps)

    for step in range(1, max_steps + 1):
        remaining_s = deadline - time.monotonic()
        if remaining_s <= 0:
            events.append({"type": "error", "code": "WALL_CLOCK_EXHAUSTED",
                           "error": (f"Persona wall-clock budget reached "
                                     f"({policy.wall_clock_s}s)."),
                           "next": ("Raise loop_budget.wall_clock_s in the role bundle, or "
                                    "narrow the request.")})
            audit.log("budget_exhausted", task=task_id, actor=actor,
                      persona=policy.persona_id, budget="wall_clock_s",
                      limit=policy.wall_clock_s, step=step)
            return events
        events.append({"type": "step", "step": step, "model": decision.model,
                       "summary": f"Step {step}: decide the next governed action.",
                       "budget": {"step": step, "max_steps": max_steps,
                                  "step_budget_source": step_budget_source,
                                  "role_ceiling_steps": policy.max_steps,
                                  "tool_calls": tool_calls,
                                  "max_tool_calls": policy.max_tool_calls,
                                  "remaining_s": int(remaining_s),
                                  "wall_clock_s": policy.wall_clock_s}})
        try:
            raw = chat(decision.model, messages, temperature=0.2)
        except Exception as exc:  # noqa: BLE001
            audit.log("model_error", task=task_id, actor=actor, error=str(exc))
            events.append({"type": "error", "code": "MODEL_UNAVAILABLE",
                           "error": "The selected local model is unavailable.",
                           "next": "Stage the model locally or choose another compatible model."})
            return events
        parsed = _extract_json(raw)
        if parsed is None or "tool" not in parsed:
            answer = (parsed or {}).get("final") or raw.strip()
            grounded, reason = _grounded_final(answer, evidence, policy)
            if not grounded:
                refusal = ("I cannot answer this from the approved evidence available "
                           f"to {policy.persona_id}. {reason}.")
                events.append({"type": "grounding", "status": "refused", "reason": reason})
                audit.log("grounding_refused", task=task_id, actor=actor, reason=reason)
                events.append({"type": "final", "answer": refusal, "grounded": False})
                return events
            audit.log("final", task=task_id, actor=actor, steps=step,
                      grounded=True, answer=answer[:500])
            events.append({"type": "final", "answer": answer, "grounded": grounded})
            return events


        tool_name, args = parsed["tool"], parsed.get("args", {})
        if not isinstance(args, dict):
            allowed, reason = False, "tool arguments must be a JSON object"
        else:
            allowed, reason = policy.tool_decision(str(tool_name), args)
        events.append({"type": "policy_gate", "tool": tool_name,
                       "allowed": allowed, "reason": reason,
                       "policy_version": policy.version})
        audit.log("tool_gate", task=task_id, actor=actor, tool=tool_name,
                  allowed=allowed, reason=reason, policy_hash=policy.policy_hash)
        if not allowed:
            observation = f"ACTION BLOCKED: {reason}. Choose an allowed tool or ask the operator."
            events.append({"type": "blocked", "tool": tool_name, "reason": reason})
        else:
            tool_calls += 1
            if tool_calls > policy.max_tool_calls:
                observation = "ACTION BLOCKED: persona tool-call budget exhausted."
                events.append({"type": "blocked", "tool": tool_name, "reason": observation})
            else:
                tool = next((item for item in ALL_TOOLS if item.name == tool_name), None)
                if tool is None:
                    observation = f"error: unknown tool '{tool_name}'"
                else:
                    events.append({"type": "tool", "tool": tool_name, "args": args})
                    audit.log("tool_call", task=task_id, actor=actor,
                              tool=tool_name, args=args)
                    try:
                        result = tool.run(args)
                        observation = (result if isinstance(result, str) else
                                       json.dumps(result, ensure_ascii=False))
                    except Exception as exc:  # noqa: BLE001
                        observation = f"error: {type(exc).__name__}: {exc}"
                    for source, pages in _evidence_pages(observation).items():
                        evidence.setdefault(source, set()).update(pages)
                    events.append({"type": "observation", "tool": tool_name,
                                   "result": observation[:4000]})
                    audit.log("tool_result", task=task_id, actor=actor,
                              tool=tool_name, result=observation[:1000])
        messages.append({"role": "assistant", "content": raw})
        messages.append({"role": "user", "content": f"OBSERVATION:\n{observation}"})

    events.append({"type": "error", "code": "BUDGET_EXHAUSTED",
                   "error": f"Persona step budget reached ({max_steps}).",
                   "next": ("Raise loop_budget.steps in the role bundle, or narrow the "
                            "request so the plan fits the budget.")})
    audit.log("budget_exhausted", task=task_id, actor=actor,
              persona=policy.persona_id, budget="max_steps",
              limit=max_steps, tool_calls=tool_calls)
    return events


def _user_block(text: str, attachments: list[dict]) -> str:
    lines = [f"REQUEST:\n{text}"]
    if attachments:
        lines.append("ATTACHMENTS (workspace-relative logical paths):")
        lines += [f"- id={a.get('id')} path={a.get('path')} kind={a.get('kind')}"
                  for a in attachments]
    return "\n".join(lines)
