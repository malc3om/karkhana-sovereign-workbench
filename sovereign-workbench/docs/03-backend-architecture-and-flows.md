# 03 — Backend Architecture & Process Flows (FINAL, locked)

**Status:** FINAL — locked 2026-09-20. Every flow below is grounded in the actual code
(file + line behaviour verified this date). Anything marked PLANNED names the exact
insertion point. If code behaviour changes, amend this file first (table at the bottom).

**How to read:** §1 deployment topology → §2 request lifecycle overview → §3–§10 each
subsystem with its exact process flow → §11 events/audit → §12 API contract → §13 error
model → §14 what is NOT built (locked).

---

## 1. Deployment topology (locked)

```
                    ┌── airlock (Docker network, internal:true) ──┐
                    │  ollama ── orchestrator ── qdrant            │
                    │      │            │                          │
                    │  ollama_models   workspace/ models/ kb/ logs │
                    │  HF_HUB_OFFLINE=1  (bind mounts)             │
                    │            │                                 │
                    │        edge proxy (nginx, ONLY published     │
                    │        component, loopback 127.0.0.1:8080)   │
                    └──────────────────┬──────────────────────────┘
                                       │ host loopback only
                              ┌────────▼────────┐
                              │  browser (UI)   │  dev: uvicorn direct, :7000
                              └─────────────────┘
sandbox containers: --network none, never on any network at all.
orchestrator spawns sandbox containers via bind-mounted /var/run/docker.sock.
firewall layer (host): default-deny + LOG with greppable marker (monitor/setup-firewall.sh).
```

**Invariants:** (a) no service except edge is published; (b) sandbox containers have no
network interface to the outside at all; (c) every component reads config from env with
localhost defaults (`config.py`); (d) Workspace/Uploads/Outputs/audit dirs self-create
on boot.

## 2. Request lifecycle — the one picture to memorise

```
POST /api/chat {text, attachments[]}
  │ task_id = uuid8
  ├─ route(text, attachments) ───────────────────────────── ⑤ ROUTER
  │    └─ RoutingDecision{task_class, model, reason, plan, fallbacks, confidence, stages}
  ├─ audit.log("router", task, task_class, model, reason, plan, confidence, stages)
  ├─ SSE: {"type":"router", ...decision}  → UI router card fills (proof of C2)
  ├─ agent_run(task_id, decision, text, attachments) ────── ⑥ AGENT LOOP
  │    ├─ for step in 1..MAX_STEPS:
  │    │    ├─ SSE {"type":"step"} → UI progress tick
  │    │    ├─ chat(model, messages) ───────────────────── ④ LLM CLIENT
  │    │    ├─ parse JSON → {tool,args} | {final} ───────── ③ PROTOCOL
  │    │    ├─ [PLANNED gate: policy_check(role,tool,args)]
  │    │    │     ├─ deny → SSE {"type":"blocked"} + observation "ACTION BLOCKED…"
  │    │    │     └─ allow → run tool ──────────────────── ⑦ TOOLBOX
  │    │    │                ├─ fs / sandbox / kb / vision / gen_docs
  │    │    │                └─ SSE {"type":"observation"} + audit(tool_call/tool_result)
  │    │    └─ append raw+observation to messages (ReAct context)
  │    └─ final → audit("final") → SSE {"type":"final"} → UI artifact card
  └─ stream ends; UI refreshes audit
POST /api/upload {file} → workspace/uploads/ + audit("upload")
GET  /api/audit?n → audit.tail(n)
POST /api/demo/egress-attempt → live egress probe + audit("egress_attempt")
```

**Numbered sections below follow the ⑤⑥⑦ markers.**

---

## 3. Module map (what lives where — locked)

