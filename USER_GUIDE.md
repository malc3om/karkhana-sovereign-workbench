# KARKHANA — Deployment, Features & Onboarding Guide

**PS 26117 · MRPL · SIH 2026** · *working name pending team ratification (see `PRODUCT.md` §6)*

This document imagines the product **fully built** and walks a first-time user
through it: a Deputy Manager (Mechanical) at a refinery who has been handed the
machine, a USB SSD, and one afternoon.

It is written to serve three purposes at once:
1. **The product spec** we build against (every screen and string here is a requirement).
2. **The UX script** for the demo, and the answer to "what does the user actually do?"
3. **The deployment guide** an IT department would be handed at MRPL.

Companion docs: `PRODUCT.md` (what we build), `ARCHITECTURE.md` (how it is built),
`IMPLEMENTATION_PLAN.md` (build checklist).

---

## 0. How to read this

| Section | Who it is for |
|---|---|
| §1–§3 | The person installing it (IT / plant systems) |
| §4–§5 | The first user — the "day one" experience |
| §6–§7 | Judges, CISO, procurement — what it does and what is genuinely new |
| §8 | Department heads — how your own people build their own AI workforce |
| §9–§10 | Admin, audit, compliance |
| §11–§13 | Support, adoption over 90 days, quick reference |

> **Honesty rule that applies to every section:** anything marked **[DEMO]** runs
> live on one workstation at SIH. Anything marked **[ROADMAP]** is architecture
> and shipped configuration that we show on a slide and never claim is running.
> Nothing in this guide blurs the two.

---

## 1. Before you start

### 1.1 What the box needs

| | Minimum (works, slower) | Recommended | Production (refinery scale) |
|---|---|---|---|
| CPU | any modern x86-64, 8 cores | 12+ cores | multi-socket server |
| RAM | 16 GB | 32 GB | 128 GB+ |
| GPU | **none** (CPU-only mode) | one 6–8 GB mid-range GPU | pooled 24 GB+ GPUs |
| Disk | 100 GB free | 250 GB SSD | NAS + local hot cache |
| Network | **none required, ever** | isolated plant LAN | isolated plant LAN |
| Profile | **T0** | **T1 ? the SIH demo tier** | **T2 / T3** |

The system runs on all four tiers from **one codebase**. The tier is chosen by
configuration, never by a code fork. That is deliberate: a section officer's
laptop and a plant server run the same product.

### 1.2 What you do **not** need

- No internet connection — not during install, not during use, not ever.
- No cloud account, no API key, no licence server, no "activation".
- No model downloads — the weights arrive on the SSD.
- No data-science team. The interface is a chat box, three panels, and a settings area.

### 1.3 What arrives in the box

One **offline bundle SSD** (roughly 20–40 GB depending on tier):

```
bundle/
  images/     container images (orchestrator, engine, vector store, sandbox, proxy)
  models/     quantized weights for the tier's model ladder
  wheels/     every Python dependency, vendored
  seed/       sample SOPs, two sample scanned reports, one sample P&ID,
              pump-log CSV, approval-note template, 3 reference roles
  install/    installer + preflight + doctor scripts
  docs/       this guide, security whitepaper, threat model, licence inventory
  CHECKSUMS   every artefact SHA-256 signed; installer refuses unverified files
```

### 1.4 How long it takes

| Stage | Time |
|---|---|
| Install + first boot | 20–40 min (mostly copying weights from SSD) |
| First-run wizard | 10–15 min |
| Compile your first role | 5–10 min |
| First real job end to end | under 5 min |

---

## 2. Day 0 — Installation **[the flow MRPL IT would run]**

### Step 1 · Attach the SSD and run the installer

```bash
sudo ./karkhana-install.sh          # Linux / plant server
.\install.ps1                       # Windows workstation
```

### Step 2 · Preflight — the installer tells you what machine you have

This is the first thing a user learns about the product: **it knows its own
hardware and says so out loud.**

```
KARKHANA preflight
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  OS            Ubuntu 24.04 LTS                     ok
  CPU           Intel i5-13420H · 8 cores / 12 threads
  RAM           16 GB ................................ ok
  Disk          62 GB free on / ..................... ok
  GPU           NVIDIA RTX 3050 6GB Laptop (CUDA 12.x) ok
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  Proposed profile:  T1  (single workstation, mid-range GPU)
  Model ladder:      fast=qwen3-4b-instruct · code=coder-7b · vision=qwen3-vl-4b-instruct
                     ocr=paddleocr-vl-1.6 (0.9B specialist)
  Reason:            6 GB VRAM fits the fast lane resident; the code and
                     vision lanes load on demand and are swapped by the engine.
  Alternative:       T0 (CPU-only) — runs, ~5-8x slower on 9B-class work.
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  [enter] accept T1   [t] choose another tier   [q] quit
```

If no GPU is detected the installer does not fail — it proposes **T0** and states
the expected speed honestly. Degenerate hardware is a supported configuration,
not an error state.

### Step 3 · The air-gap check (the first proof, before you use anything)

```
KARKHANA airgap check
  Attempting outbound connection to 1.1.1.1:443 ...   BLOCKED (timeout)
  Attempting outbound connection to 8.8.8.8:53  ...   BLOCKED (timeout)
  Attempting DNS resolution for example.com     ...   BLOCKED
  Egress policy: default-deny + LOG
  Blocked packets are tagged  SWB_BLOCKED_EGRESS  and written to the audit log.
  First audit record written: #0001  sha256=7f3c…  prev=GENESIS
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  Your machine is sealed. Nothing has left it, and nothing can.
```

This is not theatre. It is the installer proving the property that the entire
product is sold on, at the earliest possible moment.

### Step 4 · Load images, models, seed data

```
  [1/4] Verifying bundle checksums ............. 412/412 ok
  [2/4] Loading container images ............... done (4 images)
  [3/4] Loading model weights
          fast lane    qwen3-4b-instruct   3.0 GB  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ 100%
          code lane    coder-7b           4.7 GB  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ 100%
          vision lane  qwen3-vl-4b-instr.  3.3 GB  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ 100%
          ocr special. paddleocr-vl-1.6    0.94 GB â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ 100%
          embeddings   qwen3-embed-0.6b    1.2 GB  â–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆâ–ˆ 100%
  [4/4] Seeding knowledge base and reference roles
          SOP/MECH/042, SOP/MECH/058, SOP/SAFE/011 ..... indexed (214 chunks)
          approval-note template ....................... registered
          3 reference roles ............................. registered (v1.0.0)
```

