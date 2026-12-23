"""Tests for the two new server-side modules.

tokenize: the honest-reporting contract. The dangerous bug is not a wrong
number, it is a number that was never measured, so most of these assert on
`state` rather than on `tokens`.

conversations: ownership isolation. One user must never be able to address
another user's file, and a malformed id must never escape the state root.
"""
from __future__ import annotations

import dataclasses
import json
import os
import sys
import tempfile
import types
import unittest
from pathlib import Path
from unittest import mock

from fastapi.testclient import TestClient

from orchestrator.security import AuthStore

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from orchestrator import conversations, tokenize  # noqa: E402
from orchestrator import config  # noqa: E402
from orchestrator import policy as policy_mod  # noqa: E402
from orchestrator import security  # noqa: E402
from orchestrator.agent import loop as loop_mod  # noqa: E402
from orchestrator.main import app  # noqa: E402


class TokenInfoTests(unittest.TestCase):
    """A file with no countable text must say so, never invent a number."""

    def _temp(self, suffix: str, payload: bytes) -> Path:
        handle = tempfile.NamedTemporaryFile(suffix=suffix, delete=False)
        handle.write(payload)
        handle.close()
        self.addCleanup(os.unlink, handle.name)
        return Path(handle.name)

    def test_image_is_pending_not_guessed(self):
        path = self._temp(".png", b"\x89PNG\r\n\x1a\n" + b"0" * 64)
        result = tokenize.count_tokens(path, "png", ["some-model"])
        self.assertEqual(result["state"], "pending")
        self.assertIsNone(result["tokens"])

    def test_scanned_pdf_is_pending(self):
        path = self._temp(".pdf", b"%PDF-1.4 not really a pdf")
        result = tokenize.count_tokens(path, "pdf", ["some-model"])
        self.assertEqual(result["state"], "pending")
        self.assertIsNone(result["tokens"])

    def test_text_reports_the_tokenizer_count(self):
        path = self._temp(".txt", b"pump P-204A failed vibration check")
        response = mock.Mock(status_code=200)
        response.json.return_value = {"prompt_eval_count": 9, "embeddings": [[0.0]]}
        with mock.patch.object(tokenize.httpx, "post", return_value=response):
            result = tokenize.count_tokens(path, "txt", ["m"])
        self.assertEqual(result["state"], "counted")
        self.assertEqual(result["tokens"], 9)
        self.assertEqual(result["model"], "m")

    def test_model_failure_is_unavailable_not_zero(self):
        path = self._temp(".md", b"some text")
        with mock.patch.object(tokenize.httpx, "post",
                               side_effect=OSError("connection refused")):
            result = tokenize.count_tokens(path, "md", ["m1", "m2"])
        self.assertEqual(result["state"], "unavailable")
        self.assertIsNone(result["tokens"])
        # The reason names the last model tried, which is the one the operator
        # would act on; every candidate is attempted before giving up.
        self.assertIn("m2", result["reason"])

    def test_empty_text_is_zero_not_pending(self):
        path = self._temp(".txt", b"   \n")
        result = tokenize.count_tokens(path, "txt", ["m"])
        self.assertEqual(result["state"], "counted")
        self.assertEqual(result["tokens"], 0)



class ConversationTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self._root = Path(self._tmp.name)
        patcher = mock.patch.object(conversations.config, "WORKSPACE", self._root)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(self._tmp.cleanup)

    def test_roundtrip(self):
        record = conversations.new_conversation("anushka", "P-204A review",
                                                "inspection-drawing-reviewer")
        conversations.append_message("anushka", record["id"], "user", "check this")
        conversations.append_message("anushka", record["id"], "assistant", "done")
        listed = conversations.list_conversations("anushka")
        self.assertEqual(len(listed), 1)
        self.assertEqual(listed[0]["message_count"], 2)
        full = conversations.get_conversation("anushka", record["id"])
        self.assertEqual([m["role"] for m in full["messages"]], ["user", "assistant"])

    def test_users_cannot_read_each_other(self):
        record = conversations.new_conversation("anushka", "private", "role")
        with self.assertRaises(conversations.ConversationError):
            conversations.get_conversation("someone-else", record["id"])

    def test_users_cannot_write_to_each_other(self):
        record = conversations.new_conversation("anushka", "private", "role")
        with self.assertRaises(conversations.ConversationError):
            conversations.append_message("intruder", record["id"], "user", "x")

    def test_malformed_id_is_refused(self):
        conversations.new_conversation("anushka", "t", "role")
        for bad in ("../escape", "not-hex", "", "A" * 32):
            with self.assertRaises(conversations.ConversationError):
                conversations.get_conversation("anushka", bad)

    def test_malformed_username_is_refused(self):
        for bad in ("../x", "a/b", ""):
            with self.assertRaises(conversations.ConversationError):
                conversations.list_conversations(bad)

    def test_bad_role_is_refused(self):
        record = conversations.new_conversation("anushka", "t", "role")
        with self.assertRaises(conversations.ConversationError):
            conversations.append_message("anushka", record["id"], "root", "x")

    def test_delete(self):
        record = conversations.new_conversation("anushka", "t", "role")
        conversations.delete_conversation("anushka", record["id"])
        self.assertEqual(conversations.list_conversations("anushka"), [])

    def test_corrupt_file_does_not_crash(self):
        conversations._user_file("anushka").write_text("{not json", encoding="utf-8")
        self.assertEqual(conversations.list_conversations("anushka"), [])

    def test_history_file_is_valid_json_on_disk(self):
        record = conversations.new_conversation("anushka", "t", "role")
        raw = conversations._user_file("anushka").read_text(encoding="utf-8")
        self.assertEqual(json.loads(raw)[0]["id"], record["id"])


class SessionRecordTests(unittest.TestCase):
    """A session must restore the run, not just the prose.

    Zed and Cline both bring back the whole conversation when a thread or task is
    reopened. Storing only the prompt and the answer produces something that
    looks like a session in a list and is not one when opened, so these tests pin
    the parts of the run that have to survive.
    """

    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.saved = config.WORKSPACE
        config.WORKSPACE = Path(self.temp.name)
        self.addCleanup(lambda: setattr(config, "WORKSPACE", self.saved))
        self.addCleanup(self.temp.cleanup)

    def _session(self) -> dict:
        return conversations.new_conversation("anushka", "P-204A shutdown", "role")

    def test_run_record_is_stored_and_returned(self):
        record = self._session()
        events = [{"type": "router", "model": "qwen3:4b-instruct"},
                  {"type": "step", "step": 1},
                  {"type": "final", "answer": "done"}]
        conversations.record_run("anushka", record["id"], {
            "run_id": "abc123", "persona": "role", "task_class": "draft_deliverable",
            "model": "qwen3:4b-instruct", "plan": ["read", "write"],
            "artifacts": ["note.docx"], "output_folder": "P-204A",
            "events": events, "grounded": True})
        stored = conversations.get_conversation("anushka", record["id"])
        run = stored["run"]
        self.assertEqual(run["run_id"], "abc123")
        self.assertEqual(run["plan"], ["read", "write"])
        self.assertEqual(run["artifacts"], ["note.docx"])
        self.assertEqual(run["output_folder"], "P-204A")
        self.assertEqual(len(run["events"]), 3, "the timeline must come back whole")
        self.assertEqual(run["event_count"], 3)
        self.assertTrue(run["grounded"])

    def test_the_list_carries_headline_facts_without_the_transcript(self):
        record = self._session()
        conversations.record_run("anushka", record["id"], {
            "run_id": "r1", "task_class": "draft_deliverable", "model": "m",
            "events": [{"type": "final", "answer": "x"}]})
        row = conversations.list_conversations("anushka")[0]
        self.assertEqual(row["task_class"], "draft_deliverable")
        self.assertEqual(row["run_id"], "r1")
        self.assertEqual(row["step_count"], 1)
        self.assertNotIn("events", row, "the index stays cheap")
        self.assertNotIn("messages", row)

    def test_long_observations_are_truncated_and_the_cut_is_visible(self):
        record = self._session()
        conversations.record_run("anushka", record["id"], {
            "events": [{"type": "observation", "tool": "kb_search",
                        "result": "x" * 5000}]})
        run = conversations.get_conversation("anushka", record["id"])["run"]
        stored = run["events"][0]["result"]
        self.assertLess(len(stored), 5000)
        self.assertIn("truncated", stored)

    def test_structural_events_survive_trimming(self):
        """The routing decision and the plan are the small, essential events and
        must never be the thing that gets cut."""
        record = self._session()
        events = ([{"type": "router", "reason": "y" * 6000, "model": "m"}]
                  + [{"type": "observation", "result": "z" * 5000}])
        conversations.record_run("anushka", record["id"], {"events": events})
        run = conversations.get_conversation("anushka", record["id"])["run"]
        self.assertEqual(run["events"][0]["type"], "router")
        self.assertEqual(run["event_count"], 2)

    def test_an_oversized_event_list_is_cut_and_counted(self):
        record = self._session()
        many = [{"type": "step", "step": index} for index in range(1200)]
        conversations.record_run("anushka", record["id"], {"events": many})
        run = conversations.get_conversation("anushka", record["id"])["run"]
        self.assertEqual(run["event_count"], conversations._MAX_EVENTS)
        self.assertGreater(run["truncated_events"], 0,
                           "a shortened snapshot must admit it was shortened")

    def test_a_session_with_no_run_record_reads_as_absent_not_empty(self):
        record = self._session()
        self.assertIsNone(conversations.get_conversation("anushka", record["id"]).get("run"))

    def test_recording_a_run_for_someone_elses_session_is_refused(self):
        record = self._session()
        with self.assertRaises(conversations.ConversationError):
            conversations.record_run("intruder", record["id"], {"events": []})

    def test_rename_sets_the_title_and_touches_the_record(self):
        record = self._session()
        renamed = conversations.rename_conversation(
            "anushka", record["id"], "P-204A shutdown note")
        self.assertEqual(renamed["title"], "P-204A shutdown note")
        self.assertEqual(
            conversations.list_conversations("anushka")[0]["title"],
            "P-204A shutdown note")

    def test_rename_refuses_an_empty_title(self):
        record = self._session()
        for bad in ("", "   "):
            with self.assertRaises(conversations.ConversationError):
                conversations.rename_conversation("anushka", record["id"], bad)

    def test_rename_cannot_cross_users(self):
        record = self._session()
        with self.assertRaises(conversations.ConversationError):
            conversations.rename_conversation("intruder", record["id"], "mine now")


