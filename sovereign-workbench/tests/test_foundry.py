"""Role Foundry tests: the compiler's clamps and the HTTP boundary.

The security-relevant assertions here are the negative ones. A compiler that
writes role.yaml is a privilege-escalation surface, so the tests assert that
the escalations are refused, not only that the happy path works.
"""
from __future__ import annotations

import shutil
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from orchestrator import config, foundry, security
from orchestrator.main import app
from orchestrator.security import AuthStore


def _draft(**overrides) -> dict:
    base = {
        "role_id": "safety-auditor",
        "title": "Safety Auditor",
        "persona": "You review inspection findings against SOP clauses.",
        "owner": "MRPL Safety",
        "description": "Reads SOPs and reports discrepancies.",
        "reads": ["SOP/**"],
        "tools_allowed": ["read_file", "kb_search"],
    }
    base.update(overrides)
    return base


class CompilerClampTests(unittest.TestCase):
    """Unit-level clamps. No HTTP, no auth - pure input validation."""

    def setUp(self) -> None:
        self.saved = config.ROLES_DIR
        self.temp = tempfile.TemporaryDirectory()
        root = Path(self.temp.name)
        config.ROLES_DIR = root / "roles"
        shutil.copytree(Path(__file__).resolve().parent.parent / "roles",
                        config.ROLES_DIR)

    def tearDown(self) -> None:
        config.ROLES_DIR = self.saved
        self.temp.cleanup()

    def test_valid_draft_is_forced_to_draft_and_l1(self) -> None:
        draft = foundry.compile_draft(_draft(status="approved", autonomy="L3"))
        # A browser asking for more privilege than the form may grant is the
        # whole point of these assertions.
        self.assertEqual(draft.policy["status"], "draft")
        self.assertEqual(draft.policy["autonomy"], "L1")
        # `draft` is not in policy.SELECTABLE_STATUSES, so the gate will refuse
        # to run anything under it until approve_bundle promotes it.
        from orchestrator.policy import SELECTABLE_STATUSES
        self.assertNotIn(draft.policy["status"], SELECTABLE_STATUSES)

    def test_outbound_tool_never_grantable(self) -> None:
        for tool in ("web_fetch", "web_search", "http_post"):
            with self.assertRaises(foundry.DraftError):
                foundry.compile_draft(_draft(tools_allowed=[tool]))

    def test_unknown_tool_rejected(self) -> None:
        with self.assertRaises(foundry.DraftError):
            foundry.compile_draft(_draft(tools_allowed=["rm_minus_rf"]))

    def test_absolute_and_traversal_paths_rejected(self) -> None:
        for scope in ("/etc/passwd", "C:/Windows", "SOP/../../etc", "..", "~/.ssh"):
            with self.assertRaises(foundry.DraftError):
                foundry.compile_draft(_draft(reads=[scope]))

    def test_oversized_input_rejected(self) -> None:
        with self.assertRaises(foundry.DraftError):
            foundry.compile_draft(_draft(description="x" * 5000))

    def test_denied_wins_over_allowed(self) -> None:
        draft = foundry.compile_draft(
            _draft(tools_allowed=["read_file", "kb_search"],
                   tools_denied=["kb_search"]))
        self.assertNotIn("kb_search", draft.policy["tools_allowed"])
        self.assertIn("kb_search", draft.policy["tools_denied"])

    def test_ceiling_blocks_escalation(self) -> None:
        real = foundry.organisation_ceiling
        foundry.organisation_ceiling = lambda: {"tools": ["read_file"],
                                                 "denied_paths": []}
        try:
            with self.assertRaises(foundry.DraftError) as ctx:
                foundry.compile_draft(_draft(tools_allowed=["exec_sandbox"]))
            self.assertIn("ceiling", str(ctx.exception))
        finally:
            foundry.organisation_ceiling = real

    def test_ceiling_blocks_reading_a_denied_subtree(self) -> None:
        """A broad read scope must not launder a subtree another role denies."""
        real = foundry.organisation_ceiling
        foundry.organisation_ceiling = lambda: {
            "tools": ["read_file", "kb_search"],
            "denied_paths": ["SOP/secret/**"]}
        try:
            with self.assertRaises(foundry.DraftError):
                foundry.compile_draft(_draft(reads=["SOP/**"]))
            # Narrowing to a sibling subtree is still allowed.
            ok = foundry.compile_draft(_draft(reads=["SOP/public/**"]))
            self.assertEqual(ok.policy["reads"], ["SOP/public/**"])
        finally:
            foundry.organisation_ceiling = real

    def test_role_id_must_be_safe(self) -> None:
        for bad in ("../evil", "Upper", "with space", "a"):
            with self.assertRaises(foundry.DraftError):
                foundry.compile_draft(_draft(role_id=bad))

    def test_installed_bundle_is_not_selectable_until_approved(self) -> None:
        draft = foundry.compile_draft(_draft())
        info = foundry.install_draft(draft)
        self.assertEqual(info["status"], "draft")
        self.assertFalse(info["selectable"])
        approved = foundry.approve_bundle("safety-auditor")
        self.assertEqual(approved["status"], "approved")
        self.assertTrue(approved["selectable"])

    def test_approve_is_not_repeatable_and_install_never_overwrites(self) -> None:
        foundry.install_draft(foundry.compile_draft(_draft()))
        foundry.approve_bundle("safety-auditor")
        with self.assertRaises(foundry.DraftError):
            foundry.approve_bundle("safety-auditor")
        with self.assertRaises(foundry.DraftError):
            foundry.install_draft(foundry.compile_draft(_draft()))

    def test_emitted_yaml_round_trips_through_the_loader(self) -> None:
        foundry.install_draft(foundry.compile_draft(_draft()))
        text = (config.ROLES_DIR / "safety-auditor" / "role.yaml").read_text("utf-8")
        # The gate must be able to read back exactly what the compiler wrote.
        import yaml
        parsed = yaml.safe_load(text)
        self.assertEqual(parsed["role"], "safety-auditor")
        self.assertEqual(parsed["status"], "draft")
        self.assertIn("kb_search", parsed["tools_allowed"])

