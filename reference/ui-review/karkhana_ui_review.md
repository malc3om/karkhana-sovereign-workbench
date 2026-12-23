# KARKHANA Sovereign Workbench — UI Review Report

> **Reviewer:** Antigravity AI Agent  
> **Date:** 2026-09-26  
> **Method:** Fresh install → first-run setup → full page-by-page walkthrough  
> **Scope:** Frontend presentation, layout, formatting, ease of access, visual bugs

---

## Overall Impression

**This is genuinely impressive work.** The design language is cohesive, opinionated, and industrial in the best way — it feels like a sovereign workstation, not a SaaS dashboard. The monospace type, muted gold accents against deep blacks, the numbered feature cards on the login page, and the "operating contract" onboarding metaphor all reinforce the product's thesis: *confidential work stays on this machine.*

That said, there are several presentation-layer issues ranging from cosmetic to functionally broken that I'll detail below.

---

## Page-by-Page Breakdown

### 1. Login / First-Run Setup Page

![Login page](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/initial_landing_page_1790443203676.png)

**What works well:**
- The split layout (hero left / auth card right) is classic and effective
- "Confidential work stays on this machine." — killer headline, sets the tone immediately
- The three numbered pillars (Explainable routing, Persona policy, Evidence before answer) elegantly communicate value without overloading
- Monospace `SOVEREIGN WORKBENCH · LOCAL ONLY` feels like a terminal stamp — on brand
- Security fine-print at the bottom (Argon2id, HttpOnly, CSRF) is a trust signal that belongs here

**Concerns:**
- The auth card feels slightly cramped vertically — the `First-run setup` / `Sign in` tab switcher and the `Create administrator →` button are very close to the viewport edges on a 1080p monitor
- The First-run setup form has **4 fields stacked tightly** (Full name, Org, Username, Password) with no visual breathing room or section breaks — it could use slightly more vertical padding
- No "show password" toggle on password fields
- The `Create administrator →` button is a **distinctive amber/red** — intentional, I assume (destructive/irreversible action) — but the text contrast against it could be better

---

### 2. Onboarding Wizard (5 Steps)

![Onboarding Step 1](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/onboarding_step1_welcome_1790443430675.png)

![Onboarding Step 2 - Machine Scan](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/onboarding_step2_scanned_1790443512347.png)

**What works well:**
- The vertical step sidebar (01–05) is excellent progressive disclosure — you always know where you are
- "Set up the machine, not a black box." — another strong headline
- Step 2 (Machine) runs a real hardware probe and presents model fit scores in a dense but readable table
- The `FIT` / `DEVICE` / `UNAPPR.` tags are color-coded and scannable
- The detail flyout panel (right side, showing provider, weights, lane, license) is genuinely useful
- "Everything on these screens is read from this machine. Nothing leaves it." — great reassurance copy

**Concerns:**
- Step 2's model table is **very dense** on smaller screens — the column headers (`VTS`, `SCORE`, `TOK/S`, `QUANT`, `NEED MEM %`, `CTX`, `FIT`) are abbreviations that a first-time user won't understand. Consider tooltips or an "explain columns" link
- The `RE-SCAN` button styling (caps, bordered) differs from `Continue →` (filled) — minor but inconsistent
- The `LOOPBACK ENGINE PROBE · NO CATALOGUE` label on Step 2 header is cryptic — what is the user supposed to do about "NO CATALOGUE"?
- `Skip for now →` in the top-right could use a confirmation ("You can re-run this from Onboard") since the wizard is important

---

### 3. Work Tab (Main Workspace)

![Work tab](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/workbench_work_tab_1790443720253.png)

**What works well:**
- **Three-panel layout** (Context left, Prompt center, Run Inspector right) is well-structured for the use case
- The persona dropdown (top-left, "Inspection & Drawings") with its descriptive subtitle is immediately clear
- The large `K` logo watermark in the center canvas creates a "ready state" that doesn't feel empty
- "What should inspection & drawings do?" — great contextual prompt
- The preset task cards ("Review scan vs SOP/SAFE/011", "Read this P&ID") are actionable and role-specific
- The `Run locally` button with `Ctrl ↵` keyboard shortcut is efficient
- Execution Profile showing "CPU only" with a segmented bar is honest and informative
- The Inspectable Run Detail section with toggles for Decision Trace, Tool Calls, Agent Activity, Model Reasoning is exactly what a governed workstation needs

**Concerns:**
- The `RUN INSPECTOR` right panel shows `● WAITING` / `● NOT ASSESSED` / `● L1` status indicators — these are helpful but the **meaning of L1 vs L2 is never explained** on this page. A small info icon or tooltip would help
- **STEPS: 12 / TOOL CALLS: 18 / WALL CLOCK: 540s / PLAN GATE: always** — these budget numbers are great but feel like developer debug info rather than operator-facing controls. Consider a collapsible "Advanced" section
- The `ATTACHED EVIDENCE` section says "No files attached to this run." but the green text contrast is too subtle
- The prompt textarea placeholder text ("Describe the job. State the deliverable, the source constraints, and what must be verified.") is excellent guidance