### Step 5 · Start and get your keys

```
KARKHANA is running.
  Open:      http://127.0.0.1:7000        (bound to loopback only)
  Admin:     one-time password below — you will be asked to change it
               pwd:  K7Q2-M4XT-9RVD
  Audit log: /var/lib/karkhana/logs/audit.jsonl  (append-only, hash-chained)
  Models:    /var/lib/karkhana/models            (add a model = add a file + a line)
  Roles:     /var/lib/karkhana/roles             (add a role = drop a folder)
```

### Step 6 · `karkhana doctor` (any time, for the nervous)

```
KARKHANA doctor
  inference engine ........... ok        (4 models registered, 3 loaded)
  sandbox .................... ok        (network=none verified with a live probe)
  knowledge base ............. ok        (214 chunks, 3 sources, citations on)
  audit chain ................ VERIFIED  (1,284 records, no gaps)
  egress ..................... default-deny, 0 external flows recorded
  certificate of integrity ... available (export PDF for your CISO)
```

That last line matters more than it looks: the machine can **export a
one-page integrity certificate** — models used, roles used, audit-chain root
hash, egress summary — which is what turns "trust us" into a document a security
auditor can file.

---

## 3. First-run wizard — 10 minutes that decide everything after

This is the second big idea of the product. **Everything the system will ever do
is configured here, by the customer, not by us.** A blank install is useless by
design; a configured install is the org's own workbench.

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  Welcome to Karkhana                       step 1 of 7       â”‚
â”‚                                                              â”‚
â”‚  This wizard takes about 10 minutes. It sets up:             â”‚
│    · who can sign in and what they may do                    │
│    · where your knowledge lives                              │
│    · how your organisation's roles are described             │
│    · the limits the AI must never cross                      │
â”‚                                                              â”‚
â”‚  Everything you enter is stored as files on this machine.    â”‚
â”‚  Nothing is transmitted. You can export and version it all.  â”‚
â”‚                                                              â”‚
â”‚                          [ Continue ]  [ Skip for now ]      â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
```

### Step 1 · Administrator

Creates the admin account, forces a password change, and offers **optional**
integration with plant identity (LDAP/AD/SSO) — **deferred to roadmap deployment
work, not part of the SIH build**. Local accounts work out of the box.

### Step 2 · Hardware tier

Shows what the preflight found and lets the admin override it. Overriding is a
first-class action — e.g. "we have a 24 GB card, give me T2" — and the system
re-runs its capability check to confirm every lane still has a home.

### Step 3 · Organisation profile

```
  Organisation      Mangalore Refinery and Petrochemicals Limited
  Site / unit       Phase-III Refinery · Mechanical Maintenance (Rotating)
  Departments       [ Mechanical Maintenance ] [ Inspection ] [ Operations ]
                    [ Procurement ] [ Safety ] [ IT/Automation ]  [+ add ]
  Designations      Unit Head · Section Officer · Technical Executive ·
                    Inspector · Engineer · PRO  (editable; these drive roles)
  Approval chain    Engineer → Section Officer → Unit Head
  Working language  English · [ Hindi ] [ Kannada ] [ Marathi ]  [ROADMAP: Indic]
```

This is the raw material for the Role Compiler. Notice it asks for
**designations and an approval chain**, not "use cases" — we are modelling the
org as it already is, not as a vendor imagines it.

### Step 4 · Where your knowledge lives

```
  Knowledge sources                                  status
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  /mnt/nas/sop/            SOPs, circulars, manuals   [SYNC]  1,204 files
  /mnt/nas/templates/      letterheads, note formats  [ONCE]     38 files
  /mnt/nas/notes/archive/  past approval notes        [SYNC]    412 files
  /mnt/nas/corr/           past correspondence        [SYNC]  2,890 files
  uploads/                 manual drops               [WATCH]        —
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  Indexing is local. Re-index runs on a schedule you set; a watch-folder
  covers "someone drops a file and expects it to be searchable".
  Estimated index time for 4,500 files at T1: 35 minutes.
```

Three modes per source — **sync**, **once**, **watch** — because real plants mix
all three. Nothing here touches the network beyond the mount.

### Step 5 · Guardrails

This screen is the one a CISO reads, and it is deliberately blunt.

```
  â”Œ Security policy â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
  â”‚ Egress                [ default-deny ]  locked, not a toggle
  â”‚ Sandbox network       [ none ]          locked
  â”‚ Code execution        [ allowed, sandboxed, verified ]
  â”‚ Model files outside   [ blocked ]
  │ Training on org data  [ off ]  → on enables the fine-tune pipeline
  â”‚ Cloud fallback        [ FORBIDDEN ]     cannot be enabled
  â”‚ Telemetry             [ none ]          cannot be enabled
  â”‚ Human sign-off before any outbound file is sent: [ required ]
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

Egress, cloud fallback and telemetry are shown as **locked settings**. Making a
security guarantee a menu item is how sovereign claims die; we make it
structural and say so on screen.

### Step 6 · Reference roles

```
  Three starter roles ship with the system. They are ordinary data — edit,
  clone, delete, or ignore them. We recommend reading one before writing yours.

    ( ) Maintenance Approval Drafter      from SOP/MECH/042 + 2 past notes
    ( ) Inspection Report Reviewer        from SOP/SAFE/011 + 1 past report
    ( ) Vendor Correspondence Summariser  from correspondence archive

  [ Register all three ]     [ Choose one ]     [ Skip — I'll build my own ]
```

This is the honest resolution of "we predefined no roles": we ship **examples as
data**, clearly labelled as examples, so the org is never blocked and never
forced into our imagination.

### Step 7 · Confirm and seal