class SessionApiTests(unittest.TestCase):
    """The session endpoints, over the real HTTP boundary with real auth."""

    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        root = Path(self.temp.name)
        self.saved = {name: getattr(config, name) for name in (
            "WORKSPACE", "UPLOADS", "OUTPUTS", "AUTH_DB", "AUDIT_LOG", "KB_STORE",
            "ROLES_DIR")}
        config.WORKSPACE = root / "workspace"
        config.UPLOADS = config.WORKSPACE / "uploads"
        config.OUTPUTS = config.WORKSPACE / "outputs"
        config.AUTH_DB = config.WORKSPACE / "state" / "auth.sqlite3"
        config.AUDIT_LOG = root / "logs" / "audit.jsonl"
        config.KB_STORE = root / "kb" / "store.jsonl"
        for directory in (config.UPLOADS, config.OUTPUTS, config.AUTH_DB.parent,
                          config.AUDIT_LOG.parent, config.KB_STORE.parent):
            directory.mkdir(parents=True, exist_ok=True)
        self.store = AuthStore(config.AUTH_DB)
        security.STORE = self.store
        import orchestrator.main as main_module
        self.saved_main_store = main_module.STORE
        main_module.STORE = self.store
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()
        import orchestrator.main as main_module
        main_module.STORE = self.saved_main_store
        security.STORE = self.saved_main_store
        for name, value in self.saved.items():
            setattr(config, name, value)
        self.store.path.unlink(missing_ok=True)
        Path(str(self.store.path) + ".key").unlink(missing_ok=True)
        self.temp.cleanup()

    def _login(self) -> dict:
        user = self.client.post("/api/auth/setup", json={
            "username": "local.admin", "display_name": "Local Admin",
            "organisation": "MRPL Test", "password": "correct-horse-battery-staple",
        })
        self.assertEqual(user.status_code, 200, user.text)
        return user.json()

    def _csrf(self, user: dict) -> dict:
        return {"X-CSRF-Token": user["csrf_token"]}

    def _session(self, user: dict) -> str:
        created = self.client.post("/api/conversations", headers=self._csrf(user), json={
            "title": "P-204A shutdown", "persona": "maintenance-approval-drafter"})
        self.assertEqual(created.status_code, 200, created.text)
        return created.json()["id"]

    def test_a_run_round_trips_through_the_session(self) -> None:
        """The whole point: post a run, read the session back, get the timeline."""
        user = self._login()
        csrf = self._csrf(user)
        cid = self._session(user)
        saved = self.client.post(f"/api/conversations/{cid}/run", headers=csrf, json={
            "run_id": "run-abc", "persona": "maintenance-approval-drafter",
            "task_class": "draft_deliverable", "model": "qwen3:4b-instruct",
            "plan": ["kb_search", "draft", "final"],
            "artifacts": ["note.docx"], "output_folder": "P-204A",
            "events": [{"type": "router", "model": "qwen3:4b-instruct"},
                       {"type": "final", "answer": "the note is ready"}],
            "grounded": True})
        self.assertEqual(saved.status_code, 200, saved.text)
        self.assertEqual(saved.json()["event_count"], 2)

        read = self.client.get(f"/api/conversations/{cid}")
        self.assertEqual(read.status_code, 200, read.text)
        run = read.json()["run"]
        self.assertEqual(run["plan"], ["kb_search", "draft", "final"])
        self.assertEqual(len(run["events"]), 2)
        self.assertEqual(run["artifacts"], ["note.docx"])
        self.assertTrue(run["grounded"])

        row = self.client.get("/api/conversations").json()["conversations"][0]
        self.assertEqual(row["task_class"], "draft_deliverable")
        self.assertEqual(row["step_count"], 2)
        self.assertNotIn("events", row, "the index must stay cheap")

    def test_recording_a_run_requires_csrf(self) -> None:
        user = self._login()
        cid = self._session(user)
        refused = self.client.post(f"/api/conversations/{cid}/run", json={"events": []})
        self.assertEqual(refused.status_code, 403, refused.text)

    def test_rename_requires_csrf_and_rejects_an_empty_title(self) -> None:
        user = self._login()
        csrf = self._csrf(user)
        cid = self._session(user)
        self.assertEqual(
            self.client.patch(f"/api/conversations/{cid}",
                              json={"title": "no csrf"}).status_code, 403)
        empty = self.client.patch(f"/api/conversations/{cid}", headers=csrf,
                                  json={"title": "   "})
        self.assertEqual(empty.status_code, 400, empty.text)
        renamed = self.client.patch(f"/api/conversations/{cid}", headers=csrf,
                                    json={"title": "P-204A shutdown note"})
        self.assertEqual(renamed.status_code, 200, renamed.text)
        self.assertEqual(renamed.json()["title"], "P-204A shutdown note")

    def test_a_run_for_a_missing_session_is_a_404(self) -> None:
        user = self._login()
        missing = self.client.post(f"/api/conversations/{'a' * 32}/run",
                                   headers=self._csrf(user), json={"events": []})
        self.assertEqual(missing.status_code, 404, missing.text)


