# Backend Build Checklist — KARKHANA (PS 26117)

**Purpose:** the concrete, ordered list of what to build on the backend, mapped to requirement IDs (`REQUIREMENTS.md`) and build-plan task IDs (`IMPLEMENTATION_PLAN.md`). Status vocabulary: **BUILT** (exists today per project docs) · **PARTIAL** · **PLANNED** · **NOT-BUILT**. Do not mark anything BUILT without a reproducible check.

> **CONFLICT / caveat:** the cited non-overridable source of truth `sovereign-workbench/models/registry.yaml` is **absent from the workspace** as delivered to this research effort. All registry facts below are taken from `ARCHITECTURE.md §4.3`, which itself claims to mirror the registry. Re-point this checklist at the real registry file before execution.

**Guiding constraints (from IMPLEMENTATION_PLAN, do not violate):** (1) every change maps to a verbatim PS criterion; (2) never fake sovereignty; (3) the **6 GB profile is the release gate**; (4) no framework migrations (Ollama + hand-rolled loop stays); (5) fresh identity, no reuse; (6) demo on public data only.

---

## A. Core platform

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-CORE-1 | FastAPI app skeleton with health/registry/audit endpoints | `GET /api/health`, `/api/registry`, `/api/audit` return JSON | FR-CORE-1 | Phase 0.2–0.3 | PARTIAL |
| B-CORE-2 | Single-file UI served by `main.py` at `/` | `/` returns 200 with tabs + witness pane | FR-UI-1 | Phase 1.5 (2026-09-20 pass) | PARTIAL |
| B-CORE-3 | Deterministic config snapshot / seal on first run | signed, versioned config written; later changes are diffs with author | FR-ONB-7 | ONBOARDING §1 step 7 | PLANNED |
| B-CORE-4 | Local-only storage layout (`outputs/`, `uploads/`, `roles/`, `models/`, `kb/`, `audit/`) | dirs created and confined; writes cannot escape `outputs/` | FR-CORE-2 / NFR-SEC-2 | — | PLANNED |

## B. Model registry & capacity-aware router

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-MODEL-1 | `models/registry.yaml` with `version:`, per-model id/size/quant/capability/licence/enabled | registry parses; `registry_version` surfaces in audit | FR-MODEL-1 / 1.5.1 | 1.5.1 | PARTIAL (file missing in this workspace) |
| B-MODEL-2 | L0 rules → L1 classifier → L2 judge (tiny model) task classification, ≤8 classes | router tests pass; ambiguous prompts resolved by L2 | FR-MODEL-4 | 1.4 / 1.5.5 | PLANNED |
| B-MODEL-3 | **L3 placement** (fits current free VRAM / queue / node?) → `{node,model,quant,ctx,lane}` | refuses to plan a model that does not fit the budget | FR-MODEL-5 | ARCHITECTURE §4.1 | PLANNED |
| B-MODEL-4 | **L4 policy** (role allowed? interactive vs async?) → allow/downgrade/queue | role-forbidden model downgrades visibly | FR-MODEL-6 | §4.1 | PLANNED |
| B-MODEL-5 | Explainable routing card: task class · model · reason · lane · calibrated confidence | every decision rendered with words-first confidence | FR-MODEL-7 / 1.5.5 | 1.5.5 | PARTIAL |
| B-MODEL-6 | Registry fallback on missing model → reroute + visible downgrade | disabling a model reroutes without crash | FR-MODEL-8 | 0.7 / 4.5 | PLANNED |
| B-MODEL-7 | Admin model-approval flow: request → pending row (size/quant/VRAM/licence/smoke test) → approve → append one registry entry + audit | member cannot add; admin can; audit record written | FR-MODEL-9 | ONBOARDING §5 | PLANNED |