```
  Ready.
    profile ............ T1 · qwen3-4b-instruct + coder-7b + vl-4b-instruct + qwen3-embed-0.6b
    knowledge .......... 4 sources · 4,582 files · indexing in background
    roles .............. 3 reference roles registered (v1.0.0)
    policy ............. default-deny egress · sandbox no-network · no telemetry
    audit .............. chain started · root hash 9b41c0…

  [ Seal and finish ]      → writes config, restarts services, opens the workbench
```

**"Seal"** writes a signed configuration snapshot. Every later change is a new
version with a diff and an author. A year from now, the plant can answer "what
exactly was this system allowed to do, and who changed what, when?"

---

## 4. The screen — every feature, where it lives

One page, no build step, loopback only.

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  WORK AREA                         â”‚  ROUTER DECISION          [expand]  â”‚
â”‚                                    â”‚   task class   vision_doc           â”‚
?  ? routing ? vision_doc (vl-4b)    ?   model        qwen3-vl-4b-instruct  ?
â”‚   ocr_vision(inspection_p3.pdf)   â”‚   why          image attachment +    â”‚
â”‚  â—‹ observation: 6 findings         â”‚                vision capability +   â”‚
│  ⚙ kb_search("vibration alarm SOP")│                3.3 GB ≤ 6 GB budget   │
│  ○ 2 hits · SOP/MECH/042 cl.2      │   lane         interactive          │
â”‚   gen_approval_note(...)          â”‚   fallbacks    vl-7b (if VRAM free) â”‚
│  ○ saved outputs/approval_…docx    ├─────────────────────────────────────┤
â”‚                                    â”‚  SOVEREIGNTY WITNESS       [detail] â”‚
â”‚  Karkhana:                          â”‚   external flows       0           â”‚
â”‚  Approval note drafted, citing      â”‚   internal flows       47           â”‚
â”‚  SOP/MECH/042 cl.2 and findings     â”‚   blocked attempts      1 (red)     â”‚
│  1–6 from the scanned report.       │   audit chain   VERIFIED 1,284      │
â”‚  Review before signing.             â”‚                                     â”‚
â”‚  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”   â”‚  [ Attempt external call ]          â”‚
â”‚  â”‚ approval_note_20260919.docx  â”‚   â”‚  [ Verify audit chain ]             â”‚
â”‚  â”‚ [ Open ]  [ Download ]       â”‚   â”‚  [ Export integrity certificate ]   â”‚
â”‚  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€   â”‚                                     â”‚
â”œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”´â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¤
â”‚ WORK AREA â”‚ FILES â”‚ ROLES â˜… â”‚ MODELS â”‚ ONBOARD â”‚ JOBS â”‚ GOVERN â”‚ AUDIT   â”‚
â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

### 4.1 Tabs — the full feature map

| Tab | What is there | Feature it exposes |
|---|---|---|
| **WORK** | chat, file drops, live step trace, artifact cards | the agent loop, tool calls, deliverables |
| **FILES** | uploads, outputs, workspace browser | file IO, artifact history, download |
| **ROLES ★** | role list with version, owner, allowed tools, citations policy, eval score, autonomy level; clone/edit/retire | **the differentiator** — org-owned workforce |
| **MODELS** | registry: id, capability tags, VRAM, quant, rank, enabled; health; "add model" | auto-selection + add-a-model-in-a-minute |
| **ONBOARD** | the wizard of §8 — corpus, interview, compile, evaluate, approve | **Role Compiler** |
| **JOBS** | interactive queue; async batch queue with progress, resume, cancel | the interactive/async split; NAS-streamed heavy lane **[ROADMAP tier]** |
| **GOVERN** | policy snapshot, budgets per role, autonomy gates, tool permissions | governance, loop-engineering discipline |
| **AUDIT** | append-only log viewer, filters, chain verify, tamper drill, export | evidentiary sovereignty |

### 4.2 The three panels a sceptic needs

Everything else is convenience. These three are the product:

1. **Router Decision** — answers *"which model, and why?"* with a reason string a
   non-ML judge can read. This is the PS's auto-selection criterion, made visible.
2. **Sovereignty Witness** — answers *"prove it."* Live flow counts, blocked
   attempts in red, audit chain status, and a one-click deliberate-failure test.
3. **Step trace in the Work area** — answers *"what is it doing and is it stuck?"*
   Chain-of-thought discipline without exposing raw reasoning text.

### 4.3 Things deliberately absent

No "new chat" sprawl, no model marketplace, no plugin store, no templates
gallery, no usage graphs, no dark-pattern upsells. Those are consumer-product
affordances and they undermine the two things this product must radiate:
**control** and **accountability**.

---

## 5. First real task — the afternoon it clicks

Our Deputy Manager has a scanned inspection report for pump P-101 in front of him
and an approval note to draft before 5 pm. He drags the PDF into the box.

### 5.1 What the user types

```
Draft the approval note for the P-101 findings. Cite the vibration alarm
clause. Keep the standard note format.
```

That is the whole instruction. No prompt engineering, no model choice, no tool
selection. This matters: if using the workbench requires knowing how to talk to
an LLM, it will not be adopted.

### 5.2 What the user sees, in order

**① The routing decision — before any work happens**

```
  task class   vision_doc
  model        qwen3-vl-4b-instruct
  why          PDF attachment → document pipeline; vision capability; 3.3 GB ≤ 6 GB budget
  lane         interactive
  plan         read source → extract findings → kb_search → draft → verify → final
```

**â‘¡ The work, visible as it happens**

```
  âš™ ocr_vision(path="uploads/inspection_P101_2026-09.pdf")
    → pages 1–3 rasterised · PaddleOCR-VL extracts all text, tables and stamps · low-confidence fields flagged
    ○ 6 findings extracted · 1 field flagged low-confidence (signature block, p3) → ILLEGIBLE

   kb_search(query="vibration alarm limit rotating equipment")
    ○ SOP/MECH/042 cl.2 — "Tripping shall be initiated when casing vibration
      exceeds 7.1 mm/s RMS for more than 30 seconds."  [p.14]
    ○ SOP/MECH/058 cl.7 — vibration trending frequency  [p.9]

   gen_approval_note(title=…, unit="Mechanical Maintenance", findings=[…6…],
                       recommendation="…", citations=[…])
    → outputs/approval_note_20260919_1432.docx

  ✓ verifier   citations present 6/6 · template sections 4/4 · no unsupported claims
  ? final      Approval note drafted, citing SOP/MECH/042 cl.2 and findings 1?6.
               Review before signing.
```