class FoundryApiTests(unittest.TestCase):
    """The HTTP boundary: who may compile, install and approve a role."""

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
        config.ROLES_DIR = root / "roles"
        for directory in (config.UPLOADS, config.OUTPUTS, config.AUTH_DB.parent,
                          config.AUDIT_LOG.parent, config.KB_STORE.parent):
            directory.mkdir(parents=True, exist_ok=True)
        shutil.copytree(Path(__file__).resolve().parent.parent / "roles",
                        config.ROLES_DIR)
        self.store = AuthStore(config.AUTH_DB)
        import orchestrator.main as main_module
        self.saved_stores = (security.STORE, main_module.STORE)
        security.STORE = self.store
        main_module.STORE = self.store
        security._login_failures.clear()
        self.client = TestClient(app)
        response = self.client.post("/api/auth/setup", json={
            "username": "local.admin", "display_name": "Local Admin",
            "organisation": "MRPL Test", "password": "correct-horse-battery-staple",
            "personas": ["inspection-drawing-reviewer"]})
        self.assertEqual(response.status_code, 200, response.text)
        self.csrf = response.json()["csrf_token"]

    def tearDown(self) -> None:
        self.client.close()
        import orchestrator.main as main_module
        security.STORE, main_module.STORE = self.saved_stores
        for name, value in self.saved.items():
            setattr(config, name, value)
        self.store.path.unlink(missing_ok=True)
        Path(str(self.store.path) + ".key").unlink(missing_ok=True)
        self.temp.cleanup()

    def _headers(self, csrf: bool = True) -> dict:
        return {"X-CSRF-Token": self.csrf} if csrf else {}

    def test_anonymous_cannot_reach_the_compiler(self) -> None:
        self.client.cookies.clear()
        self.assertEqual(self.client.get("/api/roles/catalogue").status_code, 401)

    def test_catalogue_is_admin_only(self) -> None:
        # The catalogue exposes the whole permission ceiling, so a member must
        # not be able to read it. A member is created directly in the store
        # because /api/auth/setup only ever creates the first administrator.
        import time
        from orchestrator.security import PASSWORD_HASHER
        with self.store._connect() as db:
            db.execute(
                "INSERT INTO users (user_id,username,display_name,organisation,"
                "password_hash,system_role,personas_json,created_at) "
                "VALUES (?,?,?,?,?,'member',?,?)",
                ("uid-member", "operator", "Operator", "MRPL Test",
                 PASSWORD_HASHER.hash("correct-horse-battery-staple"),
                 '["inspection-drawing-reviewer"]', int(time.time())))
        _principal, token, csrf = self.store.verify_login(
            "operator", "correct-horse-battery-staple")
        self.client.cookies.clear()
        self.client.cookies.set("swb_session", token)
        response = self.client.get("/api/roles/catalogue",
                                   headers={"X-CSRF-Token": csrf})
        self.assertEqual(response.status_code, 403, response.text)
        self.assertEqual(response.json()["error"]["code"], "ADMIN_REQUIRED")
        # A member may not compile either.
        self.assertEqual(self.client.post("/api/roles/draft", json=_draft(),
                                          headers={"X-CSRF-Token": csrf}).status_code, 403)
        self.assertEqual(self.client.post("/api/roles/approve",
                                          json={"role_id": "inspection-drawing-reviewer"},
                                          headers={"X-CSRF-Token": csrf}).status_code, 403)

    def test_draft_requires_csrf(self) -> None:
        response = self.client.post("/api/roles/draft", json=_draft())
        self.assertEqual(response.status_code, 403)

    def test_draft_compiles_without_writing(self) -> None:
        response = self.client.post("/api/roles/draft", json=_draft(),
                                    headers=self._headers())
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["policy"]["status"], "draft")
        self.assertIn("role_yaml", body)
        # Compiling must not have created anything on disk.
        self.assertFalse((config.ROLES_DIR / "safety-auditor").exists())

    def test_escalation_is_refused_at_the_boundary(self) -> None:
        response = self.client.post(
            "/api/roles/draft", json=_draft(tools_allowed=["exec_sandbox", "read_file"]),
            headers=self._headers())
        # exec_sandbox is held by an installed role, so this is allowed; the
        # refusal case is an outbound tool, which no ceiling can ever permit.
        self.assertIn(response.status_code, (200, 422))
        bad = self.client.post("/api/roles/draft", json=_draft(tools_allowed=["web_fetch"]),
                               headers=self._headers())
        self.assertEqual(bad.status_code, 422)
        self.assertEqual(bad.json()["error"]["code"], "DRAFT_REJECTED")

    def test_install_then_approve_lifecycle_is_audited(self) -> None:
        installed = self.client.post("/api/roles/install", json=_draft(),
                                     headers=self._headers())
        self.assertEqual(installed.status_code, 200, installed.text)
        self.assertFalse(installed.json()["installed"]["selectable"])
        approved = self.client.post("/api/roles/approve",
                                    json={"role_id": "safety-auditor"},
                                    headers=self._headers())
        self.assertEqual(approved.status_code, 200, approved.text)
        self.assertTrue(approved.json()["approved"]["selectable"])

        from orchestrator import audit as audit_mod
        events = [record["event"] for record in audit_mod.tail(200)]
        self.assertIn("role.installed", events)
        self.assertIn("role.approved", events)
        # The trail must name the administrator who granted authority, and the
        # chain must still verify afterwards.
        actors = {record.get("actor") for record in audit_mod.tail(200)
                  if record["event"] == "role.approved"}
        self.assertEqual(actors, {"local.admin"})
        self.assertTrue(audit_mod.verify()["valid"])  # chain intact after a governance write

    def test_install_writes_a_bundle_the_gate_can_load(self) -> None:
        self.client.post("/api/roles/install", json=_draft(), headers=self._headers())
        path = config.ROLES_DIR / "safety-auditor" / "role.yaml"
        self.assertTrue(path.is_file())
        from orchestrator.policy import load_policy
        policy = load_policy("safety-auditor")
        self.assertEqual(policy.status, "draft")
        self.assertIn("kb_search", policy.tools_allowed)

    def test_approve_rejects_an_unknown_role(self) -> None:
        response = self.client.post("/api/roles/approve",
                                    json={"role_id": "no-such-role"},
                                    headers=self._headers())
        self.assertEqual(response.status_code, 422)