## C. Agent loop (governed)

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-AGENT-1 | ReAct loop with role-scoped plan templates | multi-step task runs to completion with visible trace | FR-AGENT-1 | Phase 1 | PARTIAL |
| B-AGENT-2 | Budgets per role: max steps / tokens / wall-clock / tool calls | budget exhausted → graceful stop + reason logged | FR-AGENT-2 / 1.3 | 1.3 | PLANNED |
| B-AGENT-3 | Stop conditions + failure taxonomy (no-progress, tool-thrash, citation-miss, hallucinated-citation, budget-exhausted) | each failure mode reproducible and logged | FR-AGENT-3 | ARCHITECTURE §6 | PLANNED |
| B-AGENT-4 | **Guard-before-tool gate** `policy_check(role, tool, args)` (deny tools, write-root confinement, L1 sign-off flag) | hermetic tests: denied tool blocked, `../../secrets` blocked, allowed passes, L1 flag set; every allow AND block audited | FR-AGENT-4 / FR-SB-5 | **1.5.2** | PLANNED |
| B-AGENT-5 | Plan → Approve (human gate) → Act; `plan_proposed/approved/edited/denied` events; Plan card in feed | run pauses at plan; edit is audited; deny returns task to queued | FR-AGENT-5 | ONBOARDING §6 | PLANNED |
| B-AGENT-6 | `STATE.md` checkpointing, resumable after crash | restart resumes from checkpoint mid-flow | FR-AGENT-6 | ARCHITECTURE §6 | PLANNED |
| B-AGENT-7 | Verifier gate before autonomy (schema/assertion/grader) | loop cannot reach L2/L3 without passing verifier | FR-AGENT-7 | ARCHITECTURE §6 | PLANNED |
| B-AGENT-8 | Autonomy ladder L1→L2→L3, one-click demotion | L1 always asks; L2 reads immediate, writes ask; L3 unattended but gated | FR-AGENT-8 | ONBOARDING §6 | PLANNED |
| B-AGENT-9 | Multi-step integration test with hermetic fake LLM | asserts write→run→verify order + MAX_STEPS guard | FR-AGENT-9 | 1.3 | PLANNED |

## D. Tool layer

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-TOOL-1 | `fs_read`, `fs_write` (confined to `outputs/`) | path-traversal blocked; writes confined | FR-TOOL-1/2 | 1.5.2 | PLANNED |
| B-TOOL-2 | `exec_sandbox` (fresh container, `--network none`, mem/cpu/pids caps, only `workspace/` mounted, disposed after run) | generated code cannot reach network | FR-TOOL-3 / FR-SB-1..4 | ONBOARDING §7 | PARTIAL |
| B-TOOL-3 | `run_tests` + verify; agent writes `test_*.py`, one repair iteration | code task ends with visible `pytest` PASS | FR-TOOL-4 | **1.2** | PLANNED |
| B-TOOL-4 | `kb_search` with `[source, page]` citations; BM25 + optional dense fuse | gold queries rank the right SOP clause #1 | FR-TOOL-5 / FR-KB-1..3 | 2.2, 3.1–3.3 | PARTIAL |
| B-TOOL-5 | `ocr_vision` + `extract_findings` → strict JSON (metadata, findings[confidence,severity,page], illegible[], extraction_confidence) with markdown fallback | malformed JSON degrades to markdown, never errors | FR-TOOL-6 | **1.5.3** | PLANNED |
| B-TOOL-6 | `pdf_ingest` (PyMuPDF page raster → per-page pipeline) preserving page numbers | 3-page scan yields `p1/p2/p3` citations incl. `ILLEGIBLE` | FR-TOOL-7 / FR-KB-3 | **1.1** | PLANNED |
| B-TOOL-7 | `gen_docs` → `.docx` / `.xlsx` / `.pptx` from org templates, live formulas | artefact opens; re-open-and-diff verification passes | FR-TOOL-8 / FR-DOC-1..5 | Phase 4 | PARTIAL |
| B-TOOL-8 | `calc` with steps shown (sympy) | calculation returns step list, not just a number | FR-TOOL-9 | ARCHITECTURE §7 | PLANNED |
| B-TOOL-9 | `memory_read`/`memory_write` (Markdown source-of-truth) | memory survives restart, auditable | FR-TOOL-10 | ARCHITECTURE §7 | PLANNED |
| B-TOOL-10 | Tool registry fixed at **5 families** (no more) | small models keep tool-selection accuracy | FR-TOOL-11 | IMPLEMENTATION_PLAN lessons | PLANNED |
| B-TOOL-11 | Provenance sidecar (`<name>.provenance.json`) + `verify_provenance(path)` | generate→verify green; flip one byte→verify red | FR-DOC-7 | **1.5.4** | PLANNED |

## E. Sandbox

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-SB-1 | Docker sandbox image with pytest + pinned deps | image builds offline from SSD bundle | FR-SB-1 | 1.2 / 4.1 | PARTIAL |
| B-SB-2 | `SANDBOX_MODE=local` fallback with loud dev-mode banner + audit record | isolation-off is declared, never silent | FR-SB-6 | ONBOARDING §7 | PLANNED |
| B-SB-3 | Production tier (CubeSandbox microVM + CubeEgress L7) as config, not demo | documented + shipped config only | FR-SB-4 | ARCHITECTURE §7 | NOT-BUILT (roadmap) |