**③ The artifact — a real file, not a chat reply**

```
  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
  â”‚ approval_note_20260919_1432.docx                     â”‚
  â”‚ [ Open in Word ]   [ Download ]   [ Show sources ]    â”‚
  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
```

Opening it in Word gives a properly formatted note: header block, subject,
unit, reference/date, numbered **findings** (6 rows, severity where stated),
**recommendation** citing SOP/MECH/042 clause 2, and a **signature block** —
because the deliverable is not the text, it is the *signable document*.

### 5.3 What just happened that the user did not have to do

| The user did | The system decided |
|---|---|
| dragged a PDF | which model, which pipeline, which OCR mode |
| typed one sentence | the plan, the tool sequence, the retrieval query |
| — | that the answer must be *cited*, and to refuse if it isn't |
| — | the file format, template, numbering, signature block |
| — | that a human signature is required before it goes anywhere |

Four of the five rows are the difference between a tool and a colleague.

### 5.4 The two "trust moments" available right there

The user is not asked to trust it. Two buttons are one click away:

```
  [ Verify audit chain ]    → VERIFIED · 1,284 records · root 9b41c0… · no gaps
  [ Show sources ]          → opens the exact PDF page and SOP clause used
```

And a third if he is having a bad day:

```
  [ Show me it would not announce ]  →  attempts an outbound connection,
     it fails, a red line appears in the witness pane,
     and the blocked attempt is written to the audit log.
```

---

## 6. Features — the complete list

Grouped by what a buyer actually cares about. Every row is a requirement we
build against, and each carries its PS criterion.

### 6.1 Work — *"it does the whole job"*  **[DEMO]**

| Feature | Detail |
|---|---|
| Agentic multi-step loop | plans, calls tools, reads observations, iterates — does not answer once and stop |
| Tool layer | file read/write, sandboxed code execution, KB search, OCR/vision, spreadsheet ops, document generation, step-shown calculation, memory |
| Sandboxed code execution | container, `network=none`, memory/CPU/PID caps; **generated code must ship its own tests and they must pass** |
| Real deliverables | Word, Excel **with live formulas**, PowerPoint, PDF, and code files — written to a workspace the user downloads |
| Engineering calculations | sympy-backed, intermediate steps shown, verified in the sandbox |
| Course-correction | on tool failure it adapts, with bounded retries; never silently loops |
| Live step trace | every tool call, argument and observation visible while it runs |
| Hard stop guards | per-role step, token, tool-call and wall-clock budgets, enforced |

### 6.2 Knowledge — *"it knows our plant"*  **[DEMO]**

| Feature | Detail |
|---|---|
| Local knowledge base | SOPs, manuals, past notes, past correspondence, templates |
| Hybrid retrieval | BM25 + dense embeddings + reranker (better exact-part-number recall) |
| Mandatory citations | every claim carries `[source, page]`; surfaced in the artifact, not just the chat |
| Refusal policy | if it is not in your documents, it says so instead of guessing |
| Page-accurate provenance | page numbers survive chunking, so a citation points at a real page |
| Watch-folder + scheduled re-index | drop a file, it becomes searchable; nothing indexed off-machine |
| Long-term memory | assistant recall plus per-role and per-user context; Markdown-native so it is human-auditable |
| Multilingual | English + Indic languages for retrieval and generation **[Indic generation: ROADMAP]** |

### 6.3 Vision — *"it reads paper"*  **[DEMO]**

| Feature | Detail |
|---|---|
| Scanned PDF pipeline | per-page raster → **PaddleOCR-VL-1.6** (single 0.9B model) with Qwen3-VL-4B as fallback |
| Confidence gating | low-confidence fields are flagged for human review rather than silently accepted |
| Honest illegibility | unreadable fields say `ILLEGIBLE`; nothing is invented |
| Engineering drawings | P&ID symbol and label extraction; structured component lists |
| Handwriting | field notes and diary pages |
| Photographs | nameplate / gauge / corrosion evidence images |
| Table reconstruction | messy tabular data into structured rows |

### 6.4 Control — *"we can prove it"*  **[DEMO]**

| Feature | Detail |
|---|---|
| Provable zero egress | three layers: internal-only container topology, host default-deny firewall with logged drops, per-process witness (eBPF/Falco-class; flow-log alternative) |
| Deliberate-failure test | a button that *tries* to phone home so the guarantee is demonstrated, not asserted |
| Tamper-evident audit | append-only, SHA-256 hash-chained; every prompt, tool call, model, file write and approval |
| Chain verification | one click re-walks the chain; edit one line and it turns red |
| Integrity certificate | exportable one-page PDF: models used, roles used, chain root hash, egress summary |
| Role-scoped permissions | a role can be denied tools, models, folders and actions |
| Autonomy gates | L1 report-only → L2 assisted (human signs) → L3 unattended; promotion requires the verifier to have been right |
| Refusal + escalation | no evidence → refuse; sensitive output → human sign-off required |
| Data residency controls | everything in one directory tree on the plant's own storage |

### 6.5 Models & platform — *"it keeps working"*  **[DEMO]**

| Feature | Detail |
|---|---|
| Model registry | id, capability tags, VRAM estimate, quantization, rank, enabled flag |
| Capacity-aware routing | task class × capability × **placement** (does it fit now, on which node, interactive or async) |
| Explainable decisions | every routing choice shows class, model, reason, lane, fallbacks |
| Model-agnostic backend | same control plane over llama.cpp/Ollama, vLLM/SGLang, or a streaming engine |
| Add-a-model without redesign | drop weights, add one registry line, it is selectable — no code change |
| VRAM tiers as config | T0 CPU-only through T3 pooled, one codebase, switch by configuration |
| Graceful degradation | nothing fits → smallest capable model with runtime swap, stated in the reason |
| Async batch queue | long jobs (bulk scans, board decks) queued with progress, resume, cancel |
| NAS-backed storage | model store, KB snapshots, artifacts and audit on plant storage; hot cache local |
| Offline everything | install, update, and run with no internet, from a verified bundle |
| Observability | structured logs of router decisions, tool calls, latencies, failures |

