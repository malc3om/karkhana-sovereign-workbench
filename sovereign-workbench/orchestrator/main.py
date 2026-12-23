"""KARKHANA local API and authenticated browser boundary.

Design rules this file follows:

* Roles are discovered from disk, never hard-coded. ``roles.py`` owns that.
* Governance comes from the role bundle. The API does not re-decide policy; it
  reports what the bundle said and records the outcome.
* The browser never sees a filesystem path it can act on. Uploads are addressed
  by opaque id, artifacts by an opaque digest.
* Every run is audited. Every refusal names the rule that produced it.
"""
from __future__ import annotations

import json
import re
import uuid
from dataclasses import replace
from pathlib import Path
from typing import Annotated

from fastapi import Cookie, Depends, FastAPI, File, HTTPException, Query, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from starlette.concurrency import run_in_threadpool

from . import artifacts as artifacts_mod
from . import conversations as conversations_mod
from . import foundry
from . import tokenize
from . import audit, config, roles, runs
from .agent.loop import run as agent_run
from .llm import healthy
from .policy import (PolicyError, load_policy, resolve_step_budget,
                     safe_workspace_relative)
from .registry import Registry, RegistryError
from .router import laya_engine
from .router.router import route
from .security import (Principal, SESSION_COOKIE, STORE, clear_login_failures,
                       cookie_kwargs, current_principal, enforce_login_rate_limit,
                       record_login_failure, require_csrf)
from .system import model_advice, system_status
from .tools.kb_search import knowledge_lanes

app = FastAPI(title="KARKHANA", version="0.3.0", docs_url=None, redoc_url=None)
ui_path = config.REPO_ROOT / "ui"
app.mount("/css", StaticFiles(directory=ui_path / "css"), name="css")
app.mount("/assets", StaticFiles(directory=ui_path / "assets"), name="assets")
app.mount("/js", StaticFiles(directory=ui_path / "js"), name="js")


# --- error taxonomy --------------------------------------------------------
# Stable codes the browser can branch on without parsing prose. The UI shows
# `detail`; `next` is the operator's way out.
class ApiError(HTTPException):
    def __init__(self, status_code: int, code: str, detail: str,
                 next_step: str | None = None, **extra):
        super().__init__(status_code=status_code, detail=detail)
        self.code = code
        self.next_step = next_step
        self.extra = extra


@app.exception_handler(ApiError)
async def _api_error_handler(_request: Request, exc: ApiError):
    body = {"error": {"code": exc.code, "detail": exc.detail, "next": exc.next_step,
                      **exc.extra}}
    return JSONResponse(status_code=exc.status_code, content=body)


# --- request models --------------------------------------------------------
class Attachment(BaseModel):
    id: str = Field(min_length=32, max_length=32, pattern=r"^[0-9a-f]{32}$")
    path: str = Field(min_length=1, max_length=900)
    kind: str = Field(pattern="^(image|pdf|sheet|doc|text|data|code)$")


class ChatRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20_000)
    persona: str = Field(min_length=2, max_length=64)
    model: str = Field(default="auto", max_length=120)
    attachments: list[Attachment] = Field(default_factory=list, max_length=12)
    # Optional operator step budget. None means "use the role bundle's own
    # ceiling". A value is a REQUEST, not a grant: policy.resolve_step_budget
    # clamps it to the role ceiling, so a client cannot widen a role by asking.
    # The upper bound here only stops a silly value reaching the resolver; the
    # real limit is always the role bundle on disk.
    step_budget: int | None = Field(default=None, ge=1, le=500)

    @field_validator("persona")
    @classmethod
    def known_persona(cls, value: str) -> str:
        # Discovery, not a hard-coded tuple: adding a role folder is enough.
        if value not in roles.bundle_index():
            raise ValueError("unknown persona")
        return value


class PlanDecision(BaseModel):
    run_id: str = Field(min_length=16, max_length=16, pattern=r"^[0-9a-f]{16}$")
    decision: str = Field(pattern="^(approve|deny)$")
    steps: list[str] | None = Field(default=None, max_length=40)
    note: str = Field(default="", max_length=500)
    # The operator may also set the step budget at the gate, which is the last
    # point before execution. Clamped against the role bundle exactly as the
    # initial request is.
    step_budget: int | None = Field(default=None, ge=1, le=500)


class ProvisionChoice(BaseModel):
    """What the operator decided at the provisioning step.

    Recorded rather than acted on. The router never downloads weights; this
    exists so that "we bypassed the recommendation" is a fact in the audit
    trail instead of an unstated convenience.
    """
    action: str = Field(pattern="^(accepted|override)$")
    models: list[str] = Field(default_factory=list, max_length=40)

    @field_validator("models")
    @classmethod
    def known_models(cls, values: list[str]) -> list[str]:
        # Unknown ids are dropped rather than rejected: this record is
        # bookkeeping about a human decision, not a gate on a run, and a
        # 422 here would lose the audit entry we actually want.
        known = set(Registry.load(config.REGISTRY_PATH).model_ids())
        return [v for v in values if v in known]


class SetupRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64, pattern=r"^[A-Za-z0-9._-]+$")
    display_name: str = Field(min_length=2, max_length=120)
    organisation: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=12, max_length=256)
    personas: list[str] | None = Field(default=None, max_length=40)

    @field_validator("personas")
    @classmethod
    def valid_personas(cls, values: list[str] | None) -> list[str] | None:
        if values is None:
            return None
        available = roles.bundle_index()
        unknown = [item for item in values if item not in available]
        if unknown:
            raise ValueError(f"unknown personas: {sorted(unknown)}")
        if not values:
            raise ValueError("assign at least one persona")
        return sorted(set(values))


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=256)


def _default_personas() -> list[str]:
    """Every selectable role, in a stable order. Used when setup omits them."""
    return [bundle.id for bundle in roles.load_bundles() if bundle.policy.selectable]


def _principal_payload(principal: Principal, csrf: str | None = None) -> dict:
    return {"user_id": principal.user_id, "username": principal.username,
            "display_name": principal.display_name, "organisation": principal.organisation,
            "system_role": principal.system_role, "personas": list(principal.personas),
            "csrf_token": csrf}


# --- middleware ------------------------------------------------------------
@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; "
        "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
    response.headers["Strict-Transport-Security"] = (
        "max-age=31536000; includeSubDomains" if config.COOKIE_SECURE else "max-age=0")
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/")
def index():
    return FileResponse(ui_path / "index.html", headers={"Cache-Control": "no-cache"})