## F. Knowledge base

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-KB-1 | Ingestion: structure-aware chunking (clause-level with heading paths), table-aware, page-aware | page numbers survive into citations | FR-KB-2/3 | 3.3 | PLANNED |
| B-KB-2 | Vector store (Qdrant default; LanceDB/SQLite laptop tier) | local only, no cloud | FR-KB-1 | ARCHITECTURE §7 | PLANNED |
| B-KB-3 | Hybrid retrieval (BM25 + optional dense) + reranker | routing accuracy improves or is honestly kept | FR-KB-4 | 3.1–3.2 | PLANNED |
| B-KB-4 | Refusal policy `strict` + grounding-warning when `kb_search` score < threshold | off-KB question → amber banner; on-KB → `[source p#]` | FR-KB-5 | **2.2** | PLANNED |
| B-KB-5 | Per-role corpus scoping (denied paths enforced) | role can't read files outside its scope | FR-KB-6 | ARCh §5.2 | PLANNED |
| B-KB-6 | Embeddings on CPU (Qwen3-Embedding-0.6B) to avoid VRAM contention | embedder never fights chat model on 6 GB | FR-KB-7 | Phase 3.2 | PLANNED |
| B-KB-7 | **OKF curated-knowledge layer** (Google Open Knowledge Format v0.1): one concept per markdown file + YAML frontmatter (`type`/`timestamp`/`status`/`tags`), `index.md` progressive disclosure, git-versioned; role bundles, metric/approval definitions, runbooks, schemas move to it; curated questions route OKF-first (file reads), raw evidence routes to `kb_search`; files enter the hash-chained audit | curated question answered by reading 1–3 OKF files with citations; a stale duplicate can't outrank the current spec; OKF bundle included in Verify-chain | FR-KB-10 | Phase 3 | PLANNED |

## G. Sovereignty & audit (the evidentiary core)

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-SOV-1 | Egress default-deny topology: Docker `internal:true` net; only loopback-bound edge proxy published | no container can reach outside | FR-SOV-1 | Phase 0 | PLANNED |
| B-SOV-2 | Host firewall default-deny + LOG with greppable marker; `dmesg` witness | deliberate egress attempt produces a named log line | FR-SOV-2 | **2.3** / 4.2 | PLANNED |
| B-SOV-3 | Per-process witness (Falco eBPF preferred; Zeek conn.log alt) → file tail → `/ws/radar` websocket | egress attempt → red per-process event on radar within 2 s | FR-SOV-3 | **2.3** | PLANNED |
| B-SOV-4 | Dev-host fallback badge: "DEV: enforcement off" | never shows fake green when enforcement is off | FR-SOV-4 / NFR-USE-4 | ONBOARDING §7 | PLANNED |
| B-SOV-5 | `POST /api/demo/egress-attempt` deliberate-failure button | red event appears; audited | FR-SOV-5 | Phase 0/2.3 | PARTIAL (endpoint named in docs) |
| B-SOV-6 | Hash-chained audit: each record `prev_hash` + `hash` (SHA-256 canonical) | editing a line makes verify RED | FR-AUD-1..2 | **2.1** | PLANNED |
| B-SOV-7 | `GET /api/audit/verify` re-walks the chain; UI "Verify chain" green/red | RED after tamper; green after restore | FR-AUD-3 | **2.1** | PLANNED |
| B-SOV-8 | `POST /api/audit/tamper-drill` + `GET /api/audit/certificate` (integrity certificate) | drill reproducible on stage | FR-AUD-4 | 2.1 | PLANNED |
| B-SOV-9 | Audit event catalogue (names are contract): `router`, `tool_gate`, `blocked`, `plan_proposed/approved/edited/denied`, `signoff_required`, `task_created`, `model_added`, `export` | every event emits with role id + version | FR-AUD-5 | REQUIREMENTS §22.4 | PARTIAL |

## H. Deliverable generation & provenance

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-DOC-1 | Approval-note `.docx` generator from org template + provenance section | `.docx` opens in Word with table + citations | FR-DOC-1 | Phase 1/4 | PARTIAL |
| B-DOC-2 | `.xlsx` generator with live formulas | formulas recompute on open | FR-DOC-2 | Phase 4 | PARTIAL |
| B-DOC-3 | `.pptx` generator (org template driven) | deck opens with populated slides | FR-DOC-3 | Phase 4 | PLANNED |
| B-DOC-4 | Artefact verification: schema check + reopen-and-diff (paragraph/table/sheet counts, key-field presence) | handover blocked on verification fail | FR-DOC-4 | ARCHITECTURE §7 | PLANNED |
| B-DOC-5 | Provenance sidecar + verify (see B-TOOL-11) | as above | FR-DOC-7 | 1.5.4 | PLANNED |

## I. Roles, the Role Foundry, tasks, admin

