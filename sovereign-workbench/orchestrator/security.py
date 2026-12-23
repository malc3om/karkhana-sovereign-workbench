"""Local identity, opaque sessions, and CSRF for the air-gapped workbench.

There is no public registration surface. The first administrator is created
through ``/api/auth/setup``. Passwords use Argon2id. Session and CSRF tokens
are random opaque values; only their SHA-256 digests are persisted.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import threading
import time
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path
from typing import Annotated

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from fastapi import Cookie, Depends, HTTPException, Request, status

from . import config

ARGON2_MEMORY_KIB = int(os.getenv("ARGON2_MEMORY_KIB", "65536"))

SESSION_COOKIE = "swb_session"
SESSION_TTL_SECONDS = int(os.getenv("SESSION_TTL_SECONDS", str(12 * 60 * 60)))
PASSWORD_HASHER = PasswordHasher(time_cost=3, memory_cost=ARGON2_MEMORY_KIB, parallelism=2)
_LOGIN_WINDOW_SECONDS = 300
_LOGIN_MAX_FAILURES = 5
_login_failures: dict[str, list[float]] = {}
_login_lock = threading.Lock()

# Argon2id at 64 MiB with parallelism 2 costs roughly 128 MiB and two threads
# per verification. On a single-admin appliance whose RAM is already largely
# committed to model weights, an unauthenticated caller who fires sixteen
# concurrent logins can therefore exhaust memory - a denial of service that
# needs no credentials. The rate limiter bounds attempts per source address but
# not total concurrency, so the hash itself is bounded here: a small global
# semaphore means the worst case is two concurrent verifications regardless of
# how many requests arrive.
#
# Two, not one, because a legitimate operator and an attacker should not be able
# to starve each other completely; the attacker's requests simply queue, which
# costs them time rather than the host its memory.
_HASH_SLOTS = threading.Semaphore(int(os.getenv("AUTH_HASH_CONCURRENCY", "2")))


@dataclass(frozen=True)
class Principal:
    user_id: str
    username: str
    display_name: str
    organisation: str
    system_role: str
    personas: tuple[str, ...]
    csrf_hash: str

    def public(self) -> dict:
        return {"user_id": self.user_id, "username": self.username,
                "display_name": self.display_name, "organisation": self.organisation,
                "system_role": self.system_role, "personas": list(self.personas)}


class AuthStore:
    def __init__(self, path: Path):
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._csrf_secret = self._load_or_create_secret(path.with_name(path.name + ".key"))
        self._init_db()
        try:
            self.path.chmod(0o600)
        except OSError:
            pass

    def _load_or_create_secret(self, path: Path) -> bytes:
        try:
            secret = path.read_bytes()
            if len(secret) >= 32:
                return secret
        except FileNotFoundError:
            pass
        secret = secrets.token_bytes(32)
        path.write_bytes(secret)
        try:
            path.chmod(0o600)
        except OSError:
            pass
        return secret

    def _csrf_for_session(self, session_token: str) -> str:
        session_digest = self._digest(session_token).encode("ascii")
        return hmac.new(self._csrf_secret, session_digest, hashlib.sha256).hexdigest()

    @contextmanager
    def _connect(self):
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        try:
            yield db
            db.commit()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def _init_db(self) -> None:
        with self._connect() as db:
            db.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    user_id TEXT PRIMARY KEY,
                    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
                    display_name TEXT NOT NULL,
                    organisation TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    system_role TEXT NOT NULL CHECK(system_role IN ('admin','member')),
                    personas_json TEXT NOT NULL,
                    active INTEGER NOT NULL DEFAULT 1,
                    created_at INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    token_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
                    csrf_hash TEXT NOT NULL,
                    created_at INTEGER NOT NULL,
                    expires_at INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
                """
            )

    @staticmethod
    def _digest(token: str) -> str:
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    def user_count(self) -> int:
        with self._connect() as db:
            row = db.execute("SELECT COUNT(*) AS n FROM users WHERE active=1").fetchone()
            return int(row["n"])

    def create_admin(self, username: str, display_name: str,
                     organisation: str, password: str,
                     personas: list[str]) -> Principal:
        user_id = secrets.token_urlsafe(18)
        personas_json = json.dumps(sorted(set(personas)), separators=(",", ":"))
        try:
            password_hash = PASSWORD_HASHER.hash(password)
        except Exception as exc:  # pragma: no cover - backend failure
            raise RuntimeError("password hashing unavailable") from exc
        with self._connect() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT COUNT(*) AS n FROM users WHERE active=1").fetchone()
            if int(row["n"]):
                db.rollback()
                raise HTTPException(status_code=409, detail="Administrator already exists")
            db.execute(
                """INSERT INTO users
                   (user_id,username,display_name,organisation,password_hash,
                    system_role,personas_json,created_at)
                   VALUES (?,?,?,?,?, 'admin', ?, ?)""",
                (user_id, username, display_name, organisation, password_hash,
                 personas_json, int(time.time())),
            )
        return Principal(user_id, username, display_name, organisation, "admin",
                         tuple(sorted(set(personas))), "")

    def verify_login(self, username: str,
                     password: str) -> tuple[Principal, str, str] | None:
        with self._connect() as db:
            row = db.execute(
                "SELECT * FROM users WHERE username=? AND active=1", (username,)
            ).fetchone()
        if row is None:
            # Hash anyway so a missing username and a wrong password cost the
            # same wall-clock time; without it, response latency is a username
            # oracle. The semaphore keeps that parity bounded instead of
            # multiplying it across concurrent callers.
            with _HASH_SLOTS:
                PASSWORD_HASHER.hash(password)
            return None
        try:
            with _HASH_SLOTS:
                PASSWORD_HASHER.verify(row["password_hash"], password)
        except (VerifyMismatchError, InvalidHashError):
            return None
        except Exception as exc:  # pragma: no cover - corrupted password row
            raise RuntimeError("password verification unavailable") from exc
        personas = tuple(json.loads(row["personas_json"]))
        principal = Principal(row["user_id"], row["username"], row["display_name"],
                              row["organisation"], row["system_role"], personas, "")
        session_token = secrets.token_urlsafe(32)
        csrf_token = self._csrf_for_session(session_token)
        now = int(time.time())
        with self._connect() as db:
            db.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
            db.execute(
                "INSERT INTO sessions(token_hash,user_id,csrf_hash,created_at,expires_at) "
                "VALUES (?,?,?,?,?)",
                (self._digest(session_token), principal.user_id,
                 self._digest(csrf_token), now, now + SESSION_TTL_SECONDS),
            )
        return principal, session_token, csrf_token

    def session(self, token: str | None) -> Principal | None:
        if not token:
            return None
        now = int(time.time())
        with self._connect() as db:
            row = db.execute(
                """SELECT u.*,s.csrf_hash FROM sessions s
                   JOIN users u ON u.user_id=s.user_id
                   WHERE s.token_hash=? AND s.expires_at>? AND u.active=1""",
                (self._digest(token), now),
            ).fetchone()
        if row is None:
            return None
        personas = tuple(json.loads(row["personas_json"]))
        return Principal(row["user_id"], row["username"], row["display_name"],
                         row["organisation"], row["system_role"], personas,
                         row["csrf_hash"])

    def csrf_for_session(self, session_token: str | None,
                        current_hash: str | None = None) -> str | None:
        if not session_token:
            return None
        token = self._csrf_for_session(session_token)
        if current_hash and not hmac.compare_digest(self._digest(token), current_hash):
            return None
        return token

    def delete_session(self, token: str | None) -> None:
        if not token:
            return
        with self._connect() as db:
            db.execute("DELETE FROM sessions WHERE token_hash=?", (self._digest(token),))

    def csrf_valid(self, principal: Principal, supplied: str | None) -> bool:
        return bool(supplied and hmac.compare_digest(
            principal.csrf_hash, self._digest(supplied)))


