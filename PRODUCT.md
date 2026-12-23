# PRODUCT.md — What we are building

**PS 26117 · MRPL · SIH 2026** · anchor document. If a decision, slide, or line of
code contradicts this file, this file wins or gets changed deliberately.

Companion docs: `ARCHITECTURE.md` (how it is built, link audit, stack, tiers),
`IMPLEMENTATION_PLAN.md` (build + venue checklist), `REQUIREMENTS.md` (the numbered
requirement set — FR/NFR IDs with priority, honest status, verification class, and PS
traceability), `ONBOARDING_AND_WORKSTATIONS.md` (first-run flow, workstations, task board).

---

## 0. The short answer

A refinery installs **one box or one server** with **no internet path to it, ever**.
On it runs an AI that works the way Claude and Codex work — you give it a job, it
carries the job through to a **finished Word/Excel/PPT file** — but it runs on the
refinery's **own open-weight models**, and it can **prove** that nothing left the
building.

The part almost nobody else is building: **the refinery's own staff define their
own AI roles on day one.** We do not ship agents we invented. We ship an
onboarding flow that reads their SOPs, interviews their officers, and **compiles
roles as versioned files the organisation owns**. Adding a role = dropping a
folder. Adding a model = adding a line. No code changes for either.

---

## 1. The problem as the user actually feels it

Three facts, no jargon:

1. A refinery runs on **paper-shaped knowledge work**: approval notes, board
   decks, engineering calculations, internal tool scripts, review of scanned
   drawings and inspection reports.
2. That work is **confidential by policy** — P&IDs, financials, vendor
   negotiations, unreleased designs, internal correspondence. It cannot go to a
   cloud assistant. So it is done **manually, slowly**.
3. Meanwhile the same engineers **do paste it into public tools anyway**, because
   the manual route is too slow and the cloud route is good. This is the real
   competitor, and the PS says so out loud.

**Therefore the product has one job:** make the on-premises path *fast and good
enough that nobody wants the illegal shortcut.* Sovereignty that degrades
productivity is not a solution; it is a different problem.

---

## 2. What we are building — three layers, all three required

| Layer | Contents | Why it exists | How it is proven |
|---|---|---|---|
| **Capability** | Multi-model registry + capacity-aware router, governed agent loop, tool layer (file IO, sandboxed code exec, KB search, OCR/vision, doc generation), real deliverables | Without this it is useless — the PS's complaint is *"nothing deployable exists that industrial users can actually work with"* | Four demo flows run live, twice, unattended |
| **Permission** | Provable zero egress (topology + firewall + per-process witness), hash-chained tamper-evident audit, refusal-on-no-evidence, role-scoped tool permissions, autonomy gates | Without this a PSU cannot approve deployment. The PS states the proof **is** the sovereign claim, not a description of it | Live egress attempt → red witness event; audit chain verifies green, and goes RED after tampering |
| **Ownership** | Onboarding wizard → **Role/Skill Compiler** → versioned role bundles + evals + human approval | Without this it stays a pilot demo. Adoption dies when the vendor's assumptions don't match the org's real workflow | Compile a working role from SOPs live, in minutes, without touching code |

**We ship all three.** Competitors in this PS ship layer 1 and *assert* layer 2.
Layer 3 is close to unclaimed territory.

---

## 3. What it looks like on screen

One screen, no build step, localhost. Left: the conversation. Right: three panes
that exist to answer a sceptic.

```
┌───────────────────────────────┬──────────────────────────────┐
│  WORK AREA                    │  ROUTER DECISION             │
│                               │   task: vision_doc           │
│  you: [drops scanned          │   → qwen3-vl-4b-instruct    │
│   inspection report.pdf]      │   why: image attachment,     │
│                               │        vision capability,    │
│  ● routing: vision_doc        │        fits 6 GB budget      │
│  ⚙ ocr_vision(report.pdf)     │   lane: interactive          │
│  ⚙ kb_search("vibration       ├──────────────────────────────┤
│        alarm SOP")            │  SOVEREIGNTY WITNESS         │
│  ⚙ gen_approval_note(...)     │   ✓ 0 external flows         │
│                               │   ✓ audit chain: 1,284 recs  │
│  → approval_note_2026.docx    │     verified                 │
│    [ Open ] [ Download ]      │   [ Attempt external call ]  │
│                               │   [ Verify audit chain ]     │
├───────────────────────────────┴──────────────────────────────┤
│  FILES        ROLES ★         MODELS         ONBOARD          │
└──────────────────────────────────────────────────────────────┘
```

**What a judge sees, in order:** a real document goes in → the system explains
*which* model it chose and *why* → it shows its steps → a real Word file comes
out that you could actually sign → and a panel quietly proves that nothing
phoned home.

The **ROLES** tab is the differentiator: it lists roles the *organisation*
created, each with its version, owner, allowed tools, citations policy and eval
score. The **ONBOARD** tab is where a department builds a new one.