@app.get("/api/health")
def api_health():
    return {"status": "ok", "version": app.version,
            "authentication": "required", "network_probe": "not performed"}


# --- auth ------------------------------------------------------------------
@app.get("/api/auth/status")
def auth_status(swb_session: Annotated[str | None, Cookie()] = None):
    principal = STORE.session(swb_session)
    if principal is None:
        return {"setup_required": STORE.user_count() == 0, "authenticated": False}
    csrf = STORE.csrf_for_session(swb_session, principal.csrf_hash)
    if csrf is None:
        STORE.delete_session(swb_session)
        return {"setup_required": False, "authenticated": False}
    return {"setup_required": False, "authenticated": True,
            "user": principal.public(), "csrf_token": csrf}


@app.post("/api/auth/setup")
def auth_setup(body: SetupRequest, request: Request, response: JSONResponse):
    enforce_login_rate_limit(request)
    personas = body.personas or _default_personas()
    if not personas:
        raise ApiError(409, "NO_ROLES_AVAILABLE",
                       "No selectable role bundles were found on this host.",
                       "Add a folder under roles/ with a valid role.yaml, then retry setup.")
    # Checked before create_admin so the operator gets the error taxonomy and a
    # recovery step. create_admin still re-checks under BEGIN IMMEDIATE, because
    # two browsers can both pass this gate in the same instant.
    if STORE.user_count():
        raise ApiError(409, "ADMIN_ALREADY_EXISTS",
                       "This workstation is already sealed by an administrator.",
                       "Sign in with that account, or delete the local identity file "
                       "to seal a fresh one.")
    try:
        STORE.create_admin(body.username, body.display_name, body.organisation,
                           body.password, personas)
    except HTTPException as exc:
        # Lost the race between the gate above and the insert. Same answer, but
        # the same coded shape, so the browser handles it identically.
        raise ApiError(409, "ADMIN_ALREADY_EXISTS",
                       "This workstation is already sealed by an administrator.",
                       "Sign in with that account, or delete the local identity file "
                       "to seal a fresh one.") from exc
    verified = STORE.verify_login(body.username, body.password)
    if verified is None:
        raise ApiError(500, "SESSION_CREATE_FAILED",
                       "The admin account was created but a session could not be started.",
                       "Reload the page and sign in with the password you just set.")
    principal, session_token, csrf = verified
    audit.log("auth_setup", actor=principal.username, personas=list(principal.personas))
    response.set_cookie(SESSION_COOKIE, session_token, **cookie_kwargs())
    return _principal_payload(principal, csrf)


@app.post("/api/auth/login")
def auth_login(body: LoginRequest, request: Request, response: JSONResponse):
    enforce_login_rate_limit(request)
    verified = STORE.verify_login(body.username, body.password)
    if verified is None:
        record_login_failure(request)
        audit.log("auth_failed", actor=body.username[:64])
        raise ApiError(401, "INVALID_CREDENTIALS", "Invalid username or password.")
    clear_login_failures(request)
    principal, session_token, csrf = verified
    audit.log("auth_login", actor=principal.username)
    response.set_cookie(SESSION_COOKIE, session_token, **cookie_kwargs())
    return _principal_payload(principal, csrf)


@app.post("/api/auth/logout")
def auth_logout(response: JSONResponse, principal: Principal = Depends(require_csrf),
                swb_session: Annotated[str | None, Cookie()] = None):
    audit.log("auth_logout", actor=principal.username)
    STORE.delete_session(swb_session)
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"ok": True}


@app.get("/api/me")
def api_me(principal: Principal = Depends(current_principal)):
    """Identity plus the roles this account may actually open."""
    available = roles.bundle_index()
    assigned = [available[item].presentation() for item in principal.personas
                if item in available]
    missing = sorted(item for item in principal.personas if item not in available)
    return {"user": principal.public(), "roles": assigned, "unavailable_personas": missing,
            "csrf_token": None}


def _require_persona(principal: Principal, persona_id: str) -> None:
    if persona_id not in principal.personas:
        audit.log("authz_denied", actor=principal.username, persona=persona_id)
        raise ApiError(403, "PERSONA_NOT_ASSIGNED",
                       "That role is not assigned to this account.",
                       "Ask an administrator to assign the role, or pick another workspace.")


def _require_runnable(persona_id: str):
    """Load a bundle and refuse it if its lifecycle says it is not runnable."""
    try:
        bundle = roles.load_bundle(persona_id)
    except PolicyError as exc:
        raise ApiError(422, "ROLE_BUNDLE_INVALID", str(exc),
                       "Fix the role bundle on disk, then reload.") from exc
    if not bundle.policy.selectable:
        raise ApiError(409, "ROLE_NOT_SELECTABLE",
                       f"Role '{persona_id}' has status '{bundle.policy.status}' and "
                       "cannot be started.",
                       "Set status to approved in roles/<id>/role.yaml once the role is reviewed.")
    return bundle


# --- files -----------------------------------------------------------------
def _file_kind(filename: str) -> str:
    suffix = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if suffix in {"png", "jpg", "jpeg", "tif", "tiff", "bmp", "webp"}:
        return "image"
    if suffix == "pdf":
        return "pdf"
    if suffix in {"csv", "xlsx", "xls"}:
        return "sheet"
    if suffix == "docx":
        return "doc"
    if suffix in {"py", "json"}:
        return "code"
    return "text"


def _safe_upload_name(raw: str) -> str:
    supplied = raw.replace("\\", "/")
    name = supplied.rsplit("/", 1)[-1].strip()
    if (not name or len(name) > 180 or re.search(r"[\x00-\x1f\x7f]", name) or
            name in {".", ".."} or supplied != name or ":" in name or
            Path(name).suffix.lower() not in config.ALLOWED_UPLOAD_SUFFIXES):
        raise ApiError(400, "UNSAFE_FILENAME",
                       "Unsafe or unsupported filename.",
                       f"Allowed types: {', '.join(sorted(config.ALLOWED_UPLOAD_SUFFIXES))}")
    return name


# --- roles, registry, system ----------------------------------------------
@app.get("/api/roles")
def api_roles(principal: Principal = Depends(current_principal),
              scope: str = Query(default="assigned", pattern="^(assigned|all)$")):
    """Role bundles. `assigned` = what this account can open; `all` = every
    folder on disk, including ones that will not load, for the Role Foundry."""
    if scope == "assigned":
        index = roles.bundle_index()
        return {"scope": scope,
                "roles": [index[item].presentation() for item in principal.personas
                          if item in index],
                "unavailable_personas": sorted(i for i in principal.personas if i not in index)}
    return {"scope": scope, "roles": [b.presentation() for b in roles.load_bundles()],
            "diagnostics": roles.role_diagnostics()}