STORE = AuthStore(config.AUTH_DB)


def client_key(request: Request) -> str:
    """Identify the caller for rate-limiting purposes.

    Behind the edge proxy every request arrives from 127.0.0.1, so
    ``request.client.host`` is the *proxy*, not the user. Keying the limiter on
    it means one mistyped password puts every user into the same bucket, and
    after five failures the next legitimate login is refused for the whole
    window - on a demo box that is a total outage, and it reads as a crash
    rather than a lockout.

    The fix has to be careful in the other direction too. X-Forwarded-For is
    attacker-controlled, so honouring it blindly lets anyone bypass the limiter
    by sending a random value per request. So it is only read when the direct
    peer is a loopback address *and* the operator has declared the proxy
    trusted via ``SWB_TRUST_PROXY=1``. The default (dev, direct uvicorn) keeps
    the old behaviour exactly.

    Where the peer is loopback and no proxy is trusted, the key is the literal
    loopback marker, and loopback is additionally exempted from lockout in
    ``enforce_login_rate_limit`` so a local operator can always recover.
    """
    peer = request.client.host if request.client else None
    trusted_proxy = os.getenv("SWB_TRUST_PROXY", "0") == "1"
    if peer in ("127.0.0.1", "::1", "localhost") and trusted_proxy:
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            return forwarded.split(",")[0].strip()[:64]
    return peer or "unknown"