---

## 7. Innovation — what is actually new here

### 7.1 The uncomfortable starting point

In this PS, the basics are already taken. Competitor submissions we reviewed
already claim: a model router, a live network monitor, Word deliverable
generation, a visible step trace, low-confidence field flagging on scanned documents, refusal on
missing evidence, tamper-detection alerts, and headless folder processing.

So **none of the following is claimed as new:** multi-model routing, agents,
RAG, citations, sandboxing, OCR, docx generation, a network monitor.

Fifteen minutes of honesty here saves us from a jury question we cannot answer.
Our claim is narrower and much harder to copy:

> **Everyone else built an AI that does tasks. We built an organisation that can
> own, govern and prove its own AI workforce.**

### 7.2 The eight things that are ours

| # | Innovation | What it is | Why it matters | Status |
|---|---|---|---|---|
| **1** | **The Role Foundry** — roles compiled from the org's own documents | Onboarding reads SOPs, interviews an officer, and **compiles a versioned role bundle**: tools allowed/denied, models preferred/forbidden, citation policy, refusal policy, escalation, output template, eval file. Adding a role = dropping a folder | Competitors ship agents *they* invented. When a refinery's real workflow differs, the product dies. Ours is authored by the customer, so it fits by construction — and it is auditable, diffable and transferable | **[DEMO]** |
| **2** | **Evidentiary sovereignty, not asserted sovereignty** | Three independent layers (topology, logged firewall, per-process witness) **plus** a hash-chained audit **plus** a one-click deliberate-failure test **plus** an exportable integrity certificate | The PS says the proof *is* the sovereign claim. A slide claiming air-gap is a statement; a red blocked-egress event and a verified chain root is evidence a CISO can file | **[DEMO]** |
| **3** | **Onboarding as the product's front door** | The first-run wizard is not a setup chore — it is where the org's structure, corpus, policy and roles are authored, then **sealed** as a signed, versioned configuration | Every other tool treats onboarding as paperwork. Here it is the mechanism that makes the system the org's own. It is also why this can be deployed twice in the same company and be useful both times | **[DEMO]** |
| **4** | **Hardware-aware auto-selection** | The PS asks for auto-selection across *task types*. We extend the decision to **placement**: which model, at what quantization, on which node, in which lane (interactive or async), given real VRAM/queue/priority at that moment | This is what makes one codebase span a section officer's laptop and a pooled plant server. It is also the honest engineering answer to *"what if 120B hardware isn't there?"* | **[DEMO]** at T0/T1 · **[ROADMAP]** pooled |
| **5** | **The interactive/async split with streaming frontier models** | Interactive lane = resident models, sub-5-second first token. Async lane = NAS-streamed large MoE for overnight batch (bulk scans, board decks), resumable, with progress | Frontier-scale models genuinely become usable on-prem without a datacentre (measured: a 35B-class MoE at ~15–18 tok/s in ~3 GB, 744B on ~25 GB RAM). Putting them in the chat path would be a lie about latency — so we don't | **[ROADMAP]** with shipped config |
| **6** | **Honest extraction with confidence scoring** | PaddleOCR-VL-1.6 reads scanned pages; fields with low model confidence are flagged rather than silently guessed; unreadable regions are marked `ILLEGIBLE` | On 40-year-old scanned drawings, a system that says "I can't read this" is more trustworthy than one that guesses — and the confidence flag tells the reviewer exactly where to look | **[DEMO]** |
| **7** | **Governed loops with autonomy gates** | Loop budgets (steps, tokens, tool calls, wall-clock) per role; `STATE.md` checkpoints; explicit failure taxonomy; and a promotion gate **L1 report-only → L2 assisted → L3 unattended**, granted only after the verifier has been right | Autonomy is the thing a PSU cannot approve casually. Making autonomy *earned, bounded and reversible* is how the system gets from pilot to production | **[DEMO]** gates · **[ROADMAP]** full policy engine |
| **8** | **Refusal and citation as enforced defaults** | Not prompt-pleading: a verifier checks citation coverage and unsupported-claim presence before a role may return `final`; no evidence → structured refusal | In a refinery, a confident wrong answer on a safety clause is worse than no answer. This converts "please cite sources" into an invariant | **[DEMO]** |

### 7.3 Two supporting innovations worth naming

- **Honesty engineering as a feature.** `ILLEGIBLE` markers instead of guessed
  fields; a degraded-mode banner when running CPU-only; and an egress endpoint
  that *reports that it succeeded* if enforcement is off — "[not enforced on this
  host]" rather than a fake green tick. Every competitor demo we reviewed shows
  guaranteed success. Ours sometimes shows failure, on purpose, because that is
  what makes the successes credible.
- **Configuration as a first-class artefact.** Hardware tier, knowledge sources,
  guardrails, roles and model ladder all live in versioned, human-readable files.
  A plant can diff its AI configuration between quarters the way it diffs a
  procedure. No other workbench in this space treats its own configuration as
  something an auditor might read.

### 7.4 The strategic wedge, in one line each

- **Others sell a capability. We sell a capability plus the paperwork that lets a
  PSU say yes.** Procurement does not fail on features; it fails on approvals.
- **Others demo a task. We demo an organisation configuring itself.** It is the
  difference between a product demo and a product.
- **Others claim sovereignty. We hand over evidence, and then invite you to break
  it.** The deliberate-failure button is the single most persuasive thirty
  seconds available to us.
- **Others hard-code agents. We ship a compiler.** When MRPL changes a workflow
  next year, theirs needs a vendor; ours needs a section officer and ten minutes.

---

## 8. Onboarding — the complete guide

There are **three** onboardings, at three different rhythms. Conflating them is
the most common product mistake in this space.