@app.get("/api/roles/diagnostics")
def api_role_diagnostics(principal: Principal = Depends(current_principal)):
    """Every role folder with either its summary or the reason it will not load."""
    return {"roles": roles.role_diagnostics(),
            "roles_dir": str(config.ROLES_DIR.relative_to(config.REPO_ROOT))}


@app.get("/api/registry")
def api_registry(principal: Principal = Depends(current_principal),
                 inference: dict = Depends(healthy)):
    try:
        reg = Registry.load(config.REGISTRY_PATH)
    except RegistryError as exc:
        raise ApiError(500, "REGISTRY_UNREADABLE", str(exc),
                       "Fix models/registry.yaml, then reload.") from exc
    profile = system_status()["profile"]
    return {"models": [m.public() for m in reg.all_entries],
            "eligible_models": reg.model_ids(),
            "lifecycle": reg.lifecycle_summary(),
            "vram_budget_gb": config.VRAM_BUDGET_GB,
            "profile": profile,
            "model_advice": model_advice(reg, profile["profile"], config.VRAM_BUDGET_GB),
            "inference": inference,
            "decision_engines": {
                "laya": laya_engine.status()["state"],
                "laya_detail": laya_engine.status()["detail"],
                "needle": "not-integrated",
                "authority": "L0 rules -> L1 classifier -> L2 judge, then registry + persona policy",
            },
            "knowledge_lanes": knowledge_lanes(),
            "vision_models": [m.id for m in reg.all_entries
                              if "vision" in m.capabilities and m.approved],
            "note": ("Every approved checkpoint is open-weight and Apache-2.0 or MIT. "
                     "`pending` entries are staged but not evaluated, so the router "
                     "will not select them.")}


@app.get("/api/system")
def api_system(principal: Principal = Depends(current_principal)):
    return system_status()


# --- hardware scan (llmfit-style, built in-house) ---------------------------
# The wizard used to show three static cards, which told an operator the shape of
# their machine without ever showing how the fit number was reached. That is the
# one thing worth borrowing from a model-fit tool: not the tool, the discipline
# of showing the inputs behind a judgement.
#
# This endpoint streams NDJSON rather than returning a blob, because a scan that
# probes nvidia-smi, CIM and the Ollama daemon takes a few seconds and a blank
# screen during it reads as a hang. Each line is a step the operator can watch
# complete, in the order it actually happened, and the final line is the full
# recommendation. Nothing here leaves the host: the only network call in the
# whole path is loopback /api/tags against the local Ollama.
@app.post("/api/hardware/scan")
async def api_hardware_scan(principal: Principal = Depends(require_csrf)):
    from . import hardware

    reg = Registry.load(config.REGISTRY_PATH)

    async def steps():
        def emit(kind: str, **payload):
            # NDJSON is one complete JSON document per line, so the newline
            # belongs to the FRAMING of the line, not to the encoded document.
            # json.dumps never emits one, and putting it inside the string makes
            # every line unparseable by a strict reader.
            return json.dumps({"type": kind, **payload}, default=str) + "\n"

        yield emit("step", stage="cpu", label="CPU and instruction sets")
        yield emit("step", stage="memory", label="System memory")
        yield emit("step", stage="gpu", label="Accelerators")
        yield emit("step", stage="engine", label="Local inference engine")
        yield emit("step", stage="registry", label="Approved model registry")
        yield emit("step", stage="scoring", label="Scoring every model on four axes")

        # The probes are blocking subprocess reads, so they belong on a worker
        # thread; a blocking call in the event loop would stall every other
        # request for the duration of the scan.
        hw = await run_in_threadpool(hardware.detect, reg)
        rec = await run_in_threadpool(hardware.recommend, hw, reg.all_entries)

        yield emit("detected", hardware=hw)
        yield emit("recommendation", **rec)
        # The install plan is what makes this actionable on an air-gapped host:
        # an operator cannot "just pull", so the rows say what to stage instead.
        chosen = [lane["primary"] for lane in (rec.get("lanes") or {}).values()
                  if lane.get("primary")]
        plan = await run_in_threadpool(hardware.install_plan, sorted(set(chosen)), hw, reg)
        yield emit("install_plan", rows=plan)
        yield emit("done", limitations=rec.get("limitations") or [])

    return StreamingResponse(steps(), media_type="application/x-ndjson",
                             headers={"Cache-Control": "no-store"})

@app.post("/api/setup/seal")
def api_setup_seal(principal: Principal = Depends(require_csrf)):
    """Seals the hardware configuration after the onboarding wizard."""
    # Write a simple sealed marker. In a real environment, this could write
    # the detected profile to registry.yaml or a separate config.
    seal_path = config.WORKSPACE / "state" / "onboarding.sealed"
    seal_path.parent.mkdir(parents=True, exist_ok=True)
    seal_path.write_text(json.dumps({"sealed": True, "by": principal.username, "timestamp": datetime.now(timezone.utc).isoformat()}))
    audit.log("system.onboarded", actor=principal.username)
    return {"sealed": True}

# --- uploads ---------------------------------------------------------------
@app.post("/api/upload")
async def api_upload(file: UploadFile = File(...),
                     principal: Principal = Depends(require_csrf)):
    name = _safe_upload_name(file.filename or "")
    file_id = uuid.uuid4().hex
    dest = (config.UPLOADS / f"{file_id}_{name}").resolve()
    try:
        dest.relative_to(config.UPLOADS.resolve())
    except ValueError as exc:
        raise ApiError(400, "UPLOAD_PATH_REJECTED", "Upload path rejected.") from exc
    size = 0
    try:
        with open(dest, "wb") as handle:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > config.MAX_UPLOAD_BYTES:
                    raise ApiError(413, "UPLOAD_TOO_LARGE",
                                   "Upload exceeds the local size limit.",
                                   f"Limit is {config.MAX_UPLOAD_BYTES // (1024 * 1024)} MB.")
                handle.write(chunk)
    except Exception:
        dest.unlink(missing_ok=True)
        raise
    rel = dest.relative_to(config.WORKSPACE).as_posix()
    audit.log("upload", actor=principal.username, file_id=file_id, name=name,
              path=rel, bytes=size)
    # Token count comes from the model's own tokenizer via /api/embed, because
    # Ollama still has no /api/tokenize route. A scanned or binary file has no
    # countable text yet, so it reports `pending` rather than a fabricated
    # number - see orchestrator/tokenize.py for the full reasoning.
    suffix = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    tokens = tokenize.count_tokens(dest, suffix, tokenize._candidate_models(None))
    return {"id": file_id, "name": name, "path": rel, "size": size,
            "kind": _file_kind(name), "tokens": tokens}


