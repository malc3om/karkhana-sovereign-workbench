"""Hash-chained JSONL audit trail with local verification.

What the chain proves
---------------------
Every record carries the hash of the record before it, so an edit, a reorder,
or a deletion *inside* the chain breaks verification at a known record id.

What a chain alone cannot prove
-------------------------------
An attacker who can rewrite the whole file can rebuild a shorter chain. So the
head is also written to a separate anchor file after every append. Truncating
or rewriting the JSONL without also rewriting the anchor is now detectable, and
``verify()`` reports it explicitly as ``truncated``.

What still requires a human
---------------------------
An attacker with write access to *both* files can rebuild both. A local digest
is not an external notarisation. Production must periodically publish the head
digest to storage the workbench cannot write to; ``checkpoint()`` says so in its
own output rather than implying more assurance than exists.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path

from . import config

GENESIS = "0" * 64
SCHEMA_VERSION = "audit-record.v1"
CHAIN_VERSION = 1
_lock = threading.Lock()
_TAIL_BYTES = 256 * 1024


def anchor_path() -> Path:
    """Where the head anchor lives, resolved from config every time.

    This used to be a module constant captured at import time. That was wrong:
    the trail is operator-configurable (config.AUDIT_LOG) and the test suite
    redirects it into a temp directory per test. With a frozen constant, a
    redirected trail still wrote its anchor to the *real* repository file, so
    two tests pointing at different trails fought over one anchor and the
    second run to append was refused as tampering. Deriving it on each call
    keeps the anchor and the trail in lockstep no matter who moves the trail.
    """
    return config.AUDIT_LOG.with_name(config.AUDIT_LOG.stem + ".head.json")



class AuditIntegrityError(RuntimeError):
    """The trail failed a check that must succeed before a new record is added."""


# --- cross-platform advisory file lock -------------------------------------
# The audit trail is appended by the API process and, in the compose deploy, by
# sidecars. A thread lock alone does not serialise those, so the lock is held
# on a dedicated file that every writer opens the same way.
def _lock_path() -> Path:
    return config.AUDIT_LOG.with_name(config.AUDIT_LOG.stem + ".lock")


class _FileLock:
    def __init__(self, path: Path):
        self.path = path
        self._handle = None

    def __enter__(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._handle = open(self.path, "a+b")
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(self._handle.fileno(), msvcrt.LK_LOCK, 1)
        else:
            import fcntl
            fcntl.flock(self._handle.fileno(), fcntl.LOCK_EX)
        return self

    def __exit__(self, *exc_info):
        if self._handle is None:
            return False
        try:
            if os.name == "nt":
                import msvcrt
                self._handle.seek(0)
                msvcrt.locking(self._handle.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                import fcntl
                fcntl.flock(self._handle.fileno(), fcntl.LOCK_UN)
        finally:
            self._handle.close()
            self._handle = None
        return False


# --- record hashing --------------------------------------------------------
def _canonical(record: dict) -> bytes:
    clean = {k: v for k, v in record.items() if k != "hash"}
    return json.dumps(clean, ensure_ascii=False, sort_keys=True,
                      separators=(",", ":"), default=str).encode("utf-8")


def _digest(record: dict) -> str:
    return hashlib.sha256(_canonical(record)).hexdigest()


def _is_chained(record: object) -> bool:
    return isinstance(record, dict) and record.get("chain_version") == CHAIN_VERSION


# --- tail reading ----------------------------------------------------------
def _tail_lines(limit_bytes: int = _TAIL_BYTES) -> list[str]:
    """Read the end of the trail without loading the whole file."""
    path = config.AUDIT_LOG
    try:
        with open(path, "rb") as handle:
            handle.seek(0, os.SEEK_END)
            size = handle.tell()
            handle.seek(max(0, size - limit_bytes))
            blob = handle.read()
    except FileNotFoundError:
        return []
    text = blob.decode("utf-8", errors="replace")
    lines = text.splitlines()
    # The first line is very likely a partial record when we seeked mid-file.
    if size > limit_bytes and lines:
        lines = lines[1:]
    return lines


def _last_chained_record() -> dict:
    for line in reversed(_tail_lines()):
        if not line.strip():
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            continue
        if _is_chained(record):
            return record
    return {}


def _tail_state() -> tuple[dict, str | None]:
    """Return (last chained record, last non-empty raw line).

    The raw line is returned separately so ``log()`` can be strict about a
    corrupted tail while still using the last *chained* record for continuity.
    """
    last_raw: str | None = None
    for line in reversed(_tail_lines()):
        if line.strip():
            last_raw = line
            break
    return _last_chained_record(), last_raw


# --- anchor ----------------------------------------------------------------
def _read_anchor() -> dict:
    try:
        data = json.loads(anchor_path().read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (FileNotFoundError, json.JSONDecodeError, OSError):
        return {}


def _write_anchor(record: dict, sequence: int) -> None:
    payload = {
        "schema_version": SCHEMA_VERSION,
        "sequence": sequence,
        "head_hash": record["hash"],
        "head_record_id": record["record_id"],
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
        "scope": "local-jsonl",
    }
    temp = anchor_path().with_suffix(".json.tmp")
    temp.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(temp, anchor_path())


# --- append ----------------------------------------------------------------
def log(event: str, **payload) -> dict:
    """Append one record. Refuses to append to a trail whose tail is broken."""
    with _lock, _FileLock(_lock_path()):
        previous, last_raw = _tail_state()
        if last_raw is not None:
            try:
                json.loads(last_raw)
            except json.JSONDecodeError as exc:
                # Appending here would bury the corruption under a new record
                # and make the damage far harder to find later.
                raise AuditIntegrityError(
                    "the audit trail ends with an unparseable record; refusing to "
                    "append until the trail is repaired") from exc
        if previous:
            if not hmac.compare_digest(previous.get("hash", ""), _digest(previous)):
                raise AuditIntegrityError(
                    "the last audit record does not match its own hash; refusing to append")
        anchor = _read_anchor()
        if anchor and previous and anchor.get("head_hash") != previous.get("hash"):
            raise AuditIntegrityError(
                "the audit head does not match its anchor; the trail was modified; "
                "refusing to append")

        prev_hash = previous.get("hash") if previous else GENESIS
        sequence = int(previous.get("sequence", 0)) + 1 if previous else 1
        record = {
            "schema_version": SCHEMA_VERSION,
            "chain_version": CHAIN_VERSION,
            "record_id": uuid.uuid4().hex,
            "sequence": sequence,
            "ts": datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
            "event": event,
            "prev_hash": prev_hash,
            **payload,
        }
        record["hash"] = _digest(record)

        config.AUDIT_LOG.parent.mkdir(parents=True, exist_ok=True)
        with open(config.AUDIT_LOG, "a", encoding="utf-8") as handle:
            handle.write(json.dumps(record, ensure_ascii=False, default=str) + "\n")
            handle.flush()
            # fsync is what makes the record survive a power cut on the venue
            # machine; flush() only hands it to the OS.
            os.fsync(handle.fileno())
        _write_anchor(record, sequence)
        return record


# --- verification ----------------------------------------------------------
def _read_records() -> tuple[list[dict], int | None]:
    if not config.AUDIT_LOG.exists():
        return [], None
    records: list[dict] = []
    for line_number, line in enumerate(
            config.AUDIT_LOG.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            return records, line_number
        if not isinstance(record, dict):
            return records, line_number
        records.append(record)
    return records, None


def verify() -> dict:
    """Walk the whole chain and compare the computed head with the anchor."""
    records, malformed_line = _read_records()
    anchor = _read_anchor()
    base = {"algorithm": "SHA-256", "schema_version": SCHEMA_VERSION,
            "anchor_present": bool(anchor), "anchor_sequence": anchor.get("sequence")}

    if malformed_line is not None:
        return {**base, "valid": False, "truncated": False, "records_checked": len(records),
                "legacy_records": 0, "failed_record": f"malformed line {malformed_line}",
                "head_hash": GENESIS}

    previous = GENESIS
    legacy = 0
    highest_sequence = 0
    for index, record in enumerate(records):
        if not _is_chained(record):
            legacy += 1
            continue
        expected_hash = _digest(record)
        if not (record.get("prev_hash") == previous
                and hmac.compare_digest(str(record.get("hash", "")), expected_hash)):
            return {**base, "valid": False, "truncated": False, "records_checked": index,
                    "legacy_records": legacy,
                    "failed_record": record.get("record_id", index),
                    "head_hash": previous}
        previous = record["hash"]
        highest_sequence = max(highest_sequence, int(record.get("sequence", 0)))

    chained = len(records) - legacy
    if chained == 0:
        # Nothing chained yet. An anchor for records that no longer exist is a
        # truncation; an empty trail with no anchor is simply a fresh install.
        truncated = bool(anchor and anchor.get("head_hash") not in (None, GENESIS))
        return {**base, "valid": not truncated, "truncated": truncated,
                "records_checked": 0, "legacy_records": legacy,
                "failed_record": None,
                "head_hash": GENESIS,
                "detail": ("anchor exists but the trail is empty or unchained"
                           if truncated else "no chained records yet")}

    truncated = False
    if anchor:
        truncated = (anchor.get("head_hash") != previous
                     or int(anchor.get("sequence", 0)) != highest_sequence)
    return {**base, "valid": not truncated, "truncated": truncated,
            "records_checked": chained, "legacy_records": legacy,
            "failed_record": None, "head_hash": previous,
            "detail": ("anchor and trail disagree: records were removed or rewritten"
                       if truncated else "chain and anchor agree")}


def tail(n: int = 50) -> list[dict]:
    """Most recent records, newest last. Malformed lines are skipped."""
    records: list[dict] = []
    for line in reversed(_tail_lines()):
        if len(records) >= max(1, min(n, 1000)):
            break
        if not line.strip():
            continue
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            continue
        if isinstance(record, dict):
            records.append(record)
    records.reverse()
    return records


def checkpoint() -> dict:
    result = verify()
    anchor = _read_anchor()
    return {
        **result,
        "issued_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "scope": "local-jsonl",
        "anchor_file": anchor_path().name,
        "limitation": ("Local checkpoint only. The anchor is on the same disk as the "
                       "trail, so an operator with write access to both can rebuild both. "
                       "Publish head_hash to storage this workbench cannot write to for "
                       "tamper-proof assurance."),
    }