| # | Build item | Done when | FR | Task | Status |
|---|---|---|---|---|---|
| B-ROLE-1 | Role bundle format `role.yaml` (governance) + `workstation.yaml` (layout); 3 seed roles | 6/6 role YAMLs parse; layout cannot widen permissions | FR-ROLE-1..2 | done 2026-09-20 | PARTIAL |
| B-ROLE-2 | `GET/POST /api/roles`, `POST /api/compile-role`, `/api/roles/…/evaluate`, `/approve` | compile → eval → approve → use, no code | FR-ROLE-3..5 | ONBOARDING §6 | PLANNED |
| B-ROLE-3 | Role eval runner + human review page (accept/reject with reason) | a role cannot reach L2/L3 without passing | FR-ROLE-6 | ARCHITECTURE §5.3 | PLANNED |
| B-ROLE-4 | Task board: `GET/POST /api/tasks`, `/assign`, `/run`, `/complete` | task carries artifact + `sha256` + `audit_ref` | FR-TASK-1..8 | ONBOARDING §4 | PLANNED |
| B-ROLE-5 | One-off workflow DAG compiler (NL objective → IR/JSON DSL) — *competitive parity item* (see INFINOVA in teardown) | objective compiles to a validated acyclic graph with assignable gates | FR-ROLE-7 | NEW-T5 (see gap map) | NOT-BUILT |
| B-ADM-1 | Admin/back-office: audit viewer + filters, chain verify, task board admin, model approval, role approval, policy snapshot/history | every record inspectable; immutable trail | FR-ADM-1..6 | REQUIREMENTS §21 | PLANNED |

## J. Storage, schema & back-office backing (per-flow requirement)

Every flow where a user submits, books, reports or is identified must have **real storage**, **validation**, a **back-office view**, and an **immutable audit trail**. Minimal schema:

```sql
-- SQLite (laptop tier) / Postgres (server tier)
CREATE TABLE users      (id TEXT PK, name TEXT, designation TEXT, role_entitlements TEXT JSON, created_utc TEXT);
CREATE TABLE tasks      (id TEXT PK, title TEXT, assignee TEXT FK, created_by TEXT, role_id TEXT,
                         inputs TEXT JSON, due TEXT, status TEXT, artifact_path TEXT, artifact_sha256 TEXT,
                         audit_ref TEXT, created_utc TEXT);
CREATE TABLE artifacts  (id TEXT PK, task_id TEXT FK, path TEXT, mime TEXT, sha256 TEXT,
                         provenance_path TEXT, created_utc TEXT);
CREATE TABLE role_bundles(id TEXT PK, version TEXT, owner TEXT, tools_allowed TEXT JSON, tools_denied TEXT JSON,
                          refusal_policy TEXT, eval_score REAL, approved_by TEXT, approved_utc TEXT);
CREATE TABLE model_registry_row(id TEXT PK, size_gb REAL, quant TEXT, capability TEXT, licence TEXT,
                          enabled INT, registry_version TEXT, approved_by TEXT, approved_utc TEXT);
CREATE TABLE kb_sources (id TEXT PK, path TEXT, mode TEXT, last_indexed_utc TEXT, page_map TEXT JSON);
-- Immutable, append-only, hash-chained:
CREATE TABLE audit_events(id INTEGER PK, ts_utc TEXT, actor TEXT, role_id TEXT, role_version TEXT,
                          event TEXT, payload TEXT JSON, prev_hash TEXT, hash TEXT);
```

Validation rules: `status` enum (`queued|in_progress|waiting_on_you|done|failed`); `artifact_sha256` recomputed on read; `audit_events.hash = sha256(canonical(prev_hash||payload||ts))`; role approvals require an `approved_by`; model approvals require licence + smoke-test pass.
Back-office views required: **AUDIT** (filter by actor/event/role, verify chain, tamper drill, export certificate), **TASKS** (My tasks / Team board), **MODELS** (registry + pending approval), **ROLES** (library + eval scores + owners), **GOVERN** (policy snapshot/history). *These satisfy the "real storage + tracked back-office" accept criterion.*

---

## K. Error paths, handoff notes & rollback (production-readiness)

- **Error paths:** Ollama down → honest engine-unreachable chip; model missing → registry reroute + visible downgrade; agent stall → MAX_STEPS stop + reason; Docker absent → `SANDBOX_MODE=local` + loud banner + audit record; OCR low-confidence → `[ILLEGIBLE]`; KB miss → refusal + amber banner; JSON schema break → markdown fallback; disk full → preflight hard-stop with the missing-model names.
- **Handoff notes:** all endpoints named in REQUIREMENTS §21 (built + planned); env vars in REQUIREMENTS Appendix B; on-disk layout in §22.1. A new engineer can wire the backend from `REQUIREMENTS.md` alone.
- **Rollback method:** config is a **versioned signed snapshot** (ONBOARDING §1 step 7); changes are **diffs with an author**; `enabled:false` disables a model; roles are versioned bundles — reverting = re-pointing to the prior version. Audit chain is append-only, so rollback of *code* never rewrites *history*.