def _validate_attachments(items: list[Attachment]) -> list[dict]:
    validated = []
    upload_root = config.UPLOADS.resolve()
    for item in items:
        try:
            rel = safe_workspace_relative(item.path)
        except ValueError as exc:
            raise ApiError(400, "ATTACHMENT_PATH_REJECTED", str(exc)) from exc
        path = (config.WORKSPACE / rel).resolve()
        try:
            path.relative_to(upload_root)
        except ValueError as exc:
            raise ApiError(400, "ATTACHMENT_OUTSIDE_UPLOADS",
                           "Attachments must reference uploaded workspace files.") from exc
        if not path.is_file():
            raise ApiError(400, "ATTACHMENT_MISSING", "Attachment no longer exists.")
        prefix = f"{item.id}_"
        if not path.name.startswith(prefix):
            raise ApiError(400, "ATTACHMENT_ID_MISMATCH",
                           "Attachment identity does not match its stored file.")
        stored_name = path.name[len(prefix):]
        validated.append({"id": item.id, "path": rel.as_posix(), "kind": item.kind,
                          "name": stored_name, "size": path.stat().st_size})
    return validated


# --- artifacts -------------------------------------------------------------
@app.get("/api/artifacts")
def api_artifacts(limit: int = 100, principal: Principal = Depends(current_principal)):
    items = artifacts_mod.list_artifacts(limit=limit)
    return {"artifacts": [item.public() for item in items], "count": len(items),
            "directory": "workspace/outputs",
            "note": "Files a run produced. Every one is downloadable and hashed."}


@app.get("/api/artifacts/{artifact_id}/download")
def api_artifact_download(artifact_id: str, principal: Principal = Depends(current_principal)):
    try:
        path, artifact = artifacts_mod.resolve(artifact_id)
    except artifacts_mod.ArtifactError as exc:
        raise ApiError(404, "ARTIFACT_NOT_FOUND", str(exc)) from exc
    audit.log("artifact_download", actor=principal.username, artifact=artifact.name,
              sha256=artifact.sha256)
    return FileResponse(path, media_type=artifacts_mod.media_type(artifact.name),
                        filename=artifact.name,
                        headers={"Cache-Control": "no-store",
                                 "X-Artifact-SHA256": artifact.sha256})


# --- conversations ----------------------------------------------------------
# History is a record of what happened, not model memory. Reopening a
# conversation replays the transcript for the operator; it does not feed the
# transcript back into a prompt, so a re-read run is identical to a fresh one
# and the audit trail stays reproducible.

class NewConversation(BaseModel):
    title: str = Field(default="", max_length=200)
    persona: str = Field(default="", max_length=64)
    attachments: list[dict] = Field(default_factory=list, max_length=12)


class ConversationTurn(BaseModel):
    role: str = Field(pattern="^(user|assistant|system)$")
    content: str = Field(default="", max_length=20_000)
    kind: str = Field(default="text", max_length=24)


class RunRecord(BaseModel):
    """The run a session should restore, not just the prose it produced."""

    run_id: str = Field(default="", max_length=64)
    persona: str = Field(default="", max_length=64)
    task_class: str = Field(default="", max_length=64)
    model: str = Field(default="", max_length=120)
    plan: list[str] = Field(default_factory=list, max_length=40)
    artifacts: list[str] = Field(default_factory=list, max_length=40)
    output_folder: str = Field(default="", max_length=64)
    events: list[dict] = Field(default_factory=list, max_length=2000)
    budget: dict = Field(default_factory=dict)
    grounded: bool | None = None


class ConversationRename(BaseModel):
    title: str = Field(min_length=1, max_length=120)


@app.get("/api/conversations")
def api_conversations(principal: Principal = Depends(current_principal)):
    items = conversations_mod.list_conversations(principal.username)
    return {"conversations": items, "count": len(items),
            "note": "Stored per user on this host. Nothing leaves the machine."}


@app.post("/api/conversations")
def api_new_conversation(body: NewConversation,
                          principal: Principal = Depends(require_csrf)):
    record = conversations_mod.new_conversation(
        principal.username, body.title, body.persona, body.attachments)
    audit.log("conversation_new", actor=principal.username,
              conversation=record["id"], persona=body.persona)
    return record


@app.get("/api/conversations/{conversation_id}")
def api_conversation(conversation_id: str,
                     principal: Principal = Depends(current_principal)):
    try:
        return conversations_mod.get_conversation(principal.username, conversation_id)
    except conversations_mod.ConversationError as exc:
        raise ApiError(404, "CONVERSATION_NOT_FOUND", str(exc)) from exc


@app.post("/api/conversations/{conversation_id}/run")
def api_conversation_run(conversation_id: str, body: RunRecord,
                         principal: Principal = Depends(require_csrf)):
    """Store the run a session restored, so reopening it shows the timeline.

    A snapshot, never an authority: the audit chain is what proves what ran.
    """
    try:
        snapshot = conversations_mod.record_run(
            principal.username, conversation_id, body.model_dump())
    except conversations_mod.ConversationError as exc:
        raise ApiError(404, "CONVERSATION_NOT_FOUND", str(exc)) from exc
    audit.log("conversation_run_recorded", actor=principal.username,
              conversation=conversation_id, run=body.run_id,
              events=snapshot["event_count"])
    return snapshot


@app.patch("/api/conversations/{conversation_id}")
def api_rename_conversation(conversation_id: str, body: ConversationRename,
                            principal: Principal = Depends(require_csrf)):
    try:
        record = conversations_mod.rename_conversation(
            principal.username, conversation_id, body.title)
    except conversations_mod.ConversationError as exc:
        raise ApiError(400, "CONVERSATION_RENAME_REFUSED", str(exc)) from exc
    audit.log("conversation_renamed", actor=principal.username,
              conversation=conversation_id, title=body.title[:120])
    return record


@app.post("/api/conversations/{conversation_id}/messages")
def api_conversation_message(conversation_id: str, body: ConversationTurn,
                             principal: Principal = Depends(require_csrf)):
    try:
        entry = conversations_mod.append_message(
            principal.username, conversation_id, body.role, body.content, body.kind)
    except conversations_mod.ConversationError as exc:
        raise ApiError(404, "CONVERSATION_NOT_FOUND", str(exc)) from exc
    audit.log("conversation_message", actor=principal.username,
              conversation=conversation_id, role=body.role)
    return entry