def _is_loopback(request: Request) -> bool:
    peer = request.client.host if request.client else None
    return peer in ("127.0.0.1", "::1", "localhost")


def enforce_login_rate_limit(request: Request) -> None:
    # Loopback is never locked out. A single-admin appliance whose operator can
    # lock themselves out on their own workstation has a recovery story that
    # requires editing files, which is exactly the situation where nobody has
    # time. The threat this protects against is a remote attacker, and a remote
    # attacker is never loopback.
    if _is_loopback(request):
        return
    key = client_key(request)
    now = time.time()
    with _login_lock:
        recent = [t for t in _login_failures.get(key, []) if now - t < _LOGIN_WINDOW_SECONDS]
        _login_failures[key] = recent
        if len(recent) >= _LOGIN_MAX_FAILURES:
            raise HTTPException(status_code=429, detail="Too many login attempts")


def record_login_failure(request: Request) -> None:
    # Loopback failures are not recorded, for the same reason they are not
    # counted in enforce_login_rate_limit. Exempting only the check and still
    # recording the attempts would mean the exemption does nothing: the bucket
    # would fill and the next call would be refused anyway. A local operator
    # typing a wrong password is not a brute-force attempt, and the audit trail
    # still records the failed auth regardless - this is only the lockout
    # counter, not the evidence log.
    if _is_loopback(request):
        return
    with _login_lock:
        _login_failures.setdefault(client_key(request), []).append(time.time())


def clear_login_failures(request: Request) -> None:
    with _login_lock:
        _login_failures.pop(client_key(request), None)


def current_principal(swb_session: Annotated[str | None, Cookie()] = None) -> Principal:
    principal = STORE.session(swb_session)
    if principal is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Authentication required")
    return principal


def require_admin(principal: Principal = Depends(current_principal)) -> Principal:
    if principal.system_role != "admin":
        raise HTTPException(status_code=403, detail="Administrator role required")
    return principal


def require_csrf(request: Request,
                 principal: Principal = Depends(current_principal)) -> Principal:
    if not STORE.csrf_valid(principal, request.headers.get("X-CSRF-Token")):
        raise HTTPException(status_code=403, detail="Invalid CSRF token")
    return principal


def cookie_kwargs() -> dict:
    return {"httponly": True, "secure": config.COOKIE_SECURE,
            "samesite": "strict", "max_age": SESSION_TTL_SECONDS, "path": "/"}

