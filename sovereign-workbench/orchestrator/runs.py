"""Runs parked at the plan-approval gate.

A role whose ``workstation.yaml`` sets ``plan_gate.require_plan_approval``
(``always`` or ``writes_only``) must not start executing the moment the model
proposes a plan. The first request returns the routing decision and the plan,
parks the run here, and waits for an explicit operator decision.

This store is deliberately in-process and in-memory: the workbench is a single
workstation, and a parked plan is a short-lived human decision, not durable
state. It is bounded and time-limited so an abandoned plan cannot accumulate.
"""
from __future__ import annotations

import secrets
import threading
import time
from dataclasses import dataclass, field

PENDING_TTL_SECONDS = 15 * 60
MAX_PENDING = 32


@dataclass
class PendingRun:
    run_id: str
    actor: str
    persona: str
    policy_hash: str
    text: str
    attachments: list[dict] = field(default_factory=list)
    model: str = "auto"
    plan: list[str] = field(default_factory=list)
    reason: str = ""
    task_class: str = ""
    requires_approval: bool = True
    allow_step_editing: bool = False
    # The step budget the operator resolved for THIS run. It is stored rather
    # than re-derived at approval time because the operator may change it at the
    # gate, and because a parked plan must run under the budget that was shown
    # to them when they approved it.
    step_budget: int | None = None
    step_budget_source: str = "role_default"
    created_at: float = field(default_factory=time.time)

    @property
    def expired(self) -> bool:
        return (time.time() - self.created_at) > PENDING_TTL_SECONDS


class RunStore:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._pending: dict[str, PendingRun] = {}

    def _purge_locked(self) -> None:
        for run_id in [key for key, item in self._pending.items() if item.expired]:
            self._pending.pop(run_id, None)
        while len(self._pending) > MAX_PENDING:
            oldest = min(self._pending.values(), key=lambda item: item.created_at)
            self._pending.pop(oldest.run_id, None)

    def park(self, **fields) -> PendingRun:
        run = PendingRun(run_id=secrets.token_hex(8), **fields)
        with self._lock:
            self._purge_locked()
            self._pending[run.run_id] = run
        return run

    def take(self, run_id: str, actor: str) -> PendingRun | None:
        """Remove and return a parked run. Only its owner may claim it."""
        with self._lock:
            self._purge_locked()
            run = self._pending.get(run_id)
            if run is None or run.actor != actor:
                return None
            return self._pending.pop(run_id)

    def peek(self, run_id: str, actor: str) -> PendingRun | None:
        with self._lock:
            self._purge_locked()
            run = self._pending.get(run_id)
            return run if run and run.actor == actor else None

    def count(self) -> int:
        with self._lock:
            self._purge_locked()
            return len(self._pending)


RUNS = RunStore()