@app.delete("/api/conversations/{conversation_id}")
def api_delete_conversation(conversation_id: str,
                            principal: Principal = Depends(require_csrf)):
    try:
        conversations_mod.delete_conversation(principal.username, conversation_id)
    except conversations_mod.ConversationError as exc:
        raise ApiError(404, "CONVERSATION_NOT_FOUND", str(exc)) from exc
    audit.log("conversation_delete", actor=principal.username,
              conversation=conversation_id)
    return {"deleted": conversation_id}


# --- output destinations ----------------------------------------------------
# The operator asked to choose where results are saved. The browser's
# showDirectoryPicker() was rejected for that: it is unsupported in Firefox
# and Safari, and it would let the *page* write files directly, bypassing the
# policy gate and the audit chain that the whole sovereignty claim rests on.
# Instead the destination is a folder the SERVER creates under the governed
# output root, so every write still passes the same confinement and lands in
# the same hashed, auditable place.

_FOLDER_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 _.-]{0,63}$")


def _safe_folder(name: str) -> str:
    """Validate one output subfolder name, or refuse it."""
    cleaned = (name or "").strip()
    if not cleaned:
        return ""
    if _FOLDER_RE.fullmatch(cleaned):
        return cleaned
    raise ApiError(400, "FOLDER_NAME_REJECTED",
                   "Folder names may use letters, numbers, spaces, dot, dash and underscore.",
                   "Try a short name such as 'shutdown-2026' or 'P-204A'.")


@app.get("/api/output-folders")
def api_output_folders(principal: Principal = Depends(current_principal)):
    """Existing output subfolders, so the picker offers real choices."""
    root = config.OUTPUTS
    folders: list[dict] = []
    if root.is_dir():
        for child in sorted(root.iterdir(), key=lambda p: p.name.lower()):
            if child.is_dir():
                count = sum(1 for item in child.rglob("*") if item.is_file())
                folders.append({"name": child.name, "file_count": count})
    return {"root": "workspace/outputs", "folders": folders,
            "note": "The server writes here. The browser never gets a filesystem handle."}


@app.post("/api/output-folders")
def api_create_output_folder(body: dict,
                             principal: Principal = Depends(require_csrf)):
    name = _safe_folder(str(body.get("name", "")))
    if not name:
        raise ApiError(400, "FOLDER_NAME_REQUIRED", "A folder name is required.")
    target = (config.OUTPUTS / name).resolve()
    try:
        target.relative_to(config.OUTPUTS.resolve())
    except ValueError as exc:
        raise ApiError(400, "FOLDER_PATH_REJECTED", "That folder is outside the output root.") from exc
    target.mkdir(parents=True, exist_ok=True)
    audit.log("output_folder", actor=principal.username, folder=name)
    return {"name": name, "created": True, "path": f"workspace/outputs/{name}"}


# --- activity --------------------------------------------------------------
@app.get("/api/activity")
def api_activity(tool: str | None = Query(default=None, max_length=64),
                 actor: str | None = Query(default=None, max_length=64),
                 limit: int = Query(default=30, ge=1, le=200),
                 principal: Principal = Depends(current_principal)):
    """Recent governed tool activity, read back out of the audit trail.

    This is what the per-role panels render, so a panel can never show a tool
    call that was not recorded.
    """
    records = []
    for record in reversed(audit.tail(500)):
        if record.get("event") != "tool_call":
            continue
        if tool and record.get("tool") != tool:
            continue
        if actor and record.get("actor") != actor:
            continue
        records.append({"ts": record.get("ts"), "tool": record.get("tool"),
                        "actor": record.get("actor"), "args": record.get("args"),
                        "run_id": record.get("task"),
                        "record_id": record.get("record_id")})
        if len(records) >= limit:
            break
    return {"activity": records, "count": len(records)}


# --- chat: plan gate ------------------------------------------------------
def _run_stream(task_id: str, principal: Principal, policy, text: str,
                attachments: list[dict], model: str, plan: list[str],
                approval_note: str | None = None,
                step_budget: int | None = None,
                step_budget_source: str = "role_default"):
    """Shared generator: route, audit, then run the governed loop."""
    try:
        decision = route(text, attachments,
                         persona_preferences=list(policy.model_preferences),
                         requested_model=model,
                         forbidden_capabilities=list(policy.model_forbidden))
        audit.log("router", task=task_id, actor=principal.username,
                  persona=policy.persona_id,
                  **{k: v for k, v in decision.__dict__.items() if k != "stages"},
                  stages=decision.stages)
        yield json.dumps({"schema_version": "run-event.v1", "type": "router",
                          "run_id": task_id, **decision.__dict__},
                         ensure_ascii=False, default=str) + "\n"
        if approval_note:
            yield json.dumps({"type": "plan_approved", "run_id": task_id,
                              "note": approval_note}) + "\n"
        for event in agent_run(task_id, decision, text, attachments,
                               policy, principal.username,
                               step_budget=step_budget,
                               step_budget_source=step_budget_source):
            yield json.dumps({"schema_version": "run-event.v1",
                              "run_id": task_id, **event},
                             ensure_ascii=False, default=str) + "\n"
    except Exception as exc:  # noqa: BLE001
        error_record = audit.log("task_error", task=task_id, actor=principal.username,
                                 error=str(exc))
        yield json.dumps({"type": "error", "code": "RUN_FAILED",
                          "error": "The run stopped unexpectedly.",
                          "next": "Check the audit trail for the recorded exception.",
                          "audit_record": error_record["record_id"]}) + "\n"


def _needs_plan_approval(bundle, task_class: str) -> tuple[bool, str]:
    """Honour the role bundle's own gate instead of assuming L1 for everyone."""
    mode = bundle.workstation.require_plan_approval
    if mode == "never":
        return False, "role policy allows execution without a plan gate"
    if mode == "writes_only":
        write_classes = {"draft_deliverable", "code", "data_analysis"}
        if task_class not in write_classes:
            return False, f"role policy gates writes only; '{task_class}' is read-only"
        return True, f"role policy gates write-class tasks; '{task_class}' is a write"
    return True, "role policy requires operator approval before execution"