| | System onboarding | **Role onboarding** | User onboarding |
|---|---|---|---|
| Frequency | once per deployment | per department, then per workflow | per person |
| Who does it | IT + one process owner | a section officer who *knows the work* | the user themselves |
| Duration | 30–60 min | **5–20 min per role** | 10 min |
| Output | sealed configuration | a versioned, evaluated role bundle | access to the roles they need |
| Where | installer + wizard §3 | the **ONBOARD** tab | first sign-in |

---

### 8.A System onboarding (one time) — checklist

For the installer, condensed from §2–§3:

```
[ ] SSD checksums verified           → installer refuses unverified artefacts
[ ] preflight run, tier accepted     → T0 / T1 / T2 / T3 (config, not code)
[ ] air-gap check passed             → blocked, logged, first audit record written
[ ] images + models + seed loaded    → 4 models, 3 sources, 3 reference roles
[ ] admin account created            → password change forced
[ ] org profile entered              → units, designations, approval chain
[ ] knowledge sources mounted        → sync / once / watch per source
[ ] guardrails reviewed and sealed   → egress, sandbox, cloud fallback locked
[ ] reference roles registered       → or skipped deliberately
[ ] karkhana doctor clean            → sandbox probe, chain verified, 0 external flows
[ ] integrity certificate exported   → hand to CISO, file it
```

Two things on this list are unusual and worth the installer's attention: the
**air-gap check at step 3** (proof before first use) and the **integrity
certificate at step 11** (a document, not a promise).

---

### 8.B Role onboarding — the Role Foundry ★

This is the part that makes the product the organisation's own. We follow one
complete example: **Smt. R. Kulkarni, Section Officer (Mechanical Maintenance)**,
builds the role *"Maintenance Approval Drafter"* on a Tuesday afternoon.

#### 8.B.1 Start

She opens **ONBOARD** and chooses **"Build a role for my department."**

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
│  Role Foundry — build a role                                 │
â”‚                                                              â”‚
â”‚  A role is a definition of a job: what it does, what it may  â”‚
â”‚  read, which tools it may use, what it must cite, when it    â”‚
â”‚  must refuse, and who signs its output.                      â”‚
â”‚                                                              â”‚
â”‚  You are the author. The system only proposes a draft from   â”‚
â”‚  your documents and your answers. Nothing is activated until â”‚
â”‚  you approve it.                                             â”‚
â”‚                                                              â”‚
â”‚  [ Start from scratch ]  [ Clone a reference role ]          â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

She picks **Clone a reference role → Maintenance Approval Drafter**, because the
reference is close to her workflow. Cloning is explicitly the recommended path:
it gets her to a working role in five minutes instead of fifty.

#### 8.B.2 Who is this for

```
  Department       Mechanical Maintenance (Rotating)
  Used by          Technical Executives drafting notes; Section Officer reviewing
  Reports to       Unit Head (Mechanical Maintenance)
  Signature        Human signature required before the note leaves the system
  Volume           ~15 notes per week
```

#### 8.B.3 What may it read

```
  Sources                          access
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  SOP/MECH/**                      read ............ allowed
  SOP/SAFE/**                      read ............ allowed
  notes/archive/**                 read ............ allowed
  templates/approval_note.docx     read ............ allowed
  uploads/**                       read ............ allowed
  corr/**  (vendor correspondence) read ............ DENIED
  finance/**                       read ............ DENIED
  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  Denials are enforced, not advisory. The role cannot retrieve from them,
  and any attempt is logged.
```

This screen is where a PSU reviewer relaxes. Roles are not "an assistant with
access to everything" — they are scoped the way a designation is scoped.

#### 8.B.4 The interview (the heart of the compiler)

The system asks; she answers in plain language. Her answers become policy.

```
  Q: When is this role finished?
  A: When the note is ready for the Unit Head to sign.

  Q: What makes a note unacceptable here?
  A: If it doesn't cite the SOP clause, or if it guesses a reading from a
     bad scan. Better to leave a blank than invent a number.

  Q: What must it never do?
  A: Never send anything anywhere. Never touch vendor correspondence —
     that's procurement's area. Never sign.

  Q: What does a good note contain?
  A: Subject, unit, findings numbered, the SOP clause we're invoking,
     recommendation, and the signature block. Same as our standard format.

  Q: Who approves, and what do they check first?
  A: Unit Head. He checks the SOP clause and whether the recommendation
     matches the findings.

  Q: If the scan is unreadable?
  A: Say so. Write ILLEGIBLE and flag it for me.

  Q: When should it refuse entirely?
  A: If the SOP doesn't cover the situation, it must say the SOP is silent
     instead of inventing a clause.
```

Notice what just happened: **seven answers produced six enforceable policies**
(completion condition, citation requirement, denial list, output template,
escalation, refusal rule, honesty rule). The officer never wrote YAML, never
mentioned a model, and never wrote a prompt.

#### 8.B.5 What the system compiles

It shows her the draft it produced — in plain view, editable:

```yaml
role: maintenance-approval-drafter
version: 1.0.0-draft
owner: Section Officer, Mechanical Maintenance (Rotating)
description: Draft SOP-cited approval notes from inspection findings for
  rotating equipment. Use when a scanned inspection report or findings list
  must become a signable note.

reads:   [SOP/MECH/**, SOP/SAFE/**, notes/archive/**, templates/**, uploads/**]
denied:  [corr/**, finance/**]

tools_allowed: [kb_search, ocr_vision, extract_findings, gen_approval_note, fs_read]
tools_denied:  [exec_sandbox, fs_write_outside_outputs, any_outbound]

models:
  prefer:   [mid_reasoner, vision_doc]      # chosen at run time by capability
  fallback: [fast_lane]
  forbid:   [tiny]                          # tiny models may not plan or verify

citations:        required                   # every claim carries [source, page]
refusal_policy:   strict                     # SOP silent → say so, never invent
honesty:          mark_illegible, never_guess
output_template:  templates/approval_note.docx
escalation:       human_sign_required_before_send
autonomy:         L1                          # report-only until the verifier earns trust
loop_budget:      {steps: 12, tool_calls: 20, wall_clock_s: 600}
verifier:         [citation_coverage, template_sections, no_unsupported_claims]
evals:            evals/maintenance-approval-drafter.jsonl
```

