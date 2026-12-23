"""Durable conversation history, so a run is not lost on refresh.

Scope
-----
This is deliberately the smallest thing that satisfies the operator need:
"where did I leave that run, and can I read it back". It stores the prompt,
the persona, the attachments and the transcript, per authenticated user.

What it is NOT
--------------
It is not chat memory fed back to the model. The agent loop is stateless by
design, and each run's grounding comes from the KB and the role's declared
scope, not from a transcript of previous turns. Replaying history into the
prompt would change what the workbench claims to be and would make runs
non-reproducible, which the audit story depends on. So a reopened
conversation shows you what happened; it does not resume the model.

Storage
-------
One JSON file per user under ``workspace/state/conversations/``. Chosen over
a database because this host is a single air-gapped workstation, and a new
dependency is a new thing that must prove it never phones home
(``00-LOCK.md`` rule 5).

Ownership
---------
Conversations belong to the user who created them. Every read and write is
scoped by the authenticated username, and the id is validated before any path
is built, so one user cannot address another's file.
"""
from __future__ import annotations

import json
import re
import time
import uuid

from . import config

_ID_RE = re.compile(r"^[0-9a-f]{32}$")
_USER_RE = re.compile(r"^[A-Za-z0-9._-]{1,64}$")
_MAX_CONVERSATIONS = 200
_MAX_MESSAGES = 500

# --- session snapshot limits -------------------------------------------------
# A session stores the run that produced it, not just the prose, so reopening
# one restores the timeline instead of a bare transcript. That means bounding
# it: a governed loop emits an observation per tool call and each observation is
# capped at 4000 characters upstream, so an unbounded copy would turn one user's
# history file into megabytes after a handful of runs.
#
# These are display limits, not integrity limits. The authoritative record of a
# run is the hash-chained audit log; this snapshot exists so the operator can
# re-read what they saw. Truncation is therefore recorded in the snapshot
# itself (see `_trim_events`) rather than being invisible.
_OBSERVATION_CHARS = 800
_MAX_EVENTS = 500
_MAX_PLAN_STEPS = 40
_MAX_ARTIFACTS = 40


class ConversationError(ValueError):
    """A conversation id or owner is malformed, or the target does not exist."""


def _root():
    root = config.WORKSPACE / "state" / "conversations"
    root.mkdir(parents=True, exist_ok=True)
    return root


def _user_file(username: str):
    if not _USER_RE.fullmatch(username):
        raise ConversationError("invalid username")
    return _root() / f"{username}.json"


def _check_id(conversation_id: str) -> str:
    if not _ID_RE.fullmatch(conversation_id or ""):
        raise ConversationError("invalid conversation id")
    return conversation_id


def _load(username: str) -> list:
    path = _user_file(username)
    if not path.is_file():
        return []
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        # A corrupt history file must not take the workbench down; the operator
        # still gets a working app, just without the old list.
        return []
    return data if isinstance(data, list) else []


def _save(username: str, items: list) -> None:
    path = _user_file(username)
    # Write-then-replace so an interrupted save cannot truncate the history.
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(items, indent=2, ensure_ascii=False), encoding="utf-8")
    temp.replace(path)



def list_conversations(username: str) -> list:
    """Newest first, without message bodies - the list view does not need them.

    Carries the session's headline facts (task class, model, run id, whether it
    produced anything) so a session list can label each row without loading every
    transcript. Same reasoning as Zed's thread list and Cline's task list: the
    index is cheap, the detail is fetched only when a session is opened.
    """
    out = []
    for item in _load(username):
        run = item.get("run") or {}
        out.append({
            "id": item.get("id"),
            "title": item.get("title") or "Untitled run",
            "persona": item.get("persona"),
            "created_at": item.get("created_at"),
            "updated_at": item.get("updated_at"),
            "message_count": len(item.get("messages") or []),
            "attachment_count": len(item.get("attachments") or []),
            "run_id": run.get("run_id", ""),
            "task_class": run.get("task_class", ""),
            "model": run.get("model", ""),
            "artifact_count": len(run.get("artifacts") or []),
            "step_count": run.get("event_count", 0),
            "grounded": run.get("grounded"),
        })
    out.sort(key=lambda row: row.get("updated_at") or "", reverse=True)
    return out


def get_conversation(username: str, conversation_id: str) -> dict:
    wanted = _check_id(conversation_id)
    for item in _load(username):
        if item.get("id") == wanted:
            return item
    raise ConversationError("conversation not found")