@app.post("/api/chat")
def api_chat(req: ChatRequest, principal: Principal = Depends(require_csrf)):
    _require_persona(principal, req.persona)
    bundle = _require_runnable(req.persona)
    policy = bundle.policy
    attachments = _validate_attachments(req.attachments)
    task_id = uuid.uuid4().hex

    # Route first so the gate can see the task class and the real plan.
    try:
        preview = route(req.text, attachments,
                        persona_preferences=list(policy.model_preferences),
                        requested_model=req.model,
                        forbidden_capabilities=list(policy.model_forbidden),
                        policy=policy)
    except Exception as exc:  # noqa: BLE001
        raise ApiError(503, "ROUTER_UNAVAILABLE",
                       "The router could not produce a decision.",
                       "Check models/registry.yaml and the local inference service.") from exc

    gated, gate_reason = _needs_plan_approval(bundle, preview.task_class)
    # Resolve the step budget ONCE, here, against the role bundle. Everything
    # downstream (pre-flight, the plan event, the loop) uses this same number, so
    # the budget the operator is shown is provably the budget that runs.
    step_budget, step_budget_source = resolve_step_budget(policy, req.step_budget)
    if step_budget_source == "clamped_to_role_ceiling":
        audit.log("step_budget_clamped", task=task_id, actor=principal.username,
                  persona=policy.persona_id, requested=req.step_budget,
                  applied=step_budget, ceiling=policy.max_steps)
    # One effective policy for the whole run. The pre-flight check, the plan
    # event and the loop must all judge the plan against the SAME ceiling;
    # otherwise lowering the budget would still let a too-long plan pass
    # pre-flight and then die mid-loop. `policy_hash` is intentionally left
    # alone: it identifies the role bundle on disk, and the per-run override is
    # recorded separately in the audit trail above.
    effective_policy = replace(policy, max_steps=step_budget)
    # route() validated the plan against the role bundle's own ceiling, which
    # happened before the operator's budget was known. Re-validate against the
    # effective policy so a lowered budget is reflected in the very verdict the
    # operator approves against. The routing decision itself is untouched; this
    # only re-checks the plan against the budget.
    from .planner import validate as validate_plan
    preflight = validate_plan(preview.plan, effective_policy).as_event()
    preflight.pop("type", None)
    if not gated and preflight.get("verdict") == "blocked":
        # NEW-T3: a plan that cannot run is reported, not silently started.
        # Read-only roles skip the gate, so this is the only place they are told.
        audit.log("plan_preflight_blocked", task=task_id, actor=principal.username,
                  persona=policy.persona_id, summary=preflight.get("summary", ""))
        raise ApiError(422, "PLAN_PREFLIGHT_BLOCKED",
                       preflight.get("summary", "The plan cannot run as written."),
                       "Narrow the request, or switch to a role whose budget and tool "
                       "grants cover this task.")
    if not gated:
        return StreamingResponse(
            _run_stream(task_id, principal, effective_policy, req.text, attachments, req.model,
                        preview.plan, approval_note=gate_reason,
                        step_budget=step_budget, step_budget_source=step_budget_source),
            media_type="application/x-ndjson",
            headers={"X-Content-Type-Options": "nosniff"})

    parked = runs.RUNS.park(actor=principal.username, persona=policy.persona_id,
                            policy_hash=policy.policy_hash, text=req.text,
                            attachments=attachments, model=req.model,
                            plan=preview.plan, reason=preview.reason,
                            task_class=preview.task_class,
                            allow_step_editing=bundle.workstation.allow_step_editing,
                            step_budget=step_budget,
                            step_budget_source=step_budget_source)
    audit.log("plan_parked", task=parked.run_id, actor=principal.username,
              persona=policy.persona_id, task_class=preview.task_class,
              model=preview.model, gate=gate_reason,
              step_budget=step_budget, step_budget_source=step_budget_source)

    def gen():
        yield json.dumps({"schema_version": "run-event.v1", "type": "router",
                          "run_id": parked.run_id,
                          **{k: v for k, v in preview.__dict__.items()}},
                         ensure_ascii=False, default=str) + "\n"
        yield json.dumps({
            "schema_version": "run-event.v1", "type": "plan", "run_id": parked.run_id,
            "steps": parked.plan, "requires_approval": True, "gate": gate_reason,
            "task_class": parked.task_class, "model": preview.model,
            "allow_step_editing": parked.allow_step_editing,
            "budget": {"steps": step_budget, "tool_calls": policy.max_tool_calls,
                       "wall_clock_s": policy.wall_clock_s,
                       "role_ceiling_steps": policy.max_steps,
                       "step_budget_source": step_budget_source},
            "preflight": preflight,
            "note": ("Nothing has run yet. Approve to start the governed loop, or deny to "
                     "discard this plan.")}) + "\n"
        yield json.dumps({"type": "awaiting_approval", "run_id": parked.run_id}) + "\n"

    return StreamingResponse(gen(), media_type="application/x-ndjson",
                             headers={"X-Content-Type-Options": "nosniff"})