She reads it and changes two things: `loop_budget.steps` to 16 (thicker reports),
and she adds `SOP/ELEC/**` to `reads` because pump notes sometimes reference
electrical interlocks. **The human edits the machine's draft.** That ordering —
propose, then human-corrects — is the whole method.

#### 8.B.6 The eval — before it is trusted with real work

```
  The system generated 12 test cases from your documents and past notes:
    4 normal inspection reports          3 sparse / low-quality scans
    2 reports with no applicable SOP     2 contradictory findings
    1 out-of-scope request (vendor email)

  Running as: maintenance-approval-drafter v1.0.0-draft ............ 12/12
```

A review page appears with each case side by side: the input, the draft, and
which clauses it cited. She marks each **accept / reject / needs-work** with a
one-line reason. Live scores update:

```
  citation coverage ......... 12/12   (every note cited at least one real clause)
  template conformance ...... 11/12   (one note missed the signature block)
  refusal correctness ....... 2/2     (SOP-silent cases correctly refused)
  honesty ................... 3/3     (ILLEGIBLE used instead of guessing)
  scope adherence ........... 1/1     (vendor request correctly declined)
  overall ................... 96%     threshold for L2: 90%   âœ…
```

One case failed, and the reason is visible — she edits the template rule and
re-runs. The re-run is cheap because only the failing cases re-execute.

#### 8.B.7 Approval and registration

```
  â”Œ Approve role â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
  â”‚  maintenance-approval-drafter   v1.0.0                   â”‚
  â”‚  owner     Section Officer, Mechanical Maintenance       â”‚
  │  evals     96% · citation 100% · refusals 2/2            │
  â”‚  autonomy  L1 report-only                                â”‚
  │  promoted  L2 eligible (evals ≥ 90%)                     │
  â”‚                                                          â”‚
  â”‚  [ Approve and register ]   [ Keep as draft ]            â”‚
  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

On approval the bundle is written to `roles/maintenance-approval-drafter/`,
signed, versioned, and appears in the **ROLES** tab. The diff against v1.0.0-draft
is stored, with her name and the timestamp.

#### 8.B.8 Using it

From then on, anyone in Mechanical Maintenance sees it in the role picker:

```
  Role:  [ Maintenance Approval Drafter v1.0.0 â–¾ ]
         â”” Inspection Report Reviewer v1.0.0
           Vendor Correspondence Summariser v1.0.0
```

Every run is tagged with the role and version in the audit log, so any artifact
can be traced back to the exact definition that produced it. If the SOP changes
in March, she edits the role, bumps to v1.1.0, re-runs evals, and re-approves —
and v1.1.0 outputs are distinguishable from v1.0.0 forever.

#### 8.B.9 Earning autonomy (the L1 → L2 → L3 ladder)

```
  L1  REPORT-ONLY    drafts, writes nothing outside outputs/, no sending
                     â”€â”€ default for every new role
  L2  ASSISTED       writes deliverables, may file them internally,
                     human sign-off still required before anything leaves
                     ── granted after: evals ≥ 90% AND verifier correct on
                        the last 50 real runs
  L3  UNATTENDED     may run scheduled jobs and file outputs without a human
                     in the loop
                     â”€â”€ granted only after L2 has been clean for a defined
                        period, with a named accountable owner
```

Autonomy is **earned, bounded, named and reversible** — and demotion is one
click. This is the sentence that lets a PSU approve a pilot: *"it cannot act
without a human until it has a track record, and we can prove the track record
from the audit chain."*

---

### 8.C User onboarding — a new engineer's first day (10 minutes)

```
  1. Sign in (local account, or plant SSO later)                    0:00
  2. You see only the roles your designation is entitled to         0:30
     — you cannot see other departments' roles, by design
  3. Pick your role; the role card shows: what it does, what it may
     read, what it will cite, what it refuses, who signs           1:00
  4. A 3-minute guided run: one sample report → one draft note      2:00
  5. You compare your draft against the reference output, and are
     told plainly: "citations are mandatory; ILLEGIBLE is correct
     behaviour; a refusal is not a failure"                         6:00
  6. You run one real task of your own                              8:00
  7. You are shown the audit line for your own run                 10:00
     → "your work is recorded and attributable, and so is the AI's"
```

Step 7 is deliberate. In a PSU, the fear is not "the AI is wrong"; it is
*"will I be blamed for what the AI did?"* Showing the new user their own
attributable audit trail on day one answers that question before it becomes a
reason not to use the tool.

### 8.D The anti-patterns we designed against

| Anti-pattern | What we do instead |
|---|---|
| Ship 40 predefined agents nobody asked for | Ship 3 examples **as data**, plus a compiler |
| Ask IT to write prompts for each department | The officer who does the job authors the role |
| Roles hidden inside code or a database | Roles are folders of readable files, versionable, diffable |
| Autonomy granted at install | Autonomy earned per role, with a named owner |
| One giant assistant with access to everything | Scoped roles with enforced denials |
| "Trust the output" | Evals before approval, citations enforced, refusals expected |

---

## 9. Administration & governance — what the owner controls

### 9.1 The GOVERN tab

| Control | Scope | Notes |
|---|---|---|
| Policy snapshot | system | versioned, sealed config; every change is a diff with an author |
| Role permissions | per role | tools, folders, models, actions; denials are enforced and logged |
| Autonomy levels | per role | L1/L2/L3 with promotion criteria and demotion |
| Loop budgets | per role | steps, tool calls, wall-clock — enforced, not advisory |
| Model ladder | per tier | add/disable models; capability tags; no code change |
| Knowledge sources | per source | sync / once / watch, re-index schedule, exclusions |
| Retention & redaction | per dataset | what is kept, for how long, what is masked in artifacts |
| Identity | system | local accounts now; LDAP/AD/SSO integration **[ROADMAP]** |

### 9.2 Adding a model (one minute, no code)

```
  1. drop the weights on the machine (or into the NAS model store)
  2. MODELS -> Add model
       id            qwen3.6-35b-a3b
       capabilities  [reasoning] [general]
       vram_gb       16
       quant         Q4_K_M
       rank          1
     -> registered, immediately selectable by the router
  3. optional: bump the tier profile so it can load resident