def _trim_events(events) -> list:
    """Bound a run event list, and say so in the result.

    Truncation is always visible in the snapshot, so the UI can tell the operator
    they are reading a bounded copy rather than the whole run. A silently
    shortened timeline would be a claim the workbench cannot back.
    """
    if not isinstance(events, list):
        return []
    kept = [dict(event) for event in events[:_MAX_EVENTS] if isinstance(event, dict)]
    # Observation text is the only unbounded field in practice; the structural
    # events (router, plan, policy_gate, step) are small and must survive whole.
    for event in kept:
        for key in ("result", "observation", "answer", "error", "next"):
            value = event.get(key)
            if isinstance(value, str) and len(value) > _OBSERVATION_CHARS:
                event[key] = value[:_OBSERVATION_CHARS] + "... (truncated)"
    return kept


def record_run(username: str, conversation_id: str, run: dict) -> dict:
    """Attach the run record to a session, so reopening it restores the timeline.

    Zed and Cline both restore the whole conversation, not just its text: a
    session that comes back as a bare transcript has lost the routing decision,
    the plan and the tool observations, which is most of what the operator was
    actually looking at. This stores that record next to the messages.

    It is a read-back snapshot, not the authority. The hash-chained audit log
    remains the record of what actually ran; this exists so the timeline can be
    re-rendered, and it is explicitly bounded and marked where it was cut.
    """
    wanted = _check_id(conversation_id)
    if not isinstance(run, dict):
        raise ConversationError("run record must be an object")
    items = _load(username)
    for item in items:
        if item.get("id") != wanted:
            continue
        raw_events = run.get("events")
        events = _trim_events(raw_events)
        snapshot = {
            "run_id": str(run.get("run_id", ""))[:64],
            "persona": str(run.get("persona", ""))[:64],
            "task_class": str(run.get("task_class", ""))[:64],
            "model": str(run.get("model", ""))[:120],
            "plan": [str(step)[:200] for step in (run.get("plan") or [])][:_MAX_PLAN_STEPS],
            "artifacts": [str(name)[:200]
                          for name in (run.get("artifacts") or [])][:_MAX_ARTIFACTS],
            "output_folder": str(run.get("output_folder", ""))[:64],
            "events": events,
            "event_count": len(events),
            "truncated_events": max(
                0, (len(raw_events) if isinstance(raw_events, list) else 0) - len(events)),
            "budget": run.get("budget") if isinstance(run.get("budget"), dict) else {},
            "grounded": run.get("grounded"),
            "recorded_at": time.time(),
        }
        item["run"] = snapshot
        item["updated_at"] = snapshot["recorded_at"]
        _save(username, items)
        return snapshot
    raise ConversationError("conversation not found")


def rename_conversation(username: str, conversation_id: str, title: str) -> dict:
    """Set a session's title.

    Sessions are named, not addressed by their opening prompt forever. Every
    session manager in this class of tool allows a rename, because the first
    prompt is a poor label for work that grew.
    """
    wanted = _check_id(conversation_id)
    cleaned = (title or "").strip()[:120]
    if not cleaned:
        raise ConversationError("title is required")
    items = _load(username)
    for item in items:
        if item.get("id") == wanted:
            item["title"] = cleaned
            item["updated_at"] = time.time()
            _save(username, items)
            return item
    raise ConversationError("conversation not found")


def new_conversation(username: str, title: str, persona: str,
                     attachments=None) -> dict:
    now = time.time()
    record = {
        "id": uuid.uuid4().hex,
        "title": (title or "Untitled run").strip()[:120],
        "persona": persona,
        "created_at": now,
        "updated_at": now,
        "attachments": attachments or [],
        "messages": [],
    }
    items = _load(username)
    items.insert(0, record)
    _save(username, items[:_MAX_CONVERSATIONS])
    return record


def append_message(username: str, conversation_id: str, role: str,
                   content: str, kind: str = "text") -> dict:
    """Append one turn and return the stored entry."""
    wanted = _check_id(conversation_id)
    if role not in {"user", "assistant", "system"}:
        raise ConversationError("invalid message role")
    items = _load(username)
    for item in items:
        if item.get("id") != wanted:
            continue
        entry = {"role": role, "kind": kind, "content": content[:20_000],
                 "at": time.time()}
        messages = item.setdefault("messages", [])
        messages.append(entry)
        if len(messages) > _MAX_MESSAGES:
            del messages[:-_MAX_MESSAGES]
        item["updated_at"] = entry["at"]
        _save(username, items)
        return entry
    raise ConversationError("conversation not found")


def touch(username: str, conversation_id: str, title: str = None) -> None:
    wanted = _check_id(conversation_id)
    items = _load(username)
    changed = False
    for item in items:
        if item.get("id") == wanted:
            item["updated_at"] = time.time()
            if title:
                item["title"] = title.strip()[:120]
            changed = True
            break
    if changed:
        _save(username, items)


def delete_conversation(username: str, conversation_id: str) -> None:
    wanted = _check_id(conversation_id)
    items = _load(username)
    remaining = [item for item in items if item.get("id") != wanted]
    if len(remaining) == len(items):
        raise ConversationError("conversation not found")
    _save(username, remaining)
