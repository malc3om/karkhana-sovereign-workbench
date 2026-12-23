"""FastAPI boundary tests using isolated on-disk state.

Run with: python -m unittest tests.test_api_security -v
"""
from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from orchestrator import audit, config, security
from orchestrator.agent.loop import _grounded_final
from orchestrator.main import app
from orchestrator.policy import load_policy
from orchestrator.security import AuthStore
from orchestrator.tools.exec_sandbox import _docker_command, _sandbox_path


class ApiSecurityTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        root = Path(self.temp.name)
        self.saved = {name: getattr(config, name) for name in (
            "WORKSPACE", "UPLOADS", "OUTPUTS", "AUTH_DB", "AUDIT_LOG", "KB_STORE")}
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

    def setup_admin(self, personas: list[str] | None = None) -> dict:
        self.setup_response = self.client.post("/api/auth/setup", json={
            "username": "local.admin", "display_name": "Local Admin",
            "organisation": "MRPL Test", "password": "correct-horse-battery-staple",
            "personas": personas or ["maintenance-approval-drafter"]})
        self.assertEqual(self.setup_response.status_code, 200, self.setup_response.text)
        return self.setup_response.json()

    def test_first_run_auth_csrf_and_single_admin(self) -> None:
        self.assertTrue(self.client.get("/api/auth/status").json()["setup_required"])
        self.assertEqual(self.client.get("/api/roles").status_code, 401)
        user = self.setup_admin()
        self.assertTrue(user["csrf_token"])
        cookie = next((item for item in self.setup_response.headers.get_list("set-cookie")
                       if item.startswith("swb_session=")), "")
        self.assertIn("HttpOnly", cookie)
        self.assertIn("SameSite=strict", cookie)
        status = self.client.get("/api/auth/status")
        self.assertTrue(status.json()["authenticated"])
        self.assertEqual(status.json()["csrf_token"], user["csrf_token"])
        repeat = self.client.post("/api/auth/setup", json={
            "username": "second.admin", "display_name": "Second Admin",
            "organisation": "Other", "password": "another-long-password"})
        self.assertEqual(repeat.status_code, 409)

    def test_provisioning_choice_is_recorded_and_never_downloads(self) -> None:
        """The provisioning step records a decision; it must not act on one.

        An override has to be visible in the evidence trail rather than absorbed
        silently, and the endpoint must not become a way to fetch weights: the
        PS describes an air-gapped deployment, so a pull here would contradict
        the product's own claim.
        """
        user = self.setup_admin()
        csrf = user["csrf_token"]
        ok = self.client.post("/api/audit/provision", headers={"X-CSRF-Token": csrf},
                              json={"action": "override",
                                    "models": ["qwen3:4b-instruct", "not-a-registry-id"]})
        self.assertEqual(ok.status_code, 200, ok.text)
        self.assertTrue(ok.json()["recorded"])
        # An id that is not in the registry is dropped, not stored: the record
        # is evidence about a real decision, so it must not carry junk. Audit
        # payload fields are flattened onto the record, not nested.
        record = ok.json()["record"]
        self.assertEqual(record["models"], ["qwen3:4b-instruct"])
        self.assertEqual(record["action"], "override")
        self.assertEqual(record["event"], "model_provisioning")

        trail = self.client.get("/api/audit?n=50").json()["records"]
        self.assertTrue(any(item.get("event") == "model_provisioning" for item in trail))

        # An action outside the enum is rejected outright.
        bad = self.client.post("/api/audit/provision", headers={"X-CSRF-Token": csrf},
                               json={"action": "download-everything", "models": []})
        self.assertEqual(bad.status_code, 422)

        # It is a mutation, so CSRF is enforced like any other.
        self.assertEqual(self.client.post(
            "/api/audit/provision", json={"action": "accepted", "models": []}).status_code, 403)

    def test_login_lockout_does_not_trap_a_local_operator(self) -> None:
        """Five wrong passwords must never lock out the operator on the box.

        Behind the edge proxy every request arrives from 127.0.0.1, so keying
        the limiter on the peer address puts every user in one bucket. A
        presenter who mistypes a password five times would then be refused for
        the whole window with no way back in short of editing files - and on
        stage that reads as a crash, not a lockout. Loopback is exempt, on both
        the check and the recording, since exempting only one would leave the
        bucket filling anyway.

        The test drives ``security`` directly with a real loopback peer rather
        than going through the client, because the TestClient presents the
        literal string "testclient" as the peer and is therefore correctly NOT
        exempt - which is the behaviour we want for anything that is not
        genuinely local.
        """
        self.setup_admin()

        class _Local:
            def __init__(self, host="127.0.0.1", forwarded=None):
                self.client = type("C", (), {"host": host})()
                self.headers = ({"x-forwarded-for": forwarded} if forwarded else {})

        local = _Local()
        for _ in range(8):
            security.record_login_failure(local)
            security.enforce_login_rate_limit(local)  # must never raise
        self.assertEqual(security._login_failures.get("127.0.0.1"), None,
                         "loopback failures were recorded, so a local operator can still be locked out")

        # A genuinely remote peer is still throttled - the exemption is scoped.
        remote = _Local(host="203.0.113.7")
        for _ in range(security._LOGIN_MAX_FAILURES):
            security.record_login_failure(remote)
        with self.assertRaises(Exception) as ctx:
            security.enforce_login_rate_limit(remote)
        self.assertEqual(getattr(ctx.exception, "status_code", None), 429)

        # And the real client path still works for a real login afterwards.
        again = self.client.post("/api/auth/login", json={
            "username": "local.admin", "password": "correct-horse-battery-staple"})
        self.assertEqual(again.status_code, 200, again.text)

    def test_forwarded_for_is_not_trusted_by_default(self) -> None:
        """X-Forwarded-For is attacker-controlled.

        Honouring it without an explicit operator opt-in would let anyone reset
        the rate-limit bucket per request by sending a random value, which
        removes the limiter entirely. It is only read when the operator declares
        the proxy trusted.
        """
        class _Req:
            client = type("C", (), {"host": "127.0.0.1"})()
            headers = {"x-forwarded-for": "203.0.113.9, 70.41.3.18"}

        with patch.dict("os.environ", {"SWB_TRUST_PROXY": "0"}):
            self.assertEqual(security.client_key(_Req()), "127.0.0.1")
        with patch.dict("os.environ", {"SWB_TRUST_PROXY": "1"}):
            self.assertEqual(security.client_key(_Req()), "203.0.113.9")

    def test_password_hash_concurrency_is_bounded(self) -> None:
        """An unauthenticated caller must not be able to multiply Argon2 memory.

        64 MiB at parallelism 2 is ~128 MiB and two threads per verification.
        Without a bound, sixteen concurrent logins cost the host two gigabytes -
        a denial of service that needs no credentials. The semaphore caps the
        number of hashes in flight, so the ceiling is the slot count rather
        than the request count.
        """
        self.assertIsInstance(security._HASH_SLOTS, type(__import__("threading").Semaphore(1)))
        self.assertTrue(security._HASH_SLOTS._value <= 4,
                        "hash concurrency is unbounded; a flood can exhaust RAM")
        # A non-existent user still hashes (timing parity) and still returns None.
        self.assertIsNone(self.store.verify_login("nobody-at-all", "whatever-password"))

    def test_first_run_auth_csrf_and_single_admin(self) -> None:
        self.assertTrue(self.client.get("/api/auth/status").json()["setup_required"])
        self.assertEqual(self.client.get("/api/roles").status_code, 401)
        user = self.setup_admin()
        self.assertTrue(user["csrf_token"])
        cookie = next((item for item in self.setup_response.headers.get_list("set-cookie")
                       if item.startswith("swb_session=")), "")
        self.assertIn("HttpOnly", cookie)
        self.assertIn("SameSite=strict", cookie)
        status = self.client.get("/api/auth/status")
        self.assertTrue(status.json()["authenticated"])
        self.assertEqual(status.json()["csrf_token"], user["csrf_token"])
        repeat = self.client.post("/api/auth/setup", json={
            "username": "second.admin", "display_name": "Second Admin",
            "organisation": "Other", "password": "another-long-password"})
        self.assertEqual(repeat.status_code, 409)
        # Logout requires CSRF, and after it the session is genuinely gone.
        self.assertEqual(self.client.post("/api/auth/logout").status_code, 403)
        self.assertEqual(self.client.post("/api/auth/logout",
                                          headers={"X-CSRF-Token": user["csrf_token"]}).status_code, 200)
        self.assertFalse(self.client.get("/api/auth/status").json()["authenticated"])

    def test_role_scope_upload_and_attachment_confinement(self) -> None:
        user = self.setup_admin(["maintenance-approval-drafter"])
        csrf = {"X-CSRF-Token": user["csrf_token"]}
        roles = self.client.get("/api/roles").json()["roles"]
        self.assertEqual([role["id"] for role in roles], ["maintenance-approval-drafter"])
        denied = self.client.post("/api/chat", headers=csrf, json={
            "text": "hello", "persona": "internal-tools-engineer",
            "model": "auto", "attachments": []})
        self.assertEqual(denied.status_code, 403)
        self.assertEqual(self.client.post("/api/upload", files={
            "file": ("notes.txt", b"approved", "text/plain")}).status_code, 403)
        upload = self.client.post("/api/upload", headers=csrf, files={
            "file": ("notes.txt", b"approved", "text/plain")})
        self.assertEqual(upload.status_code, 200, upload.text)
        attachment = upload.json()
        self.assertRegex(attachment["path"], r"^uploads/[0-9a-f]{32}_notes\.txt$")
        escaped = self.client.post("/api/chat", headers=csrf, json={
            "text": "read", "persona": "maintenance-approval-drafter", "model": "auto",
            "attachments": [{"id": attachment["id"], "path": "../secret.txt", "kind": "text"}]})
        self.assertEqual(escaped.status_code, 400)
        unsafe = self.client.post("/api/upload", headers=csrf, files={
            "file": ("../escape.txt", b"no", "text/plain")})
        self.assertEqual(unsafe.status_code, 400)

    def test_policy_grounding_sandbox_and_audit_boundaries(self) -> None:
        maintenance = load_policy("maintenance-approval-drafter")
        engineer = load_policy("internal-tools-engineer")
        self.assertEqual(maintenance.model_preferences, ("vision",))
        self.assertTrue(engineer.tool_decision(
            "write_file", {"path": "outputs/calc.py", "content": "x"})[0])
        self.assertFalse(engineer.tool_decision(
            "exec_sandbox", {"path": "uploads/untrusted.py"})[0])
        self.assertEqual(_sandbox_path("outputs/calc.py"), "outputs/calc.py")
        command = _docker_command("outputs/calc.py")
        self.assertIn("--network", command)
        self.assertIn("none", command)
        self.assertIn("--read-only", command)
        self.assertIn("no-new-privileges", command)
        self.assertNotIn("python", command)

        evidence = {"SOP/MECH/042": {"12"}}
        self.assertTrue(_grounded_final(
            "Approved [SOP/MECH/042, 12]", evidence, maintenance)[0])
        valid, reason = _grounded_final(
            "Wrong [SOP/MECH/042, 99]", evidence, maintenance)
        self.assertFalse(valid)
        self.assertIn("page not present", reason)

        config.AUDIT_LOG.write_text(json.dumps({"event": "legacy"}) + "\n", encoding="utf-8")
        first_chained = audit.log("test_one", actor="tester")
        second_chained = audit.log("test_two", actor="tester")
        self.assertEqual(second_chained["prev_hash"], first_chained["hash"])
        self.assertTrue(audit.verify()["valid"])
        lines = config.AUDIT_LOG.read_text(encoding="utf-8").splitlines()
        record = json.loads(lines[1])
        record["actor"] = "tampered"
        lines[0] = json.dumps(record, separators=(",", ":"))
        config.AUDIT_LOG.write_text("\n".join(lines) + "\n", encoding="utf-8")
        self.assertFalse(audit.verify()["valid"])
        config.AUDIT_LOG.write_text("{broken\n", encoding="utf-8")
        self.assertIn("malformed line", str(audit.verify()["failed_record"]))
        with self.assertRaises(RuntimeError):
            audit.log("must_not_append")

    def test_role_aware_model_override_is_bounded(self) -> None:
        from orchestrator.router.router import route
        from orchestrator.router import router as router_module
        policy = load_policy("maintenance-approval-drafter")
        with patch.object(router_module.config, "USE_LLM_JUDGE", False), \
             patch.object(router_module.config, "VRAM_BUDGET_GB", 16):
            decision = route(
                "draft an approval note", [],
                persona_preferences=list(policy.model_preferences),
                forbidden_capabilities=list(policy.model_forbidden))
        self.assertEqual(decision.model, "qwen3:14b")
        with patch.object(router_module.config, "USE_LLM_JUDGE", False), \
             patch.object(router_module.config, "VRAM_BUDGET_GB", 8):
            decision = route(
                "summarize this", [], requested_model="qwen3:14b",
                forbidden_capabilities=list(policy.model_forbidden))
        self.assertFalse(decision.override_applied)
        self.assertIsNotNone(decision.override_warning)

        from orchestrator.registry import ModelEntry, Registry
        only_tiny = Registry([ModelEntry(id="tiny", capabilities=["fast", "tiny"],
                                          rank=1, vram_gb=1)])
        with patch.object(router_module.config, "USE_LLM_JUDGE", False):
            blocked = route("hello", [], registry=only_tiny,
                            forbidden_capabilities=["tiny"])
        self.assertEqual(blocked.model, "")
        self.assertIn("forbids", blocked.reason)


if __name__ == "__main__":
    unittest.main(verbosity=2)