@app.post("/api/chat/plan")
def api_chat_plan(body: PlanDecision, principal: Principal = Depends(require_csrf)):
    """Approve or deny a parked plan. Only the operator who parked it may decide."""
    parked = runs.RUNS.take(body.run_id, principal.username)
    if parked is None:
        raise ApiError(404, "PLAN_NOT_FOUND",
                       "That plan is no longer waiting for a decision.",
                       "Plans expire after 15 minutes. Send the request again.")

    if body.decision == "deny":
        audit.log("plan_denied", task=parked.run_id, actor=principal.username,
                  persona=parked.persona, note=body.note[:200])
        return {"decision": "denied", "run_id": parked.run_id,
                "note": "Nothing was executed."}

    steps = parked.plan
    edited = False
    if body.steps and parked.allow_step_editing:
        steps = [step.strip()[:200] for step in body.steps if step.strip()][:40] or parked.plan
        edited = steps != parked.plan
    elif body.steps and not parked.allow_step_editing:
        audit.log("plan_edit_refused", task=parked.run_id, actor=principal.username,
                  persona=parked.persona,
                  reason="role bundle does not allow step editing")
    _require_persona(principal, parked.persona)
    bundle = _require_runnable(parked.persona)

    # The gate is the last point before execution, so the budget can be set here
    # too. Resolve against the role bundle, never against the parked value: the
    # bundle is the authority, and a plan parked a few minutes ago must not be
    # able to run under a ceiling the role no longer grants.
    step_budget, step_budget_source = resolve_step_budget(
        bundle.policy, body.step_budget if body.step_budget is not None else parked.step_budget)
    if body.step_budget is not None:
        parked.step_budget = step_budget
        parked.step_budget_source = step_budget_source
    effective_policy = replace(bundle.policy, max_steps=step_budget)
    if step_budget_source == "clamped_to_role_ceiling":
        audit.log("step_budget_clamped", task=parked.run_id, actor=principal.username,
                  persona=bundle.policy.persona_id, requested=body.step_budget,
                  applied=step_budget, ceiling=bundle.policy.max_steps)

    # NEW-T3: an operator edit is a new plan, so it is validated again. This is
    # the whole point of the pre-flight check: the operator can see that their
    # edit no longer fits the budget before the loop burns a step on it.
    from .planner import validate as validate_plan
    preflight = validate_plan(steps, effective_policy).as_event()
    preflight.pop("type", None)
    preflight["edited"] = edited
    if preflight["verdict"] == "blocked":
        blocking = [f for f in preflight["findings"] if f.get("level") == "block"]
        reason = blocking[0]["detail"] if blocking else preflight["summary"]
        error_record = audit.log("plan_preflight_blocked", task=parked.run_id,
                                 actor=principal.username, persona=bundle.policy.persona_id,
                                 summary=preflight["summary"], reason=reason[:300],
                                 findings=[f.get("code") for f in blocking])
        raise ApiError(422, "PLAN_PREFLIGHT_BLOCKED",
                       f"{preflight['summary']} {reason}",
                       "The edited plan does not fit this role's budget or tool grants. "
                       "Nothing was executed.",
                       audit_record=error_record["record_id"])

    audit.log("plan_approved", task=parked.run_id, actor=principal.username,
              persona=parked.persona, edited=edited,
              preflight=preflight["verdict"], note=body.note[:200],
              step_budget=step_budget, step_budget_source=step_budget_source)

    def gen():
        yield json.dumps({"type": "plan_approved", "run_id": parked.run_id,
                          "steps": steps, "edited": edited,
                          "step_budget": step_budget,
                          "step_budget_source": step_budget_source,
                          "note": ("Approved as edited." if edited else "Approved as proposed.")
                          + (f" Operator note: {body.note[:200]}" if body.note else "")}) + "\n"
        yield json.dumps({"schema_version": "run-event.v1", "type": "preflight",
                          "run_id": parked.run_id, **preflight}) + "\n"
        try:
            decision = route(parked.text, parked.attachments,
                             persona_preferences=list(bundle.policy.model_preferences),
                             requested_model=parked.model,
                             forbidden_capabilities=list(bundle.policy.model_forbidden),
                             policy=bundle.policy)
            audit.log("router", task=parked.run_id, actor=principal.username,
                      persona=bundle.policy.persona_id,
                      **{k: v for k, v in decision.__dict__.items() if k != "stages"},
                      stages=decision.stages)
            yield json.dumps({"schema_version": "run-event.v1", "type": "router",
                              "run_id": parked.run_id, **decision.__dict__},
                             ensure_ascii=False, default=str) + "\n"
            for event in agent_run(parked.run_id, decision, parked.text,
                                   parked.attachments, effective_policy, principal.username,
                                   step_budget=step_budget,
                                   step_budget_source=step_budget_source):
                yield json.dumps({"schema_version": "run-event.v1",
                                  "run_id": parked.run_id, **event},
                                 ensure_ascii=False, default=str) + "\n"
        except Exception as exc:  # noqa: BLE001
            error_record = audit.log("task_error", task=parked.run_id,
                                     actor=principal.username, error=str(exc))
            yield json.dumps({"type": "error", "code": "RUN_FAILED",
                              "error": "The run stopped unexpectedly.",
                              "next": "Check the audit trail for the recorded exception.",
                              "audit_record": error_record["record_id"]}) + "\n"

    return StreamingResponse(gen(), media_type="application/x-ndjson",
                             headers={"X-Content-Type-Options": "nosniff"})


@app.get("/api/runs/pending")
def api_pending_runs(principal: Principal = Depends(current_principal)):
    return {"pending": runs.RUNS.count()}


# --- audit -----------------------------------------------------------------
@app.get("/api/audit")
def api_audit(n: int = Query(default=100, ge=1, le=1000),
              principal: Principal = Depends(current_principal)):
    return {"records": audit.tail(n)}


@app.get("/api/audit/verify")
def api_audit_verify(principal: Principal = Depends(current_principal)):
    return audit.verify()


@app.get("/api/audit/checkpoint")
def api_audit_checkpoint(principal: Principal = Depends(current_principal)):
    return audit.checkpoint()


@app.post("/api/audit/provision")
def api_audit_provision(body: ProvisionChoice,
                        principal: Principal = Depends(require_csrf)):
    """Record the provisioning decision made during onboarding.

    Deliberately does not download anything. The PS describes an air-gapped
    deployment, so weights are staged from an offline bundle on a connected
    host and this endpoint only writes down what the operator decided. An
    override is logged as an override rather than being silently absorbed, so
    "we used the pre-decided demo set" is visible in the evidence trail.
    """
    profile = system_status().get("profile", {})
    record = audit.log("model_provisioning", actor=principal.username,
                       action=body.action, models=body.models,
                       profile=profile.get("profile"),
                       vram_budget_gb=config.VRAM_BUDGET_GB)
    return {"recorded": True, "action": body.action, "record": record}


# --- sovereignty -----------------------------------------------------------
@app.post("/api/sovereignty/drill")
async def sovereignty_drill(request: Request, principal: Principal = Depends(require_csrf)):
    """Attempt one server-owned public address. The target is fixed by the server.

    The verdict distinguishes two very different outcomes that a naive
    implementation would collapse into one: the application policy refusing the
    call, and the network itself being unreachable. Only the second one is
    evidence of air-gap enforcement.
    """
    target = "https://api.openai.com/v1/models"
    try:
        async with __import__("httpx").AsyncClient(timeout=3) as client:
            response = await client.get(target)
        record = audit.log("egress_drill", actor=principal.username, target=target,
                           blocked=False, status=response.status_code,
                           verdict="egress_reachable",
                           note="Host has outbound reachability; air-gap is NOT enforced here.")
        return {"blocked": False, "verdict": "egress_reachable", "target": target,
                "evidence": f"HTTP {response.status_code} returned from the target",
                "meaning": "This host can reach the internet. Enforce egress at the host "
                           "or deployment boundary before claiming an air gap.",
                "record": record}
    except Exception as exc:  # noqa: BLE001
        detail = f"{type(exc).__name__}: {exc}"[:200]
        record = audit.log("egress_drill", actor=principal.username, target=target,
                           blocked=True, verdict="blocked_unverified", error=detail)
        return {"blocked": True, "verdict": "blocked_unverified", "target": target,
                "evidence": detail,
                "meaning": "The outbound attempt failed, which is consistent with an "
                           "enforced air gap but does not prove one. A DNS or firewall "
                           "misconfiguration looks identical from here. Confirm with the "
                           "host firewall rules, and re-run the drill after each change.",
                "record": record}