```

The ROLES tab works identically with folders. **Two registries, both data.**
That is the mechanism behind the PS's "addable later without redesigning the
system" requirement — applied to models *and* to roles.

### 9.3 Changing the guardrails (and why some cannot be changed)

Every guardrail is editable **except** three, which are locked and labelled as
locked: egress policy, cloud fallback, telemetry. If a deployment genuinely needs
egress (for example, a patch mirror), an admin must enable it at install time,
and doing so **invalidates the integrity certificate** — the system prints that
consequence on screen before accepting the change.

Making the guarantee falsifiable is the point. A sovereignty claim that can be
quietly weakened is not a claim.

---

## 10. The auditor's five minutes

For a CISO, an internal auditor, or a jury member who wants to be difficult. No
training required — the product answers these itself.

| Question | Where it is answered |
|---|---|
| "Show me nothing left this machine." | Witness pane: 0 external flows; blocked attempts in red with process, timestamp and destination; plus the deliberate-failure test on demand |
| "Prove the log was not edited." | AUDIT → Verify chain: walks every record, reports the root hash. Tamper drill: edit any line and verification fails, naming the record |
| "Who used it, for what, and under which rules?" | Filter by user, role, version, date. Every record carries role id **and** role version, model id, tool calls, files written |
| "What exactly was this system allowed to do?" | Export the sealed policy snapshot with its full change history |
| "Give me something I can file." | Export the integrity certificate (PDF): period, record count, chain root hash, models used, roles used, egress summary, config hash |

That is the whole sovereignty conversation — and it happens inside the product
rather than in a Q&A where we assert things.

---

## 11. When things go wrong (failure modes and what the user sees)

Honest behaviour under failure is a feature. Designed responses:

| Failure | What the user sees | What the system does |
|---|---|---|
| Model unavailable / not pulled | router card: *"vision lane unavailable → falling back"* | reroutes via the registry fallback chain; logs the downgrade |
| Nothing fits the VRAM budget | router card: *"nothing fits 6 GB; using smallest capable model with runtime swap"* | proceeds, slower, and says so |
| Sandbox unavailable (no container runtime) | persistent amber banner: *"SANDBOX DISABLED — dev mode, no isolation"* | runs without isolation **only** after an explicit, logged acknowledgement |
| Agent looping without progress | step trace shows the repeat, plus a plain-language notice | stops at the step/tool budget and reports the failure reason (`no_progress`, `tool_thrash`) |
| Answer not in the documents | structured refusal: *"SOP/MECH/042 does not address this; here is what it does cover"* plus nearest clauses | refuses instead of guessing; logs the refusal |
| Unreadable scan | fields marked `ILLEGIBLE`, flagged for human review | never invents a value |
| Low-confidence extraction | the field is flagged rather than silently guessed; asks a human to adjudicate |
| Generated code fails its tests | failing test output in the Work area | one repair iteration, then stops and reports |
| Verifier catches an unsupported claim | the claim is highlighted; the run does not return `final` | forces rework or refusal |
| Egress control not enforced on this host | witness pane shows *"NOT ENFORCED — dev host"* in red | refuses to display a false green tick |
| Interrupted mid-task (crash, power) | on restart: *"resume job #…?"* | resumes from the `STATE.md` checkpoint |

The pattern: **the system prefers to look broken over looking right.** That is
the correct bias for a refinery.

---

## 12. Adoption — what happens after the install

The PS's core failure mode is not technical: *"people quietly paste confidential
material into public tools anyway."* Adoption is therefore a first-class design
concern, and it is measurable.

| Timeframe | What the plant does | Success signal |
|---|---|---|
| **Day 0** | install, wizard, seal, integrity certificate filed | doctor clean; 0 external flows |
| **Week 1** | register 2–3 roles; 5–10 users onboarded; corpus indexed | first real note produced and signed |
| **Day 30** | roles cover the top 3 workflows; L2 granted to one role; audit reviewed | a role produced work that was actually signed and filed |
| **Day 90** | 8–15 roles; async batch lane used for bulk scanning; fine-tune pipeline considered; config diffed quarterly | hours saved vs the manual baseline, and a documented drop in shadow-tool use |

Two metrics belong on the deck precisely because competitors will not have them:
**notes produced and signed** (the only proof the tool mattered) and **shadow-use
displacement** (the number the PS is actually complaining about).

---

## 13. Quick reference card

### For the user — three habits

1. **Drag the real file in.** The system decides how to read it.
2. **Write the outcome you want**, not the steps: *"draft the note"*, not *"call ocr then search"*.
3. **Check the sources before you sign.** Citations exist precisely so you can.

### For the author of a role — the order that works

`clone a reference → answer the interview → read the compiled draft → edit it
yourself → run the evals → fix what fails → approve → start at L1 → let the
verifier earn L2`

### For the admin — the four things that must never be quietly changed

`egress policy · cloud fallback · telemetry · audit chain`

Change any of them and the integrity certificate is invalidated — deliberately.

### The whole product in five sentences

1. It runs on your machine, with your models, with no internet path — and it proves it.
2. You give it a document and a job; it hands back a finished, signable file with sources.
3. It shows you which model it chose and why, and what it did, step by step.
4. Your own officers compile their own roles from their own SOPs — versioned, evaluated, approved.
5. Nothing acts without a human until the evidence says it may.

### What is demoed vs what is claimed

| **[DEMO]** live on one workstation | **[ROADMAP]** architecture + shipped config |
|---|---|
| Router auto-selection with reasons, 3+ task classes | GPU pooling / multi-node serving |
| Scanned report → findings → Word approval note | NAS-streamed 744B–2.8T async lane |
| Coding task run and verified in a sandbox | CubeSandbox microVM + audited L7 egress |
| Image / P&ID understanding with disagreement flags | Fine-tuning at corpus scale |
| Live egress witness + audit chain verification | Multi-tenant RBAC, SSO/LDAP, retention policy |
| A role compiled from SOPs during onboarding | Hundreds of roles across departments |

*Keep this table honest in every conversation. It is the difference between
winning on the demo and losing on the follow-up question.*