---

## 4. What it is not

| Not this | Because |
|---|---|
| A chatbot | The PS rejects chat replies as an output; it asks for **files** |
| A wrapper around a cloud API | *"no external calls are made at any point"* — absolute |
| A SaaS | It must be installable on an air-gapped machine from one SSD |
| "An agent framework" | Frameworks are not products; a section officer cannot use a framework |
| A model we trained | Our contribution is the **workbench**, not the weights |
| A distributed cluster (at SIH) | Criterion #1 is a **single workstation** demo; pooling is roadmap + config |
| Fake-dashboard theatre | Every number shown must be reproducible by the judge on the spot |

---

## 5. Scope contract — ships at SIH vs roadmap

**Ships and is demonstrated live on one workstation (the demo tier):**
- Model registry + capacity-aware router with visible, explainable decisions
- Governed agent loop with budgets, stop conditions and a verifier gate
- Tools: file IO, sandboxed code execution **with test verification**, KB search
  with citations, OCR/vision, docx/pptx/xlsx generation, step-shown calculation
- Scanned report → findings → **Word approval note**, end to end
- Coding task written, run and **verified** in a sandbox
- Multimodal: scanned page / drawing / handwriting understanding
- Live egress witness + **hash-chained audit with a Verify button**
- **Onboarding → Role Compiler**, with three reference roles seeded as data
- Offline install bundle + CPU-only degraded mode + failure drills

**Roadmap, shown as architecture and shipped config (never claimed as running):**
- GPU pooling / multi-node serving at MRPL scale (T3)
- NAS-streamed 744B–2.8T async lane for overnight batch work
- CubeSandbox microVM + audited L7 egress gateway (production sandbox tier)
- Fine-tuning pipeline at corpus scale (QLoRA on org documents)
- Multi-tenant RBAC, SSO/LDAP, retention policy, hundreds of roles

The line between these two lists is **the scope contract**. Blurring it is how
teams lose the "show me it running, not the slides" question — the single most
common jury ask.

---

## 6. Identity and naming — *decision needed from the team*

We need a fresh name. Nothing from the earlier CORREL-AI / Void Hacks work is
reused, and "Sovereign Workbench" (our working title) is descriptive but not a
product name — it reads like a category, not something a PSU buys.

**Recommended: `KARKHANA`** — Hindi/Marathi for *workshop / factory*.

Why it works: every refinery already has karkhanas on site, so it lands instantly
with an industrial jury; it carries Indian identity without being an acronym;
it is short, pronounceable and memorable in a pitch. Sub-brand for the
differentiator: **the Role Foundry** (a foundry is where a workshop makes its own
tools).

Alternates, if the team prefers:
- **Karya** (*work / task*) — clean and short, slightly abstract
- **Pehredaar** (*guardian*) — leads with the sovereignty claim, weaker on "workbench"
- **Sankalan** (*compilation / assembly*) — strong for the document/knowledge angle

One-line pitch to pair with whatever name is chosen:
> *"[Name] is the sovereign AI workbench for confidential industrial work — it
> does the whole job and hands you the file, it never touches the internet, and
> your own people build its workforce from your own SOPs."*

> **ACTION:** team ratifies the product name before the deck is written. Nothing
> else is blocked by this.

---

## 7. The demo, in one paragraph

Boot the machine. The witness pane is already green at t=0. Ask for an internal
tool script — the router visibly picks the coder model and says why — and the code
**runs and passes its own tests in a sandbox, on screen**. Drop a scanned public
inspection report — the router picks the vision lane, findings come back as a
table with page citations and honest `ILLEGIBLE` markers. Ask for the approval
note — the loop pulls the SOP clause, generates a real `.docx`, and you open it.
Then trigger a deliberate external call: it fails, and a red per-process event
appears in the witness pane. Edit one line of the audit log and press **Verify** —
the chain turns red. Then open **ONBOARD**, compile a fourth role from a SOP in
three minutes, and run the same task as that role. Close on the tier diagram: one
laptop today, an MRPL server with pooled GPUs and NAS-streamed frontier models
tomorrow.

---

## 8. How we know it is good (success criteria)

| # | Criterion | Threshold |
|---|---|---|
| 1 | All four demo flows complete unattended | twice consecutively, at the demo tier, inside 7 minutes |
| 2 | Router decisions are explainable to a non-ML judge | every decision shows task class, model, reason, lane |
| 3 | Sovereignty is evidentiary, not asserted | witness event + audit chain verify, both live |
| 4 | Grounding is checkable | every claim carries `[source, page]`; off-KB questions refuse |
| 5 | A role can be created without code | compile → eval → approve → use, in one sitting |
| 6 | It survives the venue | runs with zero internet, on the weakest rehearsed profile, with a recorded backup |
| 7 | Numbers are real | routing accuracy, extraction accuracy and latency measured and reproducible |