```
models/registry.yaml            the single data file new models enter through
orchestrator/
  main.py          FastAPI: /, /api/health, /api/registry, /api/chat(SSE),
                   /api/upload, /api/audit, /api/demo/egress-attempt; mounts /css /js /assets
  config.py        ALL knobs: OLLAMA_BASE, LLM_TIMEOUT_S, VRAM_BUDGET(16),
                   REGISTRY_PATH, USE_LLM_JUDGE(1), JUDGE_MODEL, MAX_STEPS(12),
                   WORKSPACE/UPLOADS/OUTPUTS, SANDBOX_MODE(docker!)/IMAGE, KB_STORE, AUDIT_LOG
  llm.py           thin httpx client: chat() / chat_vision() / embed() / healthy()
  registry.py      ModelEntry + Registry.load/select — rank+VRAM sort, budget fit, fallbacks
  router/          rules.py (L0) · classifier.py (L1 keyword-v1) · router.py (cascade+L2 judge)
  agent/           loop.py (ReAct generator) · prompts.py (strict JSON protocol + rules)
  tools/           base.py Tool dataclass · fs_ops · exec_sandbox · kb_search ·
                    ocr_vision · gen_docs   → ALL_TOOLS (11 tools)
  audit.py         append-only JSONL, thread-locked, UTC ISO timestamps
kb/ingest.py       txt/md/csv/pdf(pypdf)/docx → 900/120-char chunks → kb/store.jsonl
sandbox/Dockerfile python:3.11-slim + pytest/numpy/pandas/sympy/matplotlib, non-root user
roles/<id>/        role.yaml (governance) + workstation.yaml (layout) + evals/*.jsonl*   [NEW in this doc set]
                   (*evals/ folders are contract-only today — eval content lands with Phase 1.5.2+2.4)
ui/                index.html (Pieces-style 4-step wizard + workstation) + css/style.css +
                   js/data.js (3 role defs) + js/app.js (wizard + live API + chat + GSAP-only decoration)
                   + assets/fonts (20× self-hosted PixelCode woff2) + js/vendor (gsap.min.js only)
```

## 4. ④ LLM client (`llm.py`) — process flow

```
chat(model, messages, temp=0.3, max=4096)
  → POST {OLLAMA_BASE}/v1/chat/completions {model, messages, temperature, max_tokens}
  → raise_for_status → choices[0].message.content (raw text out)
chat_vision(model, prompt, path)
  → base64 the image → user message [text + image_url data:...] → chat(temp=0.1)
embed(model, text) → POST {OLLAMA_BASE}/api/embed → embeddings[0]
healthy() → GET /api/tags (5 s) → {ok, models_pulled[]} | {ok:false, error}
```

**Rules:** no cloud URLs anywhere — `OLLAMA_BASE` defaults to `http://127.0.0.1:11434`;
in compose it is `http://ollama:11434`. Every caller treats failure as data
(`healthy()` never throws; the loop logs `model_error` and yields `error`).

## 5. ⑤ Router (`router/`) — process flow

```
route(text, attachments, registry?):
  1. L0 rules.classify_l0  (stdlib, instant)
       audio/image/sheet/pdf attachment kind+ext → class (+reason)  |  code verbs → "code"
  2. else L1 KeywordClassifier.classify(text)
       keyword counts per 8 classes → best, conf = top/total (0.30 default → conversation)
  3. if USE_LLM_JUDGE and conf < 0.5 → L2 _llm_judge(text)
       strict-JSON {class} via JUDGE_MODEL (qwen3:4b-instruct, temp 0.0); any failure → keep L1
  4. reg.select(task_class, VRAM_BUDGET_GB)
       capability = TASK_CAPABILITY[class] (code→code, calculation→reasoning, vision_doc→vision…)
       candidates sorted (rank, vram) → first that fits budget = primary, rest = fallbacks (+reason)
       nothing fits → smallest candidate + honest "nothing fits … with runtime swap" reason
  5. return RoutingDecision(task_class, model, reason+plan, plan=TASK_PLANS[class],
                            fallbacks, confidence(stages[0] or 1.0), stages[])
```

**Task classes (8, frozen):** code · doc_summary · rag_qa · vision_doc · data_analysis ·
calculation · draft_deliverable · conversation.
**Plans (frozen per class):** code=[draft, exec_sandbox(run+tests), fix-on-failure, final];
vision_doc=[ocr extract, structure, final]; draft_deliverable=[gather via kb/ocr, gen_docs, final]; …
**Degradation order (locked):** L2 judge fails → L1 answer stands; no model fits budget →
smallest + honest reason; empty registry → hardcoded `qwen3:4b`. Never crash, never guess silently.

---

## 6. ⑥ Agent loop (`agent/loop.py`) — process flow

