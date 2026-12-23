import sqlite3
import json
from orchestrator import config
from orchestrator.security import AuthStore

store = AuthStore(config.AUTH_DB)
personas_json = json.dumps(["inspection-drawing-reviewer", "internal-tools-engineer", "maintenance-approval-drafter"])

with store._connect() as db:
    db.execute(
        "UPDATE users SET personas_json = ? WHERE username = 'demo_user'",
        (personas_json,)
    )

print("Updated roles for demo_user")
