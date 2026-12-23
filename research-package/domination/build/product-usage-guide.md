# KARKHANA — Product Usage Guide

**Audience:** anyone who will *use* the workbench (engineer, officer, admin) or demo it. **Companion:** `onboarding-guide.md` (setup) and `architecture/00-architecture-and-process-flows.md` (how it works inside).

---

## 1. What the product does (and does not)

**Does:** turns a job — a scanned report, a document, a calculation, a coding ask — into a **finished, signable file** (Word/Excel/PPT) or **verified code**, using the organisation's **own** open-weight models, grounding every claim in the org's own documents, and **proving** nothing left the box.

**Does not:** chat for chat's sake; call any cloud API; require internet at run time; use a model picker that bypasses the router; widen permissions from the UI.

---

## 2. The screen — every feature, where it lives

```
┌───────────────────────────────┬──────────────────────────────┐
│  WORK AREA                    │  ROUTER DECISION             │
│  conversation + step trace    │   task class · model · why   │
│  artifact cards + downloads   │   lane · calibrated conf.    │
│                               ├──────────────────────────────┤
│                               │  SOVEREIGNTY WITNESS         │
│                               │   ✓ 0 external flows         │
│                               │   ✓ audit chain verified     │
│                               │   [Attempt external call]    │
│                               │   [Verify audit chain]       │
├───────────────────────────────┴──────────────────────────────┤
│  FILES   ROLES ★   MODELS   ONBOARD   JOBS   GOVERN   AUDIT  │
└──────────────────────────────────────────────────────────────┘
```

### Tabs

| Tab | What it is for |
|---|---|
| **WORK** (default) | drop a file / type a task; watch routing, tool calls, timings; open/download artifacts; approve/edit/deny the plan |
| **FILES** | generated deliverables + uploads (derived from audit) |
| **ROLES ★** | the org-owned role library: version, owner, allowed tools, citations policy, eval score |
| **MODELS** | registry table + admin approval queue (add a model without code) |
| **ONBOARD** | the Role Foundry walkthrough (compile a role from an SOP) |
| **JOBS** | async/batch lane (roadmap) with progress + resume |
| **GOVERN** | policy snapshot/history; locked guardrails |
| **AUDIT** | filterable event log + Verify chain + Simulate tamper + Export certificate |

### The three panels a sceptic needs
1. **Router decision** — task class, chosen model, plain-English reason, lane, calibrated confidence (words first).
2. **Sovereignty witness** — external-flow count (0), audit-chain record count + verified status, and two buttons (egress attempt, verify chain).
3. **Recent events** — live audit tail.

### Deliberately absent
Chat-only mode; cloud sign-in; decorative buttons; model pickers that skip the router; permission widening; fake green ticks (unbuilt panels show a dashed `preview` chip naming the planned endpoint).

---

## 3. First real task — the afternoon it clicks

**What you type:** *"Read this scanned inspection report, pull the key findings, and draft the approval note."* (attach the scan)

**What you see, in order:**
1. **Routing** — `vision_doc` → Qwen3-VL-4B, reason: image attachment + vision capability + fits 6 GB.
2. **Plan card** — steps, tools, model, KB sources, expected artifact → `[Approve]`.
3. **Step trace** — `ocr_vision(report.pdf)` → `kb_search("vibration alarm SOP")` → `extract_findings` → `gen_approval_note`, with timings.
4. **Findings table** — each field with `[source p#]`; damaged fields show **`ILLEGIBLE`**.
5. **Artifact card** — `approval_note_2026.docx` → `[Open] [Download]`.
6. **Witness** — still green; every step in the audit chain.

**What you did not have to do:** pick a model, wire a tool, configure a prompt, or trust a cloud.

---

## 4. Feature list (by capability)

### 4.1 Work — "it does the whole job" **[DEMO]**
Multi-step governed agent; plan→approve→act; budgets + stop conditions; verifier gate; real deliverables (docx/xlsx/pptx) + step-shown calculations; sandboxed code with tests.

### 4.2 Knowledge — "it knows our plant" **[DEMO]**
Local KB over the org's SOPs/manuals/correspondence; hybrid retrieval; mandatory `[source, page]` citations; **strict refusal** when the KB is silent; per-role corpus scoping.

### 4.3 Vision — "it reads paper" **[DEMO]**
Scanned PDFs, handwriting, P&IDs, photos; OCR-specialist + VLM cascade; low-confidence → `ILLEGIBLE`; disagreement flagging vs SOP.

### 4.4 Control — "we can prove it" **[DEMO]**
Live egress witness; hash-chained audit with a Verify button; deliberate-failure drill; integrity certificate; role-scoped tool permissions; autonomy ladder.

### 4.5 Models & platform — "it keeps working" **[DEMO]**
Capacity-aware router with explainable decisions; add a model = one registry row (no code); tier profiles 6/8/16/24 GB + CPU-only; offline install bundle; failure drills.

---

## 5. Roles — how the org builds its own workforce

**Clone → adapt → eval → approve → use.** The ONBOARD tab walks: *start → who is this for → what may it read → the interview (the heart) → what the system compiles → the eval → approval & registration → using it → earning autonomy.* A compiled role is **data** (`role.yaml` + `workstation.yaml`), versioned and owned by the org. Adding a role = dropping a folder.

---

## 6. Administration & governance (what the owner controls)

- **GOVERN tab:** policy snapshot/history; some guardrails are **locked** (egress, cloud fallback, telemetry) and cannot be changed.
- **Add a model (1 minute, no code):** drop weights → MODELS shows a pending row (size/quant/VRAM/licence-check/smoke-test) → admin approves → one registry entry + an audit record.
- **AUDIT tab:** filter, verify, tamper-drill, export certificate.
- **Rules:** members can *request* models/roles but cannot add them; every approval is audited.

---

## 7. The auditor's five minutes

Open **AUDIT** → filter by role/actor → press **Verify chain** (green) → press **Simulate tamper** (row turns red) → restore (green) → **Export certificate**. Open **SOVEREIGNTY WITNESS** → confirm 0 external flows → press **Attempt external call** → red per-process event. That is the sovereign claim, proven, not asserted.

---

## 8. When things go wrong (failure modes the user sees)

| Failure | What the user sees |
|---|---|
| Ollama down | honest "engine unreachable" chip |
| Model missing | router reroutes; visible downgrade |
| Agent stalls | MAX_STEPS stop + reason |
| Docker absent | `SANDBOX_MODE=local` + loud dev-mode banner + audit record |
| Low-confidence scan | `ILLEGIBLE` token + amber flag |
| Off-KB question | refusal + amber "NOT GROUNDED" banner |
| JSON schema break | markdown fallback (never an error) |

---

## 9. Adoption (after install)

Pilot one role for one unit → measure time-to-approval-note → add roles as SOPs change → widen to more units → (roadmap) pooled GPU + NAS + SSO for plant scale. The wedge: **adaptability** (roles as data) + **audit integrity** (hash chain), not feature count.

---

## 10. Quick reference card

- **For the user — three habits:** approve the plan; read the citations; trust the witness, not the badge.
- **For a role author — the order:** who → read-scope → interview → eval → approve → use.
- **For the admin — four things that must never be quietly changed:** egress policy, cloud fallback, telemetry, audit-chain writer.
- **The whole product in five sentences:** *(see `USER_GUIDE.md §13`)*.
- **Demoed vs claimed:** the demo tier does router + scan→Word + sandboxed code + multimodal + witness/audit + role compile; pooling/NAS/microVM/fine-tuning/SSO are slides with shipped config.