```
run(task_id, decision, user_text, attachments):            # a GENERATOR of events
  system = SYSTEM_TEMPLATE(task_class, model, reason, plan, tool_docs)
  messages = [system, user_block(text + attachment list)]
  for step in 1..MAX_STEPS(12):
    yield {"type":"step"}                                  # UI progress tick
    raw = chat(model, messages, temp=0.2)  ──except──► audit("model_error"); yield error; RETURN
    parsed = _extract_json(raw)            # handles ```json fences
    if no {"tool"}:
        final = parsed.final or raw.strip()
        audit("final", steps, answer[:500]); yield {"type":"final"}; RETURN
    tool = lookup(parsed.tool) in ALL_TOOLS
    if unknown:  observation = "error: unknown tool … Valid: […]"      # corrective, no crash
    else:
      [PLANNED] gate = policy_check(role, tool, args)      # Phase 1.5.2 insertion point
              deny → yield {"type":"blocked"}; observation = "ACTION BLOCKED…"
      [BUILT] yield {"type":"tool"}; audit("tool_call")
              result = tool.run(args) ──except──► observation = "error: Type: msg"
              yield {"type":"observation"}; audit("tool_result")
    messages += [assistant:raw, user:"OBSERVATION:\n"+observation]   # ReAct context growth
  yield {"type":"error", "max steps reached"}               # budget enforced, never infinite