---

### 4. Files Tab

![Files tab](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/workbench_files_tab_1790443765757.png)

**What works well:**
- Clear split: "Produced deliverables" (outputs) vs "Staged evidence for this run" (inputs)
- SHA-256 mention for each deliverable is a trust signal
- The dashed-border dropzone for staged evidence is familiar UX
- "No deliverables yet" empty state is clean and informative

**Concerns:**
- The `Refresh` button (top-left of deliverables section) looks slightly orphaned — consider aligning it with the "0 PRODUCED · 0 STAGED" counter on the right
- "Staged evidence for this run" — the phrase "this run" is ambiguous when you haven't started a run yet

---

### 5. Tasks Tab ⚠️ **CRITICAL BUG**

![Tasks tab](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/workbench_tasks_tab_1790443800757.png)

> [!CAUTION]
> **The Role Tasks preset buttons are rendered with solid white (#FFFFFF) backgrounds and near-white text, making them completely unreadable.** This is the single most visible UI bug in the entire application.

**What works well:**
- "Last routing decision" / "Sovereignty Witness" / "Role tasks" / "Recent deliverables" — good informational hierarchy
- `● read-only` badge on Role tasks is clear
- The empty "Recent deliverables" section with "0 shown" badge handles empty state well

**What's broken:**
- **The 3 preset task button bars are solid white rectangles** against the dark theme — the text inside them is invisible or near-invisible. They should match the dark bordered card style used on the Work tab
- "Sovereignty Witness" shows "This panel has no renderer in this build" — which is honest, but it takes up significant vertical space for a placeholder. Consider hiding it or collapsing it behind an "experimental" disclosure

---

### 6. Roles Tab

![Roles tab](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/workbench_roles_tab_1790443837176.png)

**What works well:**
- Three persona cards in a clean grid: "Inspection & Drawings", "Internal Tools & Data", "Approval Notes"
- Each card shows: role icon/abbreviation, job titles, tool allowances as tags, honesty rules, policy hash, and an action button (`Active` / `Use role`)
- The tag pills for tools (`extract_findings`, `gen_excel`, `kb_search`, etc.) are scannable
- Honesty rules rendered inline ("Mark Illegible", "Never Guess", "Flag Low Confidence") are a strong trust feature
- Policy hash displayed (e.g., `43faaa0d…9acd66`) for auditability

**Concerns:**
- **Honesty rules are concatenated without separators** — "Honesty rulesMark IllegalNever GuessFlag Low Confidence" reads as a run-on. Need commas, bullets, or `|` pipes between them
- The `+2` overflow pill on Internal Tools (showing extra denied tools) is easy to miss — consider making it a clickable expand
- The `ROLE FOUNDRY` section heading appears twice — once above the cards and once below, which is confusing (is the bottom one a different section?)

---

### 7. Models Tab

![Models tab](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/workbench_models_tab_1790443877867.png)

**What works well:**
- "Decision Stack" diagram (`Rules → optional classifier → registry → persona policy`) is a great mental model
- Laya/Needle/Registry status badges (`not-installed`, `not-integrated`, `model_authority`) clearly communicate what's active
- "Recommended for this host" section with specific model names and reasons is excellent
- The Registry table with `RECOMMENDED` / `APPROVED` lifecycle badges is clear
- "CPU only" execution profile with detected VRAM = 0 GB is honest

**Concerns:**
- "Execution Profile" section lists key-value pairs without any visual structure: "SourceLocal probe Probe saysCPU VRAM detected0 GB VRAM budget16 GB" — this reads as a wall of text. **Needs a definition list or table layout**
- The model rows (`qwen3:4b-instruct`, `qwen3:4b`, etc.) have a `GPUCPU` lane label that's ambiguous — does it mean GPU+CPU hybrid? Should be `GPU / CPU` or `GPU, CPU`

---

### 8. Onboard Tab

![Onboard tab](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/workbench_onboard_tab_1790443919595.png)

**What works well:**
- "Check your machine" hardware probe grid (CPU, Memory, GPU, Disk) with VERIFIED/FAILED/REVIEW badges is immediately scannable
- `Re-check` button for re-running the probe
- `Run setup walkthrough` button to re-enter the wizard is a smart escape hatch
- Bottom section showing Orchestrator API (VERIFIED), Egress enforcement (UNVERIFIED HERE), Code sandbox (FAILED) — honest operational status

**Concerns:**
- GPU shows `REVIEW` instead of `FAILED` — since no usable GPU was detected, this feels like a soft euphemism. Users might not know what "review" means
- Disk `FAILED` with 9.9 GB free of 475.7 GB is debatable — is 9.9 GB really a failure? The threshold might be too aggressive or unclear

---

### 9. Govern Tab

![Govern tab](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/workbench_govern_tab_1790443958788.png)

**What works well:**
- Placement section clearly states "Active lane: CPU only" with provenance
- "The local probe and the active profile agree." — good trust signal
- `Run fixed egress drill` button is a powerful feature for air-gap verification
- Control checks matrix (Orchestrator API: VERIFIED, Egress enforcement: UNVERIFIED HERE) is clear
- The amber warning link "Run the compose/airlock deployment and execute the egress drill" provides actionable next steps

**Concerns:**
- The Placement section dumps key-value pairs without formatting: "Active laneCPU only / no usable NVIDIA GPU was detected / Decided bylocal probe" — **missing colons or separators between labels and values**. "Active laneCPU only" should be "Active lane: CPU only"
- "Budget for selection is 16 GB" — selection of what? Models? This needs context

---

### 10. Audit Tab ⚠️ **LAYOUT BUG**

![Audit tab](file:///C:/Users/sansk/.gemini/antigravity-ide/brain/83ef2768-ccf4-4814-bf1f-d1fc57e45564/workbench_audit_tab_1790443997104.png)

**What works well:**
- "Tamper-Evident Activity / Evidence ledger" — strong naming
- Every event shows: hash prefix, event type, timestamp, sequence number, actor, and decision
- Color-coded event types: `auth_setup` (green), `auth_login` (green), `auth_failed` (red/amber)
- The `Verify chain` and `Server checkpoint` toolbar buttons are important audit functions

**Concerns:**
- **The toolbar buttons ("Verify chain", "Server checkpoint") overlap with the table column headers ("TIME / EVENT", "SEQ", "ACTOR", "DECISION")** — they're rendered in the same visual row, creating a collision. The toolbar needs its own row/section above the table
- The dropdown arrows `∨` in the toolbar row are hard to distinguish from table header controls
- Hash values are truncated (e.g., `57581483..5f3946`) which is correct, but there's no way to copy/expand the full hash — consider a click-to-copy or tooltip
- `69 RECENT RECORDS` counter in top-right is good, but "recent" is vague — recent since when?

---

## Cross-Cutting Issues

### Typography
- **Honesty rules concatenation** (Roles tab): Labels run together without separators
- **Key-value pairs without delimiters** (Models tab, Govern tab): "SourceLocal probe" should be "Source: Local probe"
- **Monospace headers** (`SOVEREIGN WORKBENCH`, `KARKHANA HARDWARE TELEMETRY`, etc.) are excellent for brand identity

### Layout
- Three-panel layout on Work/Files/Tasks is well-executed and consistent
- The collapsible Context and Run Inspector sidebars are a smart use of space
- The top navigation (Work → Files → Tasks → Roles → Models → Onboard → Govern → Audit) is comprehensive but starts to feel crowded — consider grouping "Onboard/Govern/Audit" under an "Admin" dropdown

### Color & Contrast
- Dark theme (#0A0A0A base) with muted gold/olive accents is distinctive and professional
- `● API` / `● LOCAL` status indicators in the top-right header bar are clear
- **The Tasks tab white buttons are a severe contrast failure** — fix priority: HIGH
- Status colors (green for VERIFIED/FIT, red for FAILED, amber for REVIEW/WARNING) are intuitive

### Navigation & Ease of Access
- Top-level tabs are fast and predictable — single click, instant render
- User profile badge in top-right (showing name + active persona) is always visible
- The persona switcher dropdown in the left panel is immediately accessible
- **Missing: no breadcrumbs, no keyboard shortcuts legend, no search/filter on most tabs**

---

## Priority Summary

| Priority | Issue | Location |
|:---------|:------|:---------|
| 🔴 **HIGH** | White preset task buttons — text invisible | Tasks tab |
| 🟡 **MEDIUM** | Toolbar/header overlap in audit table | Audit tab |
| 🟡 **MEDIUM** | Key-value pairs lack separators (run-together text) | Models, Govern, Roles tabs |
| 🟢 **LOW** | "LOOPBACK ENGINE PROBE · NO CATALOGUE" unexplained | Onboarding Step 2 |
| 🟢 **LOW** | Disk "FAILED" threshold seems aggressive | Onboard tab |
| 🟢 **LOW** | Status notifications don't auto-dismiss | Global (bottom bar) |
| 💡 **Suggestion** | Add tooltips for L1/L2 policy levels | Work tab, Run Inspector |
| 💡 **Suggestion** | Group admin tabs (Onboard/Govern/Audit) | Navigation |
| 💡 **Suggestion** | Add "show password" toggle | Login/Setup forms |

---

## Final Verdict

**The design system is strong, the information architecture is thoughtful, and the overall aesthetic is premium and purposeful.** This genuinely feels like a sovereign workstation built for operators who need to trust what their AI does — not a generic chatbot wrapper.

The critical fix is the **Tasks tab button contrast bug** — it's the only thing that looks outright broken. Everything else is polish-level: tighter spacing, separator characters, tooltip additions. The core UX flow from setup → onboarding → work is smooth and well-guided.

For a local-first, air-gapped industrial AI workbench, this is seriously good frontend work.