# --- task board -------------------------------------------------------------
@app.get("/api/tasks")
def api_tasks_get(principal: Principal = Depends(require_csrf)):
    """Fetch global or role-specific tasks from the backend task board."""
    tasks_file = config.DATA_DIR / "tasks.yaml"
    if not tasks_file.exists():
        return {"tasks": []}
    return {"tasks": yaml.safe_load(tasks_file.read_text()) or []}

@app.post("/api/tasks")
def api_tasks_post(body: dict, principal: Principal = Depends(require_csrf)):
    """Add a task to the task board."""
    tasks_file = config.DATA_DIR / "tasks.yaml"
    tasks = yaml.safe_load(tasks_file.read_text()) if tasks_file.exists() else []
    body["id"] = f"task_{len(tasks)+1}"
    body["created_by"] = principal.username
    body["created_at"] = datetime.now(timezone.utc).isoformat()
    tasks.append(body)
    tasks_file.write_text(yaml.dump(tasks))
    audit.log("task.created", actor=principal.username, task_id=body["id"])
    return {"status": "ok", "task": body}

# --- role foundry -----------------------------------------------------------
# The compiler that PRODUCT.md calls the "Role/Skill Compiler". Three
# separations matter here and each has a reason to exist on its own:
#
#   POST /api/roles/draft     compile + validate, write nothing. The operator
#                             reviews the generated YAML before it exists.
#   POST /api/roles/install   write a reviewed draft as `draft` (unselectable).
#   POST /api/roles/approve   grant it authority. Separate from install because
#                             creating a bundle and granting it authority are
#                             different decisions, and a regulator asks who
#                             approved it, not who typed it.
#
# All three are admin-only. `require_admin` re-checks system_role on every
# call rather than trusting the session's cached persona list, and all three
# are audited, so the trail can answer "which grant did this person authorise".
class DraftRequest(BaseModel):
    role_id: str = Field(min_length=2, max_length=64)
    title: str = Field(min_length=1, max_length=120)
    persona: str = Field(min_length=1, max_length=200)
    owner: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=4000)
    subtitle: str | None = Field(default=None, max_length=240)
    upload_hint: str | None = Field(default=None, max_length=240)
    tools_allowed: list[str] = Field(default_factory=list, max_length=64)
    tools_denied: list[str] = Field(default_factory=list, max_length=64)
    reads: list[str] = Field(default_factory=list, max_length=64)
    denied: list[str] = Field(default_factory=list, max_length=64)
    prefer: list[str] = Field(default_factory=list, max_length=8)
    honesty: list[str] = Field(default_factory=list, max_length=8)
    panels: list[str] = Field(default_factory=list, max_length=16)
    artifacts: list[str] = Field(default_factory=list, max_length=16)
    citations: str = "required"
    refusal_policy: str = "strict"


class ApproveRequest(BaseModel):
    role_id: str = Field(min_length=2, max_length=64)


def require_admin(principal: Principal = Depends(current_principal)) -> Principal:
    """Authorise role reading of the compiler's menus. Admin only, re-checked on
    every request rather than trusting anything cached in the session."""
    if principal.system_role != "admin":
        raise ApiError(403, "ADMIN_REQUIRED",
                       "only an administrator can author or approve a role",
                       "Ask the appliance administrator to compile the role.")
    return principal


def require_csrf_admin(principal: Principal = Depends(require_csrf)) -> Principal:
    """CSRF then admin, for the endpoints that write a role.

    Order matters: `require_csrf` resolves the session first, so a request
    without a valid token never reaches the role check, and the endpoint that
    turns a draft into a running agent with filesystem grants is protected
    against a cross-site forged POST the way every other write here is.
    """
    return require_admin(principal)


@app.get("/api/roles/catalogue")
def api_roles_catalogue(principal: Principal = Depends(require_admin)):
    """What the grant step may offer, and the ceiling it is clamped to.

    Admin-gated because `ceiling_tools` is the organisation's whole permission
    surface; a member reading it learns what is granted elsewhere in the
    refinery, which is not theirs to see.
    """
    cat = foundry.catalogue()
    return {**cat, "roles_dir": str(config.ROLES_DIR)}


@app.post("/api/roles/draft")
def api_roles_draft(body: DraftRequest,
                    principal: Principal = Depends(require_csrf_admin)):
    """Compile and validate. Writes nothing and grants nothing."""
    try:
        draft = foundry.compile_draft(body.model_dump())
    except foundry.DraftError as exc:
        raise ApiError(422, "DRAFT_REJECTED", str(exc),
                       "Adjust the role definition and compile again.") from exc
    audit.log("role.drafted", actor=principal.username,
              role_id=draft.role_id, tools=sorted(draft.policy["tools_allowed"]),
              reads=draft.policy["reads"], status="draft",
              ceiling=len(foundry.organisation_ceiling()["tools"]))
    return draft.as_dict()

@app.post("/api/roles/install")
def api_roles_install(body: DraftRequest,
                      principal: Principal = Depends(require_csrf_admin)):
    """Compile and write a reviewed draft.

    Installs as `draft`, which is not in SELECTABLE_STATUSES, so the bundle is
    present on disk and visible in diagnostics but nothing is runnable under it
    until an administrator approves it as a separate, audited act.
    """
    try:
        draft = foundry.compile_draft(body.model_dump())
        info = foundry.install_draft(draft)
    except foundry.DraftError as exc:
        raise ApiError(422, "INSTALL_REJECTED", str(exc),
                       "Correct the definition, or remove the stale bundle first.") from exc
    audit.log("role.installed", actor=principal.username, **info)
    return {"installed": info, "draft": draft.as_dict(),
            "next": "Review the generated YAML, then approve to grant authority."}


@app.post("/api/roles/approve")
def api_roles_approve(body: ApproveRequest,
                      principal: Principal = Depends(require_csrf_admin)):
    """Promote a draft to `approved`, making it selectable.

    This is the call that turns a draft into a running agent with filesystem
    grants, so it carries CSRF on top of the admin check: it is exactly the
    request a cross-site attacker would want to forge.
    """
    try:
        info = foundry.approve_bundle(body.role_id)
    except foundry.DraftError as exc:
        raise ApiError(422, "APPROVE_REJECTED", str(exc),
                       "Only an installed draft can be approved.") from exc
    audit.log("role.approved", actor=principal.username, **info)
    return {"approved": info}