if __name__ == "__main__":
    unittest.main()

    def test_candidate_models_are_deduplicated(self):
        models = tokenize._candidate_models("dup")
        self.assertEqual(len(models), len(set(models)))


class StepBudgetResolutionTests(unittest.TestCase):
    """The step budget is operator-settable, but the role bundle is the ceiling.

    The dangerous bug here is not a wrong number reaching the loop; it is the
    browser being able to RAISE a role's authority by asking. Every test below
    pins one side of that boundary.
    """

    def _policy(self, steps: int = 12) -> policy_mod.PersonaPolicy:
        return dataclasses.replace(
            policy_mod.load_policy("maintenance-approval-drafter"), max_steps=steps)

    def test_no_request_uses_the_role_bundle_verbatim(self):
        effective, source = policy_mod.resolve_step_budget(self._policy(), None)
        self.assertEqual(effective, 12)
        self.assertEqual(source, "role_default")

    def test_operator_may_lower_the_budget(self):
        effective, source = policy_mod.resolve_step_budget(self._policy(), 4)
        self.assertEqual(effective, 4)
        self.assertEqual(source, "operator")

    def test_operator_may_equal_the_ceiling(self):
        effective, source = policy_mod.resolve_step_budget(self._policy(), 12)
        self.assertEqual(effective, 12)
        self.assertEqual(source, "operator")

    def test_operator_cannot_raise_the_ceiling(self):
        """The whole point. A client asking for 500 gets the role's own limit."""
        effective, source = policy_mod.resolve_step_budget(self._policy(), 500)
        self.assertEqual(effective, 12)
        self.assertEqual(source, "clamped_to_role_ceiling")

    def test_a_clamp_is_reported_as_a_clamp(self):
        """A silently reduced budget and an honoured one must not look alike in
        the audit trail, or the record overstates what the operator was granted."""
        _, clamped = policy_mod.resolve_step_budget(self._policy(), 99)
        _, honoured = policy_mod.resolve_step_budget(self._policy(), 5)
        self.assertNotEqual(clamped, honoured)

    def test_zero_and_negative_clamp_to_one(self):
        for bad in (0, -5):
            effective, source = policy_mod.resolve_step_budget(self._policy(), bad)
            self.assertEqual(effective, 1)
            self.assertEqual(source, "clamped_to_minimum")

    def test_ceiling_of_one_cannot_be_widened(self):
        effective, _ = policy_mod.resolve_step_budget(self._policy(1), 40)
        self.assertEqual(effective, 1)