```

**Protocol rules (locked, from `prompts.py`):** one tool call per turn; follow the plan;
read observations before deciding; code MUST be verified via exec_sandbox before final;
cite KB as `[source, page]`; deliverables go to `outputs/`; on double tool error, adapt
the approach instead of repeating. **Context note:** history grows unboundedly within a
run — MAX_STEPS is the circuit breaker (a summarisation/compaction pass is future work,
not in this lock).

## 7. ⑦ Toolbox — per-tool process flows

| Tool | Module | Flow (locked) |
|---|---|---|
| `read_file` / `write_file` / `list_files` | `fs_ops.py` | `_jail(path)`: resolve against WORKSPACE; absolute-or-traversal outside → `PermissionError` (becomes an observation). read ≤50K chars; write mkdirs parents; list ≤200 entries via rglob |
| `exec_sandbox` | `exec_sandbox.py` | `docker run --rm --network none --memory 1g --cpus 1 --pids-limit 128 -v WORKSPACE:/work -w /work swb-sandbox:latest python <path>`; 120 s timeout; returns `exit=N` + last 4000 chars. Local mode: runs host `python` + prints WARNING (dev only) |
| `run_tests` | `exec_sandbox.py` | Same container but `pytest -v <test_path>` (180 s). Failure → agent repairs once, reruns |
| `kb_search` | `kb_search.py` | Load store.jsonl → tokenise (lowercase, stopword strip) → overlap score `\|q∩d\|/\|q\|` → top_k=5 with score>0 → `[source pN] text[:700]`. Empty store → "KB empty, ingest first". No hits → honest "no KB match" |
| `ocr_vision` | `ocr_vision.py` | Resolve path (workspace → uploads fallback → error string) → `_vision_model()` = first registry entry with `vision` capability (else `qwen3-vl:4b-instruct`) → `chat_vision` with structured markdown prompt |
| `extract_findings` | `ocr_vision.py` | Same as above with the inspection-report prompt: metadata + numbered severity rows + measured values with units; `ILLEGIBLE` for unreadable parts [PLANNED upgrade: strict-JSON schema via Phase 1.5.3] |
| `gen_approval_note` | `gen_docs.py` | Lazy `python-docx` import (clear install hint if missing) → MRPL header + 4 sections + signature block → `outputs/approval_note_YYYYMMDD_HHMMSS.docx` → "saved … in outputs/" [PLANNED: provenance sidecar Phase 1.5.4] |
| `gen_excel` | `gen_docs.py` | openpyxl Workbook → headers+rows → live `=SUM(lastcol2:lastcolN)` → `outputs/<filename>` |
| `gen_ppt` | `gen_docs.py` | python-pptx → title slide + 8-bullet continuation slides → `outputs/<filename>` |

**Tool contract (locked):** `Tool(name, description, args_schema, fn)`; `run(args)` = `fn(**args)`;
every tool returns a **string**; tools never throw past the loop (exceptions become
observations); tools never import the router/loop (no cycles); new tools are added by
exception only (registry stays at 5 families).

---

## 8. KB ingest (`kb/ingest.py`) — process flow

```
python kb/ingest.py [folder]            (default: demo/seed)
  for each file (.txt/.md/.csv direct; .pdf via pypdf; .docx via python-docx;
                 missing lib → "[skip] <name>: pip install …" and continue):
    text = extract(f)  →  whitespace-normalised
    chunks = 900-char windows, 120-char overlap, {id: source#n, source, page, text}
  write kb/store.jsonl (one JSON object per line)
```

**Locked notes:** (a) page defaults to 1 — per-page tracking for scanned PDFs arrives with
the Phase 1.1 `pdf_pipeline.py`; (b) the Qdrant+bge-m3 upgrade keeps the `kb_search`
signature, so router/loop are unaffected; (c) ingest is offline and deterministic.

## 9. Roles as data (`roles/<id>/`) — process flow

```
roles/maintenance-approval-drafter/role.yaml        governance (reads, denials, tools,
roles/inspection-drawing-reviewer/role.yaml          budgets, autonomy, verifier, evals)
roles/internal-tools-engineer/role.yaml
roles/*/workstation.yaml                             layout (title, quick tasks, uploads,
                                                     panels, todo defaults, plan gate)
roles/README.md                                      the bundle contract
```

**Locked rules:** layout can never widen permissions (the gate reads `role.yaml` only);
every run will record role id + version (Phase 1.5.2); autonomy starts at L1;
L2 needs evals ≥90% + verifier track record; cloning a reference role is the
recommended authoring path.

## 10. Audit + sovereignty proof — process flows

```
audit.log(event, **payload)                      # orchestrator/audit.py
  → {ts: UTC ISO seconds, event, **payload} as one JSONL line, thread-locked append
  → returns the record (the egress endpoint returns it to the UI)

audit.tail(n) → last n parsed records (FileNotFound → [])

POST /api/demo/egress-attempt?url=…               # the deliberate-failure beat
  → try GET(url, 3 s): success → audit("egress_attempt", blocked=False, DEV-HOST note)
  → except: audit("egress_attempt", blocked=True, error[:200])

[PLANNED Phase 2.1] hash chain: each record gains prev_hash/hash (SHA-256 canonical);
  GET /api/audit/verify re-walks the chain; UI "Verify chain" → green/red; tamper drill included.
[PLANNED Phase 2.3] Falco eBPF (preferred) or Zeek → /ws/radar → UI radar; dev-host honest badge.
```

**Firewall rule (locked):** default-deny + LOG with the greppable marker
`SWB_BLOCKED_EGRESS` (`monitor/setup-firewall.sh`); rehearse on Linux, declare honestly elsewhere.

---

## 11. Event catalogue (locked — names never change once consumed)

BUILT: `router` · `tool_call` · `tool_result` · `final` · `model_error` · `task_error` ·
`upload` · `egress_attempt`.
PLANNED (Phase 1.5.2/2.x): `tool_gate` · `blocked` · `signoff_required` · `plan_proposed` ·
`plan_approved/edited/denied` · `task_created/completed` · `model_added/requested` ·
`role_approved/retired` · `grounding_warning` · `provenance_written` · `policy_sealed/changed`.

## 12. API contract (locked)

| Method & path | Input | Output / stream | Events emitted |
|---|---|---|---|
| `GET /` | — | `ui/index.html` | — |
| `GET /api/health` | — | `{inference:{ok,models_pulled[]\|error}, registry_models[], vram_budget_gb, sandbox_mode}` | — |
| `GET /api/registry` | — | `{models:[ModelEntry…], vram_budget_gb}` | — |
| `POST /api/chat` | `{text, attachments[{name,kind}]}` | NDJSON stream: `router → step → tool → observation → … → final\|error` (+`blocked` when gate lands) | router, step, tool_call, tool_result, (blocked), final, model_error/task_error |
| `POST /api/upload` | multipart file | `{saved, size}` | upload |
| `GET /api/audit?n=` | `n` | last n records | — |
| `POST /api/demo/egress-attempt?url=` | optional url | `{blocked, record}` | egress_attempt |

**Contract rules (locked):** honest failure states (no fake success); every mutation writes
an audit record; the UI never adds a control before its endpoint exists (preview-chip
pattern is the interim); event names are append-only, payloads additive-only.

## 13. Error model (locked)

| Failure | Behaviour (no exceptions past the boundary) |
|---|---|
| Model call fails | log `model_error`, yield `error`, stop — no retry storm |
| JSON unparsable / no `tool` key | treat as `final` (raw text) — the model "answered" |
| Unknown tool | corrective observation listing valid tools — loop continues |
| Tool raises | observation = `"error: Type: msg"` — loop continues |
| Judge (L2) fails | keep L1 class — cascade degrades, never crashes |
| Registry empty | hardcoded `qwen3:4b` fallback |
| KB file missing | `"KB empty. Ingest documents first: …"` |
| Image missing | `"error: image not found in workspace: …"` |
| Missing python-docx/openpyxl/pptx/pypdf | clear `pip install …` hint string, not a traceback |
| Sandbox image missing | exact `docker build …` command in the message |
| MAX_STEPS reached | `yield error "max steps (12) reached"` — bounded, named |

## 14. What is NOT built (locked — do not claim)

Reconciled against the working tree on 2026-09-26. Anything listed here is
absent, and the interface must not imply otherwise.

**Still not built:** Role Compiler backend (interview → compile → eval → signed
bundle; the UI panel is a shell) · task-board backend · wizard backend (sealed
config persistence) · model-approval backend · radar websocket (`/ws/radar`) ·
provenance sidecar · structured-JSON extraction schema · routing eval harness ·
`STATE.md` resume · offline-bundle installer · PaddleOCR lane · Needle engine
(`NEEDLE_ENABLED` is off and the UI reports `not-integrated`).

**Was listed here before 2026-09-26 and is now built** — corrected, because a
"not built" list that lies is worse than none: hash-chained audit + verify +
certificate (2.1) · refusal banner/verifier (2.2) · BM25/dense hybrid retrieval
with `[source, page]` citation enforcement (3.x) · files + downloads backend ·
sealed policy snapshots · the Bun/TypeScript workstation UI and its air-gapped
build (`bun run build` → `ui/`, no CDN).

**Not verified on this host, and therefore not claimed:** real VLM read quality
for the NEW-T1/NEW-T2 verifier, and GPU/OCR behaviour — Ollama is not running
locally and no GPU host is attached. The verifier's logic is covered by
hermetic tests with the model call stubbed; the model's reading is not.

## Amendments

| Date | Change | Author |
|---|---|---|
| 2026-09-20 | v1.0 locked | team |
| 2026-09-20 | **Amendment 1 — final verification pass.** Module map corrected to the shipped UI (`index.html` Pieces-style wizard + workstation, `css/style.css`, `js/data.js`, `js/app.js`, 20× PixelCode woff2, `js/vendor/gsap.min.js` only — ScrollTrigger present but unused); `roles/<id>/evals/` marked contract-only (folders do not exist yet); §4 LLM-client flow verified line-by-line against `llm.py`; added the verified note that Qwen3-VL requires **Ollama ≥ 0.12.7**; §13 error model confirmed against real error strings. | team |
| 2026-09-26 | **Amendment 2 - new modules, and the 14. reconciliation above.** Added to the module map: orchestrator/planner.py (NEW-T3 pre-flight validator; RoutingDecision.preflight carries the verdict, and it is unchecked-without-a-policy rather than silently ok), orchestrator/kb/okf.py + orchestrator/tools/kb_search.py (OKF curated lane with auto/okf/kb routing and a relevance floor, OKF_MIN_SCORE), rewritten orchestrator/tools/ocr_vision.py (NEW-T1 tiled double read, NEW-T2 value-level cross-model agreement; chat_vision gained a temperature parameter so the two reads are genuinely independent). kb_search citations now resolve to kb/okf/<file>.md + Lstart-Lend, a path a reviewer can open. Plan flow extended: the plan event carries preflight, approval re-validates the edited plan and refuses with 422 PLAN_PREFLIGHT_BLOCKED. Fixed: the approve path read a non-existent body.allow_step_editing, so every operator step edit raised AttributeError. /api/registry now also returns knowledge_lanes and vision_models so the UI reports lane state instead of assuming it. tests/test_agent_loop.py added (26 hermetic tests). | team |
