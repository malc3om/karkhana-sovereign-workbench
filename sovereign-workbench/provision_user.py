import os
import sqlite3
import time
import secrets
import json
from orchestrator import config
from orchestrator.security import AuthStore, PASSWORD_HASHER

store = AuthStore(config.AUTH_DB)

username = "demo_user"
password = os.environ["SWB_DEMO_PASSWORD"]
display_name = "Demo User"
organisation = "Demo Org"
personas_json = json.dumps(["reviewer"])

password_hash = PASSWORD_HASHER.hash(password)
user_id = secrets.token_urlsafe(18)

with store._connect() as db:
    db.execute(
        """INSERT INTO users
           (user_id,username,display_name,organisation,password_hash,
            system_role,personas_json,created_at,active)
           VALUES (?,?,?,?,?, 'admin', ?, ?, 1)""",
        (user_id, username, display_name, organisation, password_hash,
         personas_json, int(time.time())),
    )

print(f"Created user: {username}")