class LoopHonoursTheBudgetTests(unittest.TestCase):
    """The loop must run under the resolved budget, not re-read the bundle."""

    def _policy(self) -> policy_mod.PersonaPolicy:
        return dataclasses.replace(
            policy_mod.load_policy("maintenance-approval-drafter"), max_steps=12)

    def _decision(self):
        return types.SimpleNamespace(
            task_class="draft_deliverable", model="qwen3:4b-instruct",
            reason="test", plan=["step one"])

    def test_loop_uses_the_resolved_budget_not_the_policy_ceiling(self):
        """If the loop ignored step_budget, a lowered limit would be cosmetic."""
        def never(*_args, **_kwargs):
            # A tool call with no final answer, so the loop keeps going until the
            # budget stops it.
            return '{"tool": "kb_search", "args": {"query": "x"}}'

        with mock.patch("orchestrator.agent.loop.chat", side_effect=never), \
             mock.patch("orchestrator.agent.loop.audit"):
            events = loop_mod.run("task-1", self._decision(), "do a thing", [],
                                  self._policy(), "tester", step_budget=2,
                                  step_budget_source="operator")

        exhausted = [e for e in events if e.get("code") == "BUDGET_EXHAUSTED"]
        self.assertEqual(len(exhausted), 1,
                         "the loop must stop on the resolved budget")
        self.assertIn("(2)", exhausted[0]["error"])
        steps = [e for e in events if e.get("type") == "step"]
        self.assertEqual(len(steps), 2, "two steps ran, not twelve")
        self.assertEqual(steps[0]["budget"]["max_steps"], 2)
        self.assertEqual(steps[0]["budget"]["role_ceiling_steps"], 12)
        self.assertEqual(steps[0]["budget"]["step_budget_source"], "operator")

    def test_resolved_budget_is_recorded_in_the_audit_trail(self):
        with mock.patch("orchestrator.agent.loop.chat",
                        return_value='{"final": "done"}'), \
             mock.patch("orchestrator.agent.loop.audit") as audit_log:
            loop_mod.run("task-2", self._decision(), "hi", [], self._policy(),
                         "tester", step_budget=3, step_budget_source="operator")
        started = [c for c in audit_log.log.call_args_list
                   if c.kwargs.get("step_budget") == 3]
        self.assertTrue(started, "run_started must record the applied budget")
        self.assertEqual(started[0].kwargs["step_budget_source"], "operator")
        self.assertEqual(started[0].kwargs["step_budget_role_ceiling"], 12)

    def test_absent_budget_falls_back_to_the_policy_ceiling(self):
        with mock.patch("orchestrator.agent.loop.chat",
                        return_value='{"final": "done"}'), \
             mock.patch("orchestrator.agent.loop.audit"):
            events = loop_mod.run("task-3", self._decision(), "hi", [],
                                  self._policy(), "tester")
        step = next(e for e in events if e.get("type") == "step")
        self.assertEqual(step["budget"]["max_steps"], 12)
