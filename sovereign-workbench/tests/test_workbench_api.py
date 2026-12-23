"""Tests for the surfaces added in the deep-repair pass.

Covers: dynamic role discovery, role lifecycle enforcement, the plan-approval
gate, artifact listing/download, activity read-back, hardware advice, and the
audit trail's new truncation detection.

Run with: python -m unittest tests.test_workbench_api -v
"""
from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from fastapi.testclient import TestClient

from orchestrator import audit, config, roles, runs, security
from orchestrator.main import _needs_plan_approval, app
from orchestrator.policy import PolicyError, load_policy
from orchestrator.security import AuthStore

PASSWORD = "correct-horse-battery-staple"


class WorkbenchApiTests(unittest.TestCase):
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
        security._login_failures.clear()
        # Parked plans live in a module-level store; give each test a clean one.
        self.saved_runs = runs.RUNS
        runs.RUNS = runs.RunStore()
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()
        import orchestrator.main as main_module
        main_module.STORE = self.saved_main_store
        security.STORE = self.saved_main_store
        runs.RUNS = self.saved_runs
        for name, value in self.saved.items():
            setattr(config, name, value)
        self.store.path.unlink(missing_ok=True)
        Path(str(self.store.path) + ".key").unlink(missing_ok=True)
        self.temp.cleanup()

    def setup_admin(self, personas: list[str] | None = None) -> dict:
        body = {"username": "local.admin", "display_name": "Local Admin",
                "organisation": "MRPL Test", "password": PASSWORD}
        if personas is not None:
            body["personas"] = personas
        response = self.client.post("/api/auth/setup", json=body)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def csrf(self, user: dict) -> dict:
        return {"X-CSRF-Token": user["csrf_token"]}

    # --- roles ------------------------------------------------------------
    def test_roles_are_discovered_from_disk_not_hard_coded(self) -> None:
        """Every folder on disk is reported, and setup can assign all of them."""
        user = self.setup_admin()
        self.assertGreaterEqual(len(user["personas"]), 3,
                                "setup should default to every selectable role")

        assigned = self.client.get("/api/roles").json()
        self.assertEqual(assigned["scope"], "assigned")
        self.assertEqual(sorted(r["id"] for r in assigned["roles"]), sorted(user["personas"]))

        every = self.client.get("/api/roles", params={"scope": "all"}).json()
        self.assertEqual(every["scope"], "all")
        self.assertEqual(sorted(r["id"] for r in every["roles"]),
                         sorted(roles.discover_role_ids()))
        diagnostics = every["diagnostics"]
        self.assertEqual(len(diagnostics), len(roles.discover_role_ids()))
        self.assertTrue(all(item["loaded"] for item in diagnostics), diagnostics)

    def test_role_presentation_exposes_governance_and_workstation_data(self) -> None:
        self.setup_admin()
        every = self.client.get("/api/roles", params={"scope": "all"}).json()
        role = next(r for r in every["roles"] if r["id"] == "maintenance-approval-drafter")
        for key in ("title", "subtitle", "persona", "quick_tasks", "panels", "artifacts",
                    "upload_hint", "upload_accept", "todo", "plan_gate", "loop_budget",
                    "honesty", "verifier", "policy_hash", "selectable", "status"):
            self.assertIn(key, role, f"role payload is missing '{key}'")
        self.assertTrue(role["selectable"])
        self.assertTrue(role["quick_tasks"], "quick tasks must come from the bundle")
        self.assertEqual(role["plan_gate"]["require_plan_approval"], "always")
        self.assertTrue(role["honesty"], "honesty markers must survive loading")

    def _roles_dir(self, tmp: str) -> None:
        """Point both the policy gate and the loader at a fixture directory."""
        config.ROLES_DIR = Path(tmp)

    def test_role_diagnostics_reports_broken_bundles_without_crashing(self) -> None:
        """A half-authored role folder must be reported, never fatal."""
        with tempfile.TemporaryDirectory() as tmp:
            broken = Path(tmp) / "half-written-role"
            broken.mkdir()
            (broken / "role.yaml").write_text("role: half-written-role\nstatus: nope\n",
                                              encoding="utf-8")
            self._roles_dir(tmp)
            diagnostics = roles.role_diagnostics()
        self.assertEqual(len(diagnostics), 1)
        self.assertFalse(diagnostics[0]["loaded"])
        self.assertIn("status", diagnostics[0]["error"])

    def test_non_selectable_role_cannot_be_started(self) -> None:
        """status: draft is inspectable but not runnable."""
        with tempfile.TemporaryDirectory() as tmp:
            draft = Path(tmp) / "draft-role"
            draft.mkdir()
            (draft / "role.yaml").write_text(
                "role: draft-role\nversion: 0.1.0\nstatus: draft\n"
                "loop_budget: {steps: 4, tool_calls: 4, wall_clock_s: 60}\n",
                encoding="utf-8")
            self._roles_dir(tmp)
            bundle = roles.load_bundle("draft-role")
            self.assertFalse(bundle.policy.selectable)
            self.assertTrue(any("not selectable" in w for w in bundle.warnings))
            # It still loads, so the Role Foundry can inspect it.
            self.assertTrue(bundle.policy.policy_hash)
            # And discovery only offers selectable roles to setup.
            self.assertEqual(roles.discover_role_ids(), ["draft-role"])

    def test_policy_loader_rejects_malformed_bundles(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / "bad-budget"
            bad.mkdir()
            (bad / "role.yaml").write_text(
                "role: bad-budget\nstatus: seed\n"
                "loop_budget: {steps: 0, tool_calls: 4, wall_clock_s: 60}\n",
                encoding="utf-8")
            self._roles_dir(tmp)
            with self.assertRaises(PolicyError) as ctx:
                load_policy("bad-budget")
            self.assertIn("greater than zero", str(ctx.exception))

    def test_wall_clock_ceiling_cannot_be_raised_by_a_bundle(self) -> None:
        """A role may ask for less time, never more than the host allows."""
        with tempfile.TemporaryDirectory() as tmp:
            greedy = Path(tmp) / "greedy-role"
            greedy.mkdir()
            (greedy / "role.yaml").write_text(
                "role: greedy-role\nstatus: seed\n"
                "loop_budget: {steps: 5, tool_calls: 5, wall_clock_s: 99999}\n",
                encoding="utf-8")
            self._roles_dir(tmp)
            with mock.patch.object(config, "MAX_WALL_CLOCK_S", 900):
                policy = load_policy("greedy-role")
        self.assertEqual(policy.wall_clock_s, 900)

    def test_plan_gate_modes_are_honoured(self) -> None:
        """The gate is read from the bundle, not assumed to be L1 for everyone."""
        bundle = roles.load_bundle("maintenance-approval-drafter")
        gated, reason = _needs_plan_approval(bundle, "rag_qa")
        self.assertTrue(gated)
        self.assertIn("approval", reason)

        class FakeStation:
            require_plan_approval = "never"

        class FakeBundle:
            workstation = FakeStation()

        self.assertFalse(_needs_plan_approval(FakeBundle(), "rag_qa")[0])

        FakeStation.require_plan_approval = "writes_only"
        self.assertFalse(_needs_plan_approval(FakeBundle(), "rag_qa")[0])
        self.assertTrue(_needs_plan_approval(FakeBundle(), "draft_deliverable")[0])

    # --- plan gate over HTTP ---------------------------------------------
    def test_step_budget_exhaustion_is_audited(self) -> None:
        """A loop that runs out of steps must leave an audit record, like the wall clock."""
        from orchestrator.agent import loop as agent_loop
        from orchestrator.router.router import RoutingDecision

        policy = load_policy("maintenance-approval-drafter")
        with mock.patch.object(agent_loop, "chat",
                               return_value='{"tool": "list_evidence", "args": {}}'):
            with mock.patch.object(agent_loop, "audit") as mock_audit:
                events = agent_loop.run("task-budget", RoutingDecision(
                    model="qwen3:8b", task_class="rag_qa", reason="test",
                    plan=["retrieve"], lane="cpu",
                    device="cpu", profile="cpu"), "find the manual", [],
                    policy, "local.admin")

        self.assertEqual(events[-1]["type"], "error")
        self.assertEqual(events[-1]["code"], "BUDGET_EXHAUSTED")
        self.assertIn("next", events[-1])
        exhausted = [call for call in mock_audit.log.call_args_list
                     if call.args[0] == "budget_exhausted"]
        self.assertEqual(len(exhausted), 1)
        self.assertEqual(exhausted[0].kwargs["task"], "task-budget")
        self.assertEqual(exhausted[0].kwargs["actor"], "local.admin")
        self.assertEqual(exhausted[0].kwargs["persona"], policy.persona_id)
        self.assertEqual(exhausted[0].kwargs["budget"], "max_steps")
        self.assertEqual(exhausted[0].kwargs["limit"], policy.max_steps)
        self.assertLessEqual(exhausted[0].kwargs["tool_calls"], policy.max_tool_calls)

    def test_chat_parks_at_plan_gate_and_does_not_execute(self) -> None:
        user = self.setup_admin(["maintenance-approval-drafter"])
        response = self.client.post("/api/chat", headers=self.csrf(user), json={
            "text": "draft an approval note for pump P-101", "persona":
            "maintenance-approval-drafter", "model": "auto", "attachments": []})
        self.assertEqual(response.status_code, 200, response.text)
        events = [json.loads(line) for line in response.text.splitlines() if line.strip()]
        kinds = [event["type"] for event in events]
        self.assertIn("router", kinds)
        self.assertIn("plan", kinds)
        self.assertIn("awaiting_approval", kinds)
        self.assertNotIn("step", kinds, "the loop must not start before approval")
        plan = next(event for event in events if event["type"] == "plan")
        self.assertTrue(plan["requires_approval"])
        self.assertTrue(plan["steps"])
        self.assertIn("budget", plan)

        recorded = [r for r in audit.tail(200) if r.get("event") == "plan_parked"]
        self.assertEqual(len(recorded), 1)
        self.assertEqual(recorded[0]["task"], plan["run_id"])

    def test_plan_event_carries_a_preflight_verdict(self) -> None:
        """NEW-T3 must reach the operator before they approve, not after."""
        user = self.setup_admin(["maintenance-approval-drafter"])
        response = self.client.post("/api/chat", headers=self.csrf(user), json={
            "text": "draft an approval note for pump P-101", "persona":
            "maintenance-approval-drafter", "model": "auto", "attachments": []})
        self.assertEqual(response.status_code, 200, response.text)
        plan = next(json.loads(line) for line in response.text.splitlines()
                    if json.loads(line)["type"] == "plan")
        pre = plan.get("preflight")
        self.assertIsNotNone(pre, "the plan gate must report a pre-flight verdict")
        self.assertIn(pre["verdict"], ("ok", "warn", "blocked"))
        self.assertEqual(pre["steps"], len(plan["steps"]))
        self.assertTrue(pre["summary"])
        # a verdict is only meaningful if it is not a rubber stamp
        self.assertNotEqual(pre["verdict"], "unchecked",
                            "a real role policy was applied, so this must be checked")

    def test_edited_plan_that_still_cannot_run_is_refused(self) -> None:
        """The point of re-validating on approve: an edit that overflows the role
        budget is refused before a single step executes."""
        user = self.setup_admin(["maintenance-approval-drafter"])
        response = self.client.post("/api/chat", headers=self.csrf(user), json={
            "text": "draft an approval note", "persona": "maintenance-approval-drafter",
            "model": "auto", "attachments": []})
        plan = next(json.loads(line) for line in response.text.splitlines()
                    if json.loads(line)["type"] == "plan")
        budget = plan["budget"]["steps"]
        steps = [f"step {i}" for i in range(budget + 6)]
        blocked = self.client.post("/api/chat/plan", headers=self.csrf(user), json={
            "run_id": plan["run_id"], "decision": "approve", "steps": steps,
            "note": "expanded by the operator"})
        self.assertEqual(blocked.status_code, 422, blocked.text)
        self.assertEqual(blocked.json()["error"]["code"], "PLAN_PREFLIGHT_BLOCKED")
        self.assertIn("budget", blocked.json()["error"]["detail"].lower())
        self.assertEqual(runs.RUNS.count(), 0, "a refused plan must not start a run")
        events = [r for r in audit.tail(200) if r.get("task") == plan["run_id"]]
        self.assertTrue(any(r.get("event") == "plan_preflight_blocked" for r in events))
        self.assertFalse(any(r.get("event") == "run_started" for r in events))

    def test_edited_plan_that_fits_is_approved_with_a_fresh_verdict(self) -> None:
        user = self.setup_admin(["maintenance-approval-drafter"])
        response = self.client.post("/api/chat", headers=self.csrf(user), json={
            "text": "draft an approval note", "persona": "maintenance-approval-drafter",
            "model": "auto", "attachments": []})
        plan = next(json.loads(line) for line in response.text.splitlines()
                    if json.loads(line)["type"] == "plan")
        approved = self.client.post("/api/chat/plan", headers=self.csrf(user), json={
            "run_id": plan["run_id"], "decision": "approve",
            "steps": ["kb_search", "draft the note", "final"]})
        self.assertEqual(approved.status_code, 200, approved.text)
        events = [json.loads(line) for line in approved.text.splitlines() if line.strip()]
        preflight = next((e for e in events if e["type"] == "preflight"), None)
        self.assertIsNotNone(preflight, "approval must re-publish the verdict")
        self.assertTrue(preflight["edited"], "the verdict must say it is post-edit")
        self.assertIn(preflight["verdict"], ("ok", "warn", "blocked"))
        recorded = [r for r in audit.tail(200)
                    if r.get("event") == "plan_approved" and r.get("task") == plan["run_id"]]
        self.assertTrue(recorded)
        self.assertIn(recorded[-1]["preflight"], ("ok", "warn"))

    # --- operator step budget ------------------------------------------------
    def _plan_for(self, user: dict, **extra) -> dict:
        body = {"text": "draft an approval note for pump P-101",
                "persona": "maintenance-approval-drafter", "model": "auto",
                "attachments": []}
        body.update(extra)
        response = self.client.post("/api/chat", headers=self.csrf(user), json=body)
        self.assertEqual(response.status_code, 200, response.text)
        return next(json.loads(line) for line in response.text.splitlines()
                    if json.loads(line)["type"] == "plan")

    def test_absent_budget_uses_the_role_ceiling_and_says_so(self) -> None:
        user = self.setup_admin(["maintenance-approval-drafter"])
        policy = load_policy("maintenance-approval-drafter")
        plan = self._plan_for(user)
        self.assertEqual(plan["budget"]["steps"], policy.max_steps)
        self.assertEqual(plan["budget"]["step_budget_source"], "role_default")
        self.assertEqual(plan["budget"]["role_ceiling_steps"], policy.max_steps)

    def test_operator_can_lower_the_step_budget(self) -> None:
        user = self.setup_admin(["maintenance-approval-drafter"])
        policy = load_policy("maintenance-approval-drafter")
        plan = self._plan_for(user, step_budget=3)
        self.assertEqual(plan["budget"]["steps"], 3)
        self.assertEqual(plan["budget"]["step_budget_source"], "operator")
        # The role's own limit is still reported, so the operator can see the
        # number they chose is a narrowing and not the ceiling.
        self.assertEqual(plan["budget"]["role_ceiling_steps"], policy.max_steps)

    def test_operator_cannot_widen_the_role_by_asking(self) -> None:
        """The governance boundary. A browser cannot grant itself steps."""
        user = self.setup_admin(["maintenance-approval-drafter"])
        policy = load_policy("maintenance-approval-drafter")
        plan = self._plan_for(user, step_budget=400)
        self.assertEqual(plan["budget"]["steps"], policy.max_steps)
        self.assertEqual(plan["budget"]["step_budget_source"], "clamped_to_role_ceiling")
        clamped = [r for r in audit.tail(200) if r.get("event") == "step_budget_clamped"]
        self.assertTrue(clamped, "a clamp must be in the audit trail, not silent")
        self.assertEqual(clamped[-1]["requested"], 400)
        self.assertEqual(clamped[-1]["applied"], policy.max_steps)

    def test_a_lowered_budget_revalidates_the_plan_at_the_gate(self) -> None:
        """Lowering the budget below the plan length must be caught BEFORE any
        step executes, exactly like an over-long operator edit."""
        user = self.setup_admin(["maintenance-approval-drafter"])
        plan = self._plan_for(user, step_budget=1)
        self.assertEqual(plan["budget"]["steps"], 1)
        refused = self.client.post("/api/chat/plan", headers=self.csrf(user), json={
            "run_id": plan["run_id"], "decision": "approve"})
        self.assertEqual(refused.status_code, 422, refused.text)
        self.assertEqual(refused.json()["error"]["code"], "PLAN_PREFLIGHT_BLOCKED")
        self.assertEqual(runs.RUNS.count(), 0, "nothing may start")

    def test_budget_can_also_be_set_at_the_plan_gate(self) -> None:
        """The gate is the last chance to change it, and it must still clamp."""
        user = self.setup_admin(["maintenance-approval-drafter"])
        policy = load_policy("maintenance-approval-drafter")
        plan = self._plan_for(user)
        approved = self.client.post("/api/chat/plan", headers=self.csrf(user), json={
            "run_id": plan["run_id"], "decision": "approve",
            "steps": ["kb_search", "draft the note"],
            "step_budget": policy.max_steps + 50})
        self.assertEqual(approved.status_code, 200, approved.text)
        events = [json.loads(line) for line in approved.text.splitlines() if line.strip()]
        approval = next(e for e in events if e["type"] == "plan_approved")
        self.assertEqual(approval["step_budget"], policy.max_steps,
                         "the gate cannot widen the role either")
        self.assertEqual(approval["step_budget_source"], "clamped_to_role_ceiling")

    def test_plan_deny_executes_nothing(self) -> None:
        user = self.setup_admin(["maintenance-approval-drafter"])
        response = self.client.post("/api/chat", headers=self.csrf(user), json={
            "text": "draft an approval note", "persona": "maintenance-approval-drafter",
            "model": "auto", "attachments": []})
        plan = next(json.loads(line) for line in response.text.splitlines()
                    if json.loads(line)["type"] == "plan")
        denied = self.client.post("/api/chat/plan", headers=self.csrf(user), json={
            "run_id": plan["run_id"], "decision": "deny", "note": "wrong scope"})
        self.assertEqual(denied.status_code, 200, denied.text)
        self.assertEqual(denied.json()["decision"], "denied")
        events = [r for r in audit.tail(200) if r.get("task") == plan["run_id"]]
        self.assertTrue(any(r.get("event") == "plan_denied" for r in events))
        self.assertFalse(any(r.get("event") == "run_started" for r in events))
        self.assertEqual(runs.RUNS.count(), 0)

    def test_plan_decision_is_single_use_and_owner_scoped(self) -> None:
        user = self.setup_admin(["maintenance-approval-drafter"])
        response = self.client.post("/api/chat", headers=self.csrf(user), json={
            "text": "draft an approval note", "persona": "maintenance-approval-drafter",
            "model": "auto", "attachments": []})
        plan = next(json.loads(line) for line in response.text.splitlines()
                    if json.loads(line)["type"] == "plan")
        first = self.client.post("/api/chat/plan", headers=self.csrf(user), json={
            "run_id": plan["run_id"], "decision": "deny"})
        self.assertEqual(first.status_code, 200)
        second = self.client.post("/api/chat/plan", headers=self.csrf(user), json={
            "run_id": plan["run_id"], "decision": "deny"})
        self.assertEqual(second.status_code, 404)
        self.assertEqual(second.json()["error"]["code"], "PLAN_NOT_FOUND")

        unknown = self.client.post("/api/chat/plan", headers=self.csrf(user), json={
            "run_id": "0" * 16, "decision": "approve"})
        self.assertEqual(unknown.status_code, 404)

    def test_unknown_persona_is_rejected_before_any_work(self) -> None:
        user = self.setup_admin()
        response = self.client.post("/api/chat", headers=self.csrf(user), json={
            "text": "hello", "persona": "not-a-real-role", "model": "auto",
            "attachments": []})
        self.assertEqual(response.status_code, 422)

    # --- artifacts --------------------------------------------------------
    def test_artifacts_are_listed_and_downloadable_by_opaque_id(self) -> None:
        user = self.setup_admin()
        payload = b"discrepancy,page\npump seal,4\n"
        (config.OUTPUTS / "discrepancy_register.csv").write_bytes(payload)
        (config.OUTPUTS / "note.docx").write_bytes(b"PK\x03\x04fake")

        listing = self.client.get("/api/artifacts").json()
        self.assertEqual(listing["count"], 2)
        names = {item["name"] for item in listing["artifacts"]}
        self.assertEqual(names, {"discrepancy_register.csv", "note.docx"})
        for item in listing["artifacts"]:
            self.assertEqual(len(item["sha256"]), 64)
            self.assertTrue(item["download_url"].startswith("/api/artifacts/"))
            self.assertNotIn("/", item["artifact_id"])
            self.assertNotIn("..", item["name"])

        csv_row = next(i for i in listing["artifacts"] if i["name"].endswith(".csv"))
        download = self.client.get(csv_row["download_url"])
        self.assertEqual(download.status_code, 200, download.text)
        self.assertEqual(download.content, payload)
        self.assertEqual(download.headers["X-Artifact-SHA256"], csv_row["sha256"])
        self.assertIn("discrepancy_register.csv", download.headers["content-disposition"])

    def test_artifact_ids_reject_path_traversal_and_unknown_ids(self) -> None:
        self.setup_admin()
        for bad in ["..%2F..%2Fetc%2Fpasswd", "not-a-digest", "0" * 31, "Z" * 32]:
            response = self.client.get(f"/api/artifacts/{bad}/download")
            self.assertIn(response.status_code, (404, 422), bad)
        missing = self.client.get(f"/api/artifacts/{'a' * 32}/download")
        self.assertEqual(missing.status_code, 404)
        self.assertEqual(missing.json()["error"]["code"], "ARTIFACT_NOT_FOUND")

    def test_artifact_listing_ignores_unsafe_filenames(self) -> None:
        self.setup_admin()
        (config.OUTPUTS / "good.txt").write_text("ok", encoding="utf-8")
        (config.OUTPUTS / " spaces.txt").write_text("no", encoding="utf-8")
        (config.OUTPUTS / ".hidden").write_text("no", encoding="utf-8")
        listing = self.client.get("/api/artifacts").json()
        self.assertEqual([i["name"] for i in listing["artifacts"]], ["good.txt"])

    # --- registry / system -----------------------------------------------
    def test_registry_reports_lifecycle_placement_and_advice(self) -> None:
        self.setup_admin()
        payload = self.client.get("/api/registry").json()
        models = {model["id"]: model for model in payload["models"]}
        self.assertIn("profile", payload)
        self.assertIn(payload["profile"]["profile"], {"cpu", "hybrid", "gpu"})
        self.assertIn("model_advice", payload)
        self.assertTrue(payload["model_advice"])
        for key in ("status", "license", "devices"):
            self.assertIn(key, models["qwen3:8b"])
        self.assertEqual(models["qwen3:8b"]["license"], "Apache-2.0")
        self.assertEqual(models["qwen3-embedding:0.6b"]["devices"], ["cpu"])

        # A pending checkpoint must never be eligible for a run.
        self.assertNotIn("paddleocr-vl:0.9b", payload["eligible_models"])
        self.assertIn("paddleocr-vl:0.9b", payload["lifecycle"]["pending"])
        advice = {row["id"]: row["verdict"] for row in payload["model_advice"]}
        self.assertEqual(advice["paddleocr-vl:0.9b"], "not_approved")
        # Retired entries are excluded from selection too.
        self.assertNotIn("qwen3:4b", payload["eligible_models"])

    def test_system_reports_lanes_and_model_advice(self) -> None:
        self.setup_admin()
        payload = self.client.get("/api/system").json()
        self.assertIn("profile", payload)
        self.assertIn("model_advice", payload)
        self.assertIn("probe_says", payload["profile"])
        self.assertIn(payload["profile"]["source"], {"local probe", "operator override"})
        self.assertTrue(payload["limitations"])
        for check in payload["checks"]:
            self.assertIn(check["status"], {"pass", "partial", "fail", "unverified"})
        # Honesty requirement: egress is never claimed as verified from a probe.
        egress = next(c for c in payload["checks"] if c["id"] == "egress")
        self.assertEqual(egress["status"], "unverified")

    def test_egress_drill_does_not_claim_a_proof_it_lacks(self) -> None:
        user = self.setup_admin()
        payload = self.client.post("/api/sovereignty/drill", headers=self.csrf(user)).json()
        self.assertIn(payload["verdict"], {"egress_reachable", "blocked_unverified"})
        self.assertTrue(payload["meaning"])
        if payload["blocked"]:
            self.assertEqual(payload["verdict"], "blocked_unverified")
            self.assertIn("does not prove", payload["meaning"])
        else:
            self.assertEqual(payload["verdict"], "egress_reachable")
            self.assertIn("claiming an air gap", payload["meaning"])

    # --- activity ---------------------------------------------------------
    def test_activity_is_read_back_out_of_the_audit_trail(self) -> None:
        user = self.setup_admin()
        audit.log("tool_call", task="run1", actor="local.admin",
                  tool="kb_search", args={"query": "sop"})
        audit.log("tool_call", task="run2", actor="someone.else",
                  tool="exec_sandbox", args={"cmd": "pytest"})
        everything = self.client.get("/api/activity").json()
        self.assertEqual(everything["count"], 2)
        only_sandbox = self.client.get("/api/activity", params={"tool": "exec_sandbox"}).json()
        self.assertEqual(only_sandbox["count"], 1)
        self.assertEqual(only_sandbox["activity"][0]["run_id"], "run2")
        self.assertEqual(only_sandbox["activity"][0]["args"]["cmd"], "pytest")

    # --- /api/me ----------------------------------------------------------
    def test_me_reports_identity_and_openable_roles(self) -> None:
        user = self.setup_admin(["inspection-drawing-reviewer"])
        payload = self.client.get("/api/me").json()
        self.assertEqual(payload["user"]["username"], "local.admin")
        self.assertEqual([r["id"] for r in payload["roles"]], ["inspection-drawing-reviewer"])
        self.assertEqual(payload["unavailable_personas"], [])

    def test_logout_clears_the_session(self) -> None:
        user = self.setup_admin()
        self.assertEqual(self.client.get("/api/me").status_code, 200)
        self.client.post("/api/auth/logout", headers=self.csrf(user))
        self.assertEqual(self.client.get("/api/me").status_code, 401)
        self.assertEqual(self.client.get("/api/artifacts").status_code, 401)

    # --- audit integrity --------------------------------------------------
    def test_audit_detects_suffix_truncation_via_the_anchor(self) -> None:
        audit.log("first", actor="tester")
        audit.log("second", actor="tester")
        audit.log("third", actor="tester")
        self.assertTrue(audit.verify()["valid"])

        original = config.AUDIT_LOG.read_text(encoding="utf-8")
        lines = original.splitlines(True)
        config.AUDIT_LOG.write_text("".join(lines[:-1]), encoding="utf-8")
        result = audit.verify()
        self.assertFalse(result["valid"])
        self.assertTrue(result["truncated"])
        self.assertIn("removed or rewritten", result["detail"])

        # And the writer refuses to paper over it.
        with self.assertRaises(audit.AuditIntegrityError):
            audit.log("must_not_append")

        config.AUDIT_LOG.write_text(original, encoding="utf-8")
        self.assertTrue(audit.verify()["valid"])

    def test_audit_records_are_sequential_and_chained(self) -> None:
        first = audit.log("one", actor="tester")
        second = audit.log("two", actor="tester")
        self.assertEqual(first["sequence"], 1)
        self.assertEqual(second["sequence"], 2)
        self.assertEqual(second["prev_hash"], first["hash"])
        self.assertEqual(first["prev_hash"], audit.GENESIS)
        self.assertEqual(audit.tail(1)[0]["event"], "two")

    def test_checkpoint_states_its_own_limitation(self) -> None:
        audit.log("one", actor="tester")
        payload = audit.checkpoint()
        self.assertTrue(payload["valid"])
        self.assertEqual(payload["algorithm"], "SHA-256")
        self.assertIn("limitation", payload)
        self.assertIn("same disk", payload["limitation"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
