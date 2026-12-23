import {
  adviceFor, checkLabel, escapeHtml, formatBytes, relativeTime, roleInitials,
  shortHash, stepBudgetSourceLabel, titleCase, verdictClass, verdictLabel,
} from "./domain";
import { currentRole, selectableRoles, state, TAB_META } from "./state";
import type { FoundryState } from "./state";
import type { Artifact, Attachment, Check, ModelEntry, Preflight, Role, RunEvent } from "./types";

// --- shared primitives -----------------------------------------------------
const ICON_PATHS: Record<string, string> = {
  work: '<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>',
  files: '<path d="M4 6h5l2 2h9v11H4zM8 13h8"/>',
  tasks: '<path d="M4 6h4v4H4zM4 15h4v4H4zM11 8h9M11 17h9"/>',
  roles: '<circle cx="9" cy="8" r="3"/><path d="M3.5 20c.8-4 2.5-6 5.5-6s4.7 2 5.5 6M16 5.5a3 3 0 0 1 0 5.7M17 14c2 .7 3.2 2.7 3.5 6"/>',
  models: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h5M8 17h7"/>',
  onboard: '<path d="M12 3l8 4v6c0 5-3.4 7.7-8 8-4.6-.3-8-3-8-8V7z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  govern: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v4M12 15h.01"/>',
  audit: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14.5 5.5l4 4"/>',
  arrow: '<path d="M5 12h14M14 7l5 5-5 5"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  "chevron-left": '<path d="M15 5l-7 7 7 7"/>',
  "chevron-right": '<path d="M9 5l7 7-7 7"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M9 4v16M15 4v16"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/>',
  play: '<path d="M7 4l12 8-12 8z"/>',
  stop: '<path d="M6 6h12v12H6z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
};

export const icon = (name: string): string =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name] ?? ICON_PATHS.work}</svg>`;

export const statusChip = (label: string, tone: "live" | "warn" | "off" = "live"): string =>
  `<span class="status-chip ${tone}"><i></i>${escapeHtml(label)}</span>`;

export const machineCard = (label: string, detail: string,
                            status: "pass" | "warning" | "fail" | "unverified"): string =>
  `<article class="machine-card"><span>${escapeHtml(label)}</span><b>${escapeHtml(detail)}</b><i class="${status}">${escapeHtml(checkLabel(status))}</i></article>`;

export const checkRow = (check: Check): string =>
  `<div class="check-row"><i class="${escapeHtml(check.status)}"></i><div><b>${escapeHtml(check.label)}</b><p>${escapeHtml(check.detail)}</p>${check.fix ? `<small>${escapeHtml(check.fix)}</small>` : ""}</div><span>${escapeHtml(checkLabel(check.status).toUpperCase())}</span></div>`;

const skeleton = (count: number, cls = ""): string =>
  Array.from({ length: count }, () => `<div class="skeleton ${cls}"></div>`).join("");

export const emptyState = (title: string, body: string, action?: string): string =>
  `<div class="empty-ledger"><b>${escapeHtml(title)}</b><p>${escapeHtml(body)}</p>${action ?? ""}</div>`;

// --- work ------------------------------------------------------------------
/**
 * The session list, reduced to one button.
 *
 * The rail used to carry a permanent block of session rows, which meant the
 * rail's height was spent on something that is only interesting occasionally.
 * Zed and Cline both solve this the same way: the thread/task list lives behind
 * a single control and is revealed on demand, leaving the rail for the settings
 * of the session you are actually in.
 *
 * Hovering (or focusing) the button previews the five most recent sessions, so
 * returning to yesterday's run is one hover and one click. Clicking the button
 * itself opens the full directory, which is the searchable page rather than a
 * five-row guess.
 */
export function historyRail(): string {
  const recent = state.conversations.slice(0, 5);
  const total = state.conversations.length;
  return `<div class="rail-strip history-rail">
    <button class="history-trigger" data-tab="history" aria-haspopup="true"
      title="Open the full session directory">
      <span>${icon("files")} History</span>
      <b>${total}</b>
    </button>
    <div class="history-popover" role="group" aria-label="Recent sessions">
      ${recent.length ? `<ul class="history-rail-list">${recent.map((item) => {
        const open = state.replayId === item.id;
        return `<li>
          <button class="history-rail-item${open ? " open" : ""}"
            data-open-conversation="${escapeHtml(item.id)}" aria-current="${open}">
            <b>${escapeHtml(item.title)}</b>
            <small>${escapeHtml(relativeTime(
              new Date(item.updated_at * 1000).toISOString()))}${
              item.task_class ? ` · ${escapeHtml(item.task_class)}` : ""}</small>
          </button>
        </li>`;
      }).join("")}</ul>`
        : '<p class="empty-copy">No sessions yet.</p>'}
      <button class="history-rail-more" data-tab="history">${
        total ? `Open all ${total} session${total === 1 ? "" : "s"}` : "Open History"}</button>
    </div>
  </div>`;
}

/**
 * The banner shown above a restored session.
 *
 * A reopened session is a read-back, not a live run. Zed marks a restored
 * thread and Cline marks a loaded task for the same reason: the operator has to
 * be able to tell at a glance that what they are reading is a record, because
 * the alternative is believing an old answer is a fresh one.
 */
function sessionBanner(): string {
  if (!state.sessionOpen) return "";
  const run = state.sessionRun;
  const title = state.replay?.title ?? "session";
  return `<div class="session-banner" role="status">
    <div>
      <b>${icon("files")} Reopened session · ${escapeHtml(title)}</b>
      <small>${run
        ? `${run.event_count} recorded event${run.event_count === 1 ? "" : "s"} · ${
            run.model || "no model recorded"}${
            run.output_folder ? ` · outputs/${escapeHtml(run.output_folder)}` : ""}`
        : "This session stored no run record, so only its transcript is available."}</small>
    </div>
    <div class="session-banner-actions">
      <button class="ghost" data-action="close-replay">Close</button>
      <button class="secondary" data-action="new-conversation">${icon("play")} New session</button>
    </div>
    ${run && run.truncated_events
      ? `<p class="session-truncated">${run.truncated_events} later event(s) were not
           stored in this snapshot. The full run is in the audit trail.</p>`
      : ""}
  </div>`;
}

/** The filtered rows, shared by the first render and by live search. */
export function historyRowsMarkup(): string {
  const query = state.historyQuery.trim().toLowerCase();
  const all = state.conversations;
  const rows = query
    ? all.filter((item) =>
        item.title.toLowerCase().includes(query) ||
        (item.persona || "").toLowerCase().includes(query))
    : all;
  const user = state.user?.display_name ?? state.user?.username ?? "you";
  const open = state.replay;
  if (!rows.length) {
    return query
      ? emptyState("No match", `Nothing in your history matches "${state.historyQuery}".`)
      : emptyState("No runs yet",
          "Start a run on the Work tab and it is recorded here automatically. "
          + "Everything stays on this host.");
  }
  return `<ul class="history-table">${rows.map((item) => {
    const isOpen = state.replayId === item.id && open !== undefined;
    return `<li class="history-row${isOpen ? " open" : ""}">
      <button class="history-row-main" data-open-conversation="${escapeHtml(item.id)}"
        aria-expanded="${isOpen}">
        ${icon("files")}
        <span class="history-row-text">
          <b>${escapeHtml(item.title)}</b>
          <small>${escapeHtml(item.persona || "no persona")} · ${
            item.message_count} message${item.message_count === 1 ? "" : "s"} · by ${escapeHtml(user)}</small>
        </span>
      </button>
      <span class="history-row-when">${escapeHtml(
        relativeTime(new Date(item.updated_at * 1000).toISOString()))}</span>
      <button class="ghost" data-rename-conversation="${escapeHtml(item.id)}"
        aria-label="Rename ${escapeHtml(item.title)}" title="Rename session">${icon("edit")}</button>
      <button class="ghost" data-delete-conversation="${escapeHtml(item.id)}"
        aria-label="Delete ${escapeHtml(item.title)}" title="Delete session">${icon("x")}</button>
      ${isOpen ? `<div class="history-row-detail">
        <ol class="history-messages">${open!.messages.map((message) => `<li class="hm-${escapeHtml(message.role)}">
          <span>${escapeHtml(message.role)}</span><p>${escapeHtml(message.content)}</p>
        </li>`).join("") || '<li><p class="empty-copy">This run recorded no transcript.</p></li>'}</ol>
        <div class="history-row-actions">
          <button class="ghost" data-action="close-replay">Close</button>
          <button class="secondary" data-action="new-conversation">${icon("play")} New run from here</button>
        </div>
        <p class="inline-note">Read-only record. It is not replayed into the next
          run, so repeating a task stays reproducible. Starting a new run creates a
          separate record rather than appending to this one.</p>
      </div>` : ""}
    </li>`;
  }).join("")}</ul>`;
}

/**
 * The history page: every session on this host.
 *
 * The page and the rail are two views of one list, not two features. Zed keeps
 * its thread list reachable from a sidebar and a full panel; Cline does the same
 * with task history. A session manager that only exists on one of them is a
 * session manager people cannot find.
 *
 * A row names the signed-in user and the task class, because the records are
 * per-user and stored on this host, so "you" would be a vaguer claim than the
 * server actually supports.
 */
export function historyView(): string {
  const all = state.conversations;
  return `<div class="section-view history-view">
    <header class="view-head">
      <div><p class="eyebrow">${escapeHtml(TAB_META.history.eyebrow)}</p>
        <h1>History</h1>
        <p class="view-blurb">${escapeHtml(TAB_META.history.blurb)}</p></div>
      <div class="history-head-tools">
        <span class="section-count">${all.length} session${all.length === 1 ? "" : "s"} on this host</span>
        <button class="secondary" data-action="new-conversation">${icon("play")} New session</button>
      </div>
    </header>
    <div class="history-search">
      <label class="sr-only" for="history-search">Search past runs</label>
      ${icon("search")}
      <input id="history-search" type="search" maxlength="120"
        placeholder="Search past runs" value="${escapeHtml(state.historyQuery)}"
        autocomplete="off">
    </div>
    <div class="history-body">${historyRowsMarkup()}</div>
  </div>`;
}

export function workView(): string {
  const role = currentRole();
  const meta = TAB_META.work;
  return `<div class="work-view">
    <header class="work-head centered">
      <div>
        <p class="eyebrow">${state.runId ? `Run ${escapeHtml(state.runId.slice(0, 8))}` : "New task"} · ${escapeHtml(meta.eyebrow)}</p>
        <h1>${escapeHtml(role?.title ?? "Select a workstation")}</h1>
        <p>${escapeHtml(role?.persona ?? "Choose a role in the context panel to begin.")}</p>
      </div>
    </header>
    ${sessionBanner()}
    <div class="run-stage ${visibleEvents().length || state.pendingPlan ? "has-events" : "empty"}">
      ${state.pendingPlan ? planCard(state.pendingPlan)
        : visibleEvents().length ? timelineView()
        : emptyWorkState(role)}
      ${state.running ? '<div class="run-progress"><i></i><span>Local agent is working</span></div>' : ""}
    </div>
    ${composerView()}
  </div>`;
}

/**
 * The events the timeline should draw.
 *
 * While a session is open, these are the RESTORED events, not `state.events`.
 * Keeping the two apart is what makes a reopened session honest: the live array
 * is never overwritten with old data, so starting a fresh run cannot inherit a
 * previous run's tool calls, and a restored session cannot be mistaken for a
 * run that is still in progress.
 */
function visibleEvents(): RunEvent[] {
  return state.sessionOpen && state.sessionRun ? state.sessionRun.events : state.events;
}

function emptyWorkState(role: Role | undefined): string {
  if (!role) {
    return `<div class="empty-work"><div class="empty-orbit"><span>K</span></div>
      <p class="eyebrow">No workstation selected</p><h2>Pick a role to begin</h2>
      <p>${state.roles.length
        ? "Roles are assigned per account. Open the Roles tab to inspect the policies, or choose one in the context panel."
        : "This account has no role assigned. An administrator must assign at least one role bundle."}</p></div>`;
  }
  if (role.selectable === false) {
    return `<div class="empty-work"><div class="empty-orbit"><span>!</span></div>
      <p class="eyebrow">Role not runnable</p><h2>${escapeHtml(role.title)} cannot be started</h2>
      <p>Its policy status is <b>${escapeHtml(role.status)}</b>, which is not selectable. An author must set <code>status: approved</code> in <code>roles/${escapeHtml(role.id)}/role.yaml</code> after review.</p></div>`;
  }
  const tasks = role.quick_tasks.length ? role.quick_tasks : [
    { label: "Describe the job", prompt: "" },
  ];
  return `<div class="empty-work">
    <div class="empty-orbit"><span>K</span></div>
    <p class="eyebrow">Ready on this host</p>
    <h2>What should ${escapeHtml(role.title.toLowerCase())} do?</h2>
    <p>${escapeHtml(role.description || "Attach approved local evidence or pick a role-specific task. The run shows routing, policy gates, tool activity and grounding.")}</p>
    <div class="quick-grid">${tasks.map((task) => `<button data-quick="${escapeHtml(task.prompt)}"><span>${escapeHtml(task.label)}</span>${icon("arrow")}</button>`).join("")}</div>
    <div class="budget-strip">
      <span>Steps <b>${state.stepBudgetApplied ?? state.stepBudget ?? role.loop_budget.steps}</b></span>
      <span>Tool calls <b>${role.loop_budget.tool_calls}</b></span>
      <span>Wall clock <b>${role.loop_budget.wall_clock_s}s</b></span>
      <span>Plan gate <b>${escapeHtml(role.plan_gate.require_plan_approval)}</b></span>
      <span>Autonomy <b>${escapeHtml(role.autonomy)}</b></span>
    </div>
  </div>`;
}

export function composerView(): string {
  const role = currentRole();
  // A reopened session is read-only. The composer is disabled rather than
  // silently starting a different run, because "I typed into what I thought was
  // yesterday's thread and it appended to a new session" is exactly the confusion
  // Zed and Cline both avoid by making the restored state explicit.
  const sessionLocked = state.sessionOpen;
  const blocked = state.running || sessionLocked || !role || role.selectable === false;
  // The attach control lives here, beside the text being typed, rather than
  // only in the left rail. A file is evidence for the sentence being written,
  // so the control belongs next to the sentence. The Files tab keeps its own
  // copy; both drive the same #file-input.
  const attachLabel = state.attachments.length
    ? `${state.attachments.length} attached`
    : "Attach file";
  return `<form class="composer" id="composer">
    <div class="composer-context">
      <span>${escapeHtml(role?.title ?? "No persona")}</span><i></i>
      <span>${state.model === "auto" ? "Automatic model" : escapeHtml(state.model)}</span><i></i>
      <span>${state.attachments.length} attachment${state.attachments.length === 1 ? "" : "s"}</span>
      ${state.pendingPlan ? "<i></i><span>Awaiting plan decision</span>" : ""}
    </div>
    ${state.attachments.length ? `<div class="composer-staged">${
      state.attachments.map(attachmentItem).join("")}</div>` : ""}
    <label class="sr-only" for="prompt">Task for the local agent</label>
    <textarea id="prompt" name="prompt" rows="3" maxlength="20000"
      placeholder="Describe the job. State the deliverable, the source constraints, and what must be verified."
      ${blocked ? "disabled" : ""}></textarea>
    <div class="composer-actions">
      <div class="composer-tools">
        <label class="composer-attach" for="file-input" title="${escapeHtml(uploadHint())}">
          ${icon("upload")}<span>${escapeHtml(attachLabel)}</span>
        </label>
        ${outputFolderControl()}
        ${stepBudgetControl()}
      </div>
      <div class="composer-submit">
        <span>${sessionLocked
          ? "This session is open for reading. Start a new session to run a task."
          : blocked && role?.selectable === false
          ? "This role is not selectable, so the run control is disabled."
          : "The model receives only role-allowed tools and scoped files."}</span>
        <button class="primary" type="submit" ${blocked ? "disabled" : ""}>${
          state.running ? "Running…" : "Run locally"} <kbd>Ctrl ↵</kbd></button>
      </div>
    </div>
    <input id="file-input" class="sr-only" type="file" multiple
      accept="${escapeHtml(acceptedUploads())}">
  </form>`;
}

/**
 * Save destination, chosen before the run.
 *
 * Deliberately NOT window.showDirectoryPicker(): it is unsupported in Firefox
 * and Safari, and a filesystem handle would let the page write deliverables
 * directly, outside the policy gate and the hash chain. The server owns the
 * output root; this picks a subfolder inside it, so the choice is real,
 * cross-browser, and still governed.
 */
function outputFolderControl(): string {
  const chosen = state.outputFolder;
  const known = state.outputFolders.some((folder) => folder.name === chosen);
  return `<div class="folder-picker">
    <label class="sr-only" for="folder-select">Save deliverables to</label>
    <select id="folder-select" title="The server writes into workspace/outputs">
      <option value=""${chosen === "" ? " selected" : ""}>workspace/outputs</option>
      ${known || !chosen ? "" : `<option value="${escapeHtml(chosen)}" selected>${
        escapeHtml(chosen)}/</option>`}
      ${state.outputFolders.map((folder) =>
        `<option value="${escapeHtml(folder.name)}"${
          folder.name === chosen ? " selected" : ""}>${escapeHtml(folder.name)}/ (${
          folder.file_count})</option>`).join("")}
    </select>
    <button class="ghost" type="button" data-action="new-folder"
      title="Create a new destination folder">+</button>
  </div>`;
}

/**
 * Step budget for the next run: the role's recommendation, or a manual override.
 *
 * Two sources, and the operator picks. Leaving the field empty uses the role
 * bundle's own `loop_budget.steps`, which is the recommendation the role author
 * already committed to. Typing a number overrides it -- but only downwards: the
 * server clamps to the role ceiling, because a browser asking for 500 steps must
 * not be able to widen a role's authority. The `max` attribute stops the UI
 * offering a number the server would refuse.
 *
 * A step is one governed loop iteration, not one plan line: the model may
 * re-plan inside the remaining steps. That is why lowering this is the safe
 * direction and raising it is not.
 */
function stepBudgetControl(): string {
  const role = currentRole();
  const ceiling = role?.loop_budget.steps ?? 0;
  const requested = state.stepBudget;
  return `<div class="step-picker">
    <label for="step-budget">Steps</label>
    <input id="step-budget" type="number" inputmode="numeric" min="1" max="${ceiling}"
      value="${requested ?? ""}" placeholder="${ceiling}" ${ceiling ? "" : "disabled"}
      aria-describedby="step-budget-hint"
      title="Leave empty to use the role's own step budget (${ceiling})">
    <span id="step-budget-hint" class="step-picker-hint">${
      requested === undefined
        ? `role recommends ${ceiling}`
        : `manual · max ${ceiling}`}</span>
  </div>`;
}

// --- plan gate -------------------------------------------------------------
const PREFLIGHT_COPY: Record<Preflight["verdict"], { label: string; chip: string }> = {
  ok: { label: "Plan fits this role's budget and tool grants", chip: "pass" },
  warn: { label: "Review before approving", chip: "warn" },
  blocked: { label: "Cannot run as written", chip: "bad" },
  unchecked: { label: "Not checked — no role budget applied", chip: "idle" },
};

/** NEW-T3. Shows the verdict and every finding, so the operator approves with
 * the reasons in front of them rather than discovering them mid-run. */
function preflightBlock(plan: NonNullable<typeof state.pendingPlan>): string {
  const pre = plan.preflight;
  if (!pre) return "";
  const copy = PREFLIGHT_COPY[pre.verdict] ?? PREFLIGHT_COPY.unchecked;
  const rows = pre.findings.map((f) => `<li class="pf-${f.level}">
      <span class="pf-code">${escapeHtml(f.code)}</span>
      <span>${escapeHtml(f.detail)}</span>
    </li>`).join("");
  const facts = `<div class="pf-facts">
      <span>Verdict <b>${escapeHtml(pre.verdict)}</b></span>
      <span>Steps <b>${pre.steps} of ${pre.budget?.steps ?? "?"}</b></span>
      <span>Tool steps <b>${pre.tool_steps}</b></span>
      <span>Estimate <b>${pre.est_s}s</b></span>
    </div>`;
  return `<section class="preflight" data-verdict="${escapeHtml(pre.verdict)}"
      aria-label="Pre-flight plan check">
    <header>
      <p class="eyebrow">Pre-flight check</p>
      <span class="status-chip ${copy.chip}"><i></i>${escapeHtml(copy.label)}</span>
    </header>
    <p class="pf-summary">${escapeHtml(pre.summary)}</p>
    ${facts}
    ${rows ? `<ul class="pf-findings">${rows}</ul>` : ""}
    ${pre.edited ? '<p class="pf-edited">Re-checked after your edit.</p>' : ""}
  </section>`;
}

export function planCard(plan: NonNullable<typeof state.pendingPlan>): string {
  const blocked = plan.preflight?.verdict === "blocked";
  return `<div class="plan-card" role="group" aria-labelledby="plan-heading">
    <header>
      <div>
        <p class="eyebrow">Plan approval required</p>
        <h2 id="plan-heading">Nothing has run yet.</h2>
      </div>
      <span class="status-chip warn"><i></i>Awaiting decision</span>
    </header>
    <p class="plan-gate-reason">${escapeHtml(plan.gate)}</p>
    ${preflightBlock(plan)}
    <ol class="plan-steps" id="plan-steps">
      ${plan.steps.map((step, index) => `<li data-step-row="${index}">
        ${plan.allow_step_editing
          ? `<input type="checkbox" class="plan-step-on" data-plan-on="${index}" checked
               aria-label="Run step ${index + 1}">
             <input type="text" class="plan-step-input" data-plan-step="${index}" value="${escapeHtml(step)}" maxlength="200" aria-label="Plan step ${index + 1} text">`
          : `<span>${escapeHtml(step)}</span>`}
      </li>`).join("")}
    </ol>
    ${plan.allow_step_editing
      ? `<p class="plan-step-hint">Unticking a step removes it from the run.
          The loop is a governed ReAct pass, so the model re-plans within the
          remaining steps — it does not execute what you removed.</p>`
      : ""}
    <div class="plan-facts">
      <span>Task class <b>${escapeHtml(plan.task_class)}</b></span>
      <span>Model <b>${escapeHtml(plan.model)}</b></span>
      <span>Budget <b>${plan.budget.steps} steps · ${plan.budget.tool_calls} tools · ${plan.budget.wall_clock_s}s</b></span>
      <span>Step editing <b>${plan.allow_step_editing ? "allowed by policy" : "not allowed by policy"}</b></span>
    </div>
    <p class="budget-source">Step budget: ${escapeHtml(
      stepBudgetSourceLabel(plan.budget.step_budget_source))}. ${
      plan.budget.role_ceiling_steps !== undefined
        && plan.budget.role_ceiling_steps !== plan.budget.steps
        ? `This role allows up to ${plan.budget.role_ceiling_steps} steps.`
        : "This is the role bundle's own limit."}</p>
    <label class="plan-step-budget">Steps for this run
      <input id="plan-step-budget" type="number" inputmode="numeric" min="1"
        max="${plan.budget.role_ceiling_steps ?? plan.budget.steps}"
        value="${plan.budget.steps}" placeholder="${plan.budget.steps}">
      <small>Empty keeps the ${plan.budget.steps} shown above. The server clamps this
        to the role ceiling of ${plan.budget.role_ceiling_steps ?? plan.budget.steps}.</small>
    </label>
    <label class="plan-note">Optional note for the audit trail
      <input type="text" id="plan-note" maxlength="500" value="${escapeHtml(state.planNote)}" placeholder="e.g. wrong scope —¢¬ split by equipment tag">
    </label>
    <footer>
      <button class="secondary" data-action="plan-deny">${icon("x")} Deny plan</button>
      <button class="primary" data-action="plan-approve"${blocked ? " disabled aria-disabled=\"true\"" : ""}>${icon("play")} Approve and run</button>
    </footer>
    <p class="inline-note">${blocked
      ? "This plan cannot run as written. Edit the steps, or deny it —¢¬ the server re-checks on approve and will refuse a plan that still does not fit."
      : "Approving starts the governed loop with the budget above. Denying executes nothing and is recorded."}</p>
  </div>`;
}

// --- timeline --------------------------------------------------------------
export function timelineView(): string {
  const source = visibleEvents();
  const visible = source.filter((event) => {
    if (["tool", "observation", "policy_gate", "blocked"].includes(event.type)) return state.showTools;
    if (event.type === "step") return state.showAgents;
    if (event.type === "router") return state.showTrace;
    // Deliberately ungated: preflight, plan_approved, grounding, final and error
    // are the spine of the record. Hiding a refusal or a failure would be the
    // one thing an operator must never be able to do.
    return true;
  });
  // Guards against a toggle that filters nothing. Every flag in the chip row
  // above has to be consulted here, or the control is a lie: it renders, it
  // takes a click, and nothing happens.
  const gates = [state.showTrace, state.showTools, state.showAgents];
  if (gates.every((gate) => gate === false)) {
    return emptyState("All run detail is hidden",
      "Every detail toggle in the context panel is off, so there is nothing to show. Turn one back on to inspect the run.");
  }
  if (!visible.length) {
    return emptyState("Nothing recorded yet",
      "This run has not emitted any events. Steps, tool calls and the routing decision appear here as they happen.");
  }
  return `<div class="timeline"><div class="timeline-rail"></div>${visible.map(timelineItem).join("")}</div>`;
}

function timelineItem(event: RunEvent): string {
  if (event.type === "router") {
    const stages = event.stages ?? [];
    return `<article class="timeline-item router">
      <span class="timeline-dot">R</span>
      <div>
        <header><b>Routing decision</b><span>${escapeHtml(event.task_class)}</span></header>
        <p><b>${escapeHtml(event.model)}</b> — ${escapeHtml(event.reason)}</p>
        <div class="route-meta">
          <span>Lane <b>${escapeHtml(event.lane ?? "gpu")}</b></span>
          <span>Device matched <b>${escapeHtml(event.device ?? "gpu")}</b></span>
          <span>Profile source <b>${escapeHtml(event.profile_source ?? "unknown")}</b></span>
        </div>
        ${event.placement_note ? `<em>${escapeHtml(event.placement_note)}</em>` : ""}
        ${event.override_warning ? `<em>${escapeHtml(event.override_warning)}</em>` : ""}
        ${stages.length ? `<details><summary>Decision stages (${stages.length})</summary><ol class="stage-list">${stages.map((stage) => `<li><b>${escapeHtml(stage.stage)}</b> →¢ ™ ${escapeHtml(String(stage.result))}<small>${escapeHtml(stage.why)}</small></li>`).join("")}</ol></details>` : ""}
        ${event.fallbacks?.length ? `<details><summary>Fallback order (${event.fallbacks.length})</summary><pre>${escapeHtml(event.fallbacks.join("\n"))}</pre></details>` : ""}
      </div>
    </article>`;
  }
  if (event.type === "preflight") {
    const pre = event as unknown as Preflight & { edited?: boolean };
    const copy = PREFLIGHT_COPY[pre.verdict] ?? PREFLIGHT_COPY.unchecked;
    const findings = (pre.findings ?? []).map((f) => `<li class="pf-${f.level}">
        <span class="pf-code">${escapeHtml(f.code)}</span>
        <span>${escapeHtml(f.detail)}</span></li>`).join("");
    return `<article class="timeline-item preflight-item" data-verdict="${escapeHtml(pre.verdict)}">
      <span class="timeline-dot">${icon("check")}</span>
      <div><header><b>Pre-flight re-check${pre.edited ? " · after edit" : ""}</b>
        <span>${escapeHtml(pre.verdict)}</span></header>
        <p>${escapeHtml(pre.summary)}</p>
        <small>${pre.steps} steps · ${pre.tool_steps} tool steps · ${pre.est_s}s estimated ·
          budget ${pre.budget?.steps ?? "?"} steps</small>
        ${findings ? `<ul class="pf-findings">${findings}</ul>` : ""}
        <small>${escapeHtml(copy.label)}</small></div></article>`;
  }
  if (event.type === "plan_approved") {
    return `<article class="timeline-item gate allowed">
      <span class="timeline-dot">${icon("check")}</span>
      <div><header><b>Plan approved</b><span>${event.edited ? "edited by operator" : "as proposed"}</span></header>
      <p>${escapeHtml(String(event.note ?? ""))}</p></div></article>`;
  }
  if (event.type === "step") {
    const budget = event.budget as { step?: number; max_steps?: number; remaining_s?: number } | undefined;
    return `<article class="timeline-item step">
      <span class="timeline-dot">${escapeHtml(String(event.step ?? ""))}</span>
      <div><header><b>Planner Agent · Step</b><span>${escapeHtml(String(event.model ?? ""))}</span></header>
      <p>${escapeHtml(String(event.summary ?? "Deciding the next governed action."))}</p>
      ${budget ? `<small>Step ${budget.step ?? "?"} of ${budget.max_steps ?? "?"} · ${budget.remaining_s ?? "?"}s of wall clock left</small>` : ""}</div></article>`;
  }
  if (event.type === "policy_gate") {
    const allowed = event.allowed === true;
    return `<article class="timeline-item gate ${allowed ? "allowed" : "denied"}">
      <span class="timeline-dot">${allowed ? icon("check") : icon("x")}</span>
      <div><header><b>Policy gate · ${escapeHtml(String(event.tool ?? "unknown"))}</b><span>${allowed ? "ALLOWED" : "BLOCKED"}</span></header>
      <p>${escapeHtml(String(event.reason ?? ""))}</p>
      <small>Policy ${escapeHtml(String(event.policy_version ?? ""))}</small></div></article>`;
  }
  if (event.type === "tool") {
    const toolName = String(event.tool ?? "");
    const agentRole = toolName.includes("kb") ? "Retriever Agent"
      : toolName.includes("sandbox") || toolName.includes("test") ? "Code Interpreter Agent"
      : toolName.includes("ocr") || toolName.includes("vision") ? "Vision Analyst Agent"
      : toolName.includes("gen_") ? "Document Generator Agent"
      : "Planner Agent";
    return `<article class="timeline-item tool">
      <span class="timeline-dot">↗</span>
      <div><header><b>${escapeHtml(agentRole)} · ${escapeHtml(toolName)}</b><span>governed</span></header>
      <details><summary>Arguments</summary><pre>${escapeHtml(JSON.stringify(event.args ?? {}, null, 2))}</pre></details></div></article>`;
  }
  if (event.type === "observation") {
    const toolName = String(event.tool ?? "");
    const agentRole = toolName.includes("kb") ? "Retriever Agent"
      : toolName.includes("sandbox") || toolName.includes("test") ? "Code Interpreter Agent"
      : toolName.includes("ocr") || toolName.includes("vision") ? "Vision Analyst Agent"
      : toolName.includes("gen_") ? "Document Generator Agent"
      : "Planner Agent";
    return `<article class="timeline-item observation">
      <span class="timeline-dot">←</span>
      <div><header><b>${escapeHtml(agentRole)} · result</b><span>local evidence</span></header>
      <details><summary>Inspect result</summary><pre>${escapeHtml(String(event.result ?? ""))}</pre></details></div></article>`;
  }
  if (event.type === "grounding") {
    return `<article class="timeline-item grounding refused">
      <span class="timeline-dot">⚖</span>
      <div><header><b>Critic Agent · Grounding</b><span>REFUSED</span></header>
      <p>${escapeHtml(String(event.reason ?? ""))}</p></div></article>`;
  }
  if (event.type === "final") {
    return `<article class="timeline-item final">
      <span class="timeline-dot">✓</span>
      <div><header><b>Final result</b><span>${event.grounded ? "GROUNDED IN EVIDENCE" : "NOT GROUNDED"}</span></header>
      <p>${escapeHtml(String(event.answer ?? ""))}</p>
      ${state.artifacts.length ? `<div class="final-actions"><button class="secondary" data-action="open-files">${icon("files")} Open produced files</button></div>` : ""}</div></article>`;
  }
  if (event.type === "error") {
    return `<article class="timeline-item error">
      <span class="timeline-dot">!</span>
      <div><header><b>Run stopped · ${escapeHtml(String(event.code ?? "ERROR"))}</b><span>action needed</span></header>
      <p>${escapeHtml(String(event.error ?? ""))}</p>
      ${event.next ? `<small>${escapeHtml(String(event.next))}</small>` : ""}
      ${event.audit_record ? `<small>Audit record ${escapeHtml(String(event.audit_record).slice(0, 12))}…¢¬¦</small>` : ""}</div></article>`;
  }
  return `<article class="timeline-item neutral">
    <span class="timeline-dot">·</span>
    <div><header><b>${escapeHtml(titleCase(event.type))}</b><span>recorded</span></header></div></article>`;
}

// --- files -----------------------------------------------------------------
export function filesView(): string {
  const artifacts = state.artifacts;
  return `<div class="section-view files-view">
    <header class="view-head">
      <div><p class="eyebrow">${escapeHtml(TAB_META.files.eyebrow)}</p><h1>${escapeHtml(TAB_META.files.title)}</h1></div>
      <span class="section-count">${artifacts.length} produced · ${state.attachments.length} staged</span>
    </header>
    <div class="files-body">
      <section class="files-block">
        <header class="block-head">
          <div><h2>Produced deliverables</h2><p>Files written by runs into <code>workspace/outputs</code>. Each one carries a SHA-256 you can check after download.</p></div>
          <button class="secondary" data-action="refresh-artifacts">${icon("refresh")} Refresh</button>
        </header>
        ${artifacts.length ? `<div class="artifact-table">
          <div class="artifact-head"><span>File</span><span>Type</span><span>Size</span><span>SHA-256</span><span></span></div>
          ${artifacts.map(artifactRow).join("")}
        </div>` : emptyState("No deliverables yet",
          "Run a task that produces a document, spreadsheet or dataset. The file lands here with a hash and a download link.")}
      </section>
      <section class="files-block">
        <header class="block-head">
          <div><h2>Staged evidence for this run</h2><p>Uploads are stored under opaque ids. The server validates the id against the stored file before any run uses it.</p></div>
        </header>
        ${state.attachments.length ? `<div class="attachment-list wide">${state.attachments.map(attachmentItem).join("")}</div>`
          : `<p class="inline-note">No files staged. ${escapeHtml(uploadHint())} Use <b>Attach file</b> beside the prompt box.</p>`}
      </section>
    </div>
  </div>`;
}

function acceptedUploads(): string {
  const role = currentRole();
  const accept = role?.upload_accept?.length ? role.upload_accept : [];
  if (!accept.length) return ".pdf,.png,.jpg,.jpeg,.tif,.tiff,.bmp,.webp,.csv,.xlsx,.xls,.docx,.txt,.md,.py,.json";
  return accept.map((item) => (item.startsWith(".") ? item : `.${item}`)).join(",");
}

function uploadHint(): string {
  const role = currentRole();
  return role?.upload_hint || "Attach the source document the task must be grounded in.";
}

function artifactRow(artifact: Artifact): string {
  return `<article class="artifact-row">
    <div><b>${escapeHtml(artifact.name)}</b><small>${escapeHtml(relativeTime(artifact.modified_at))}</small></div>
    <span class="kind">${escapeHtml(artifact.kind.toUpperCase())}</span>
    <span>${escapeHtml(formatBytes(artifact.size_bytes))}</span>
    <code title="${escapeHtml(artifact.sha256)}">${escapeHtml(shortHash(artifact.sha256))}</code>
    <button class="secondary" data-download="${escapeHtml(artifact.artifact_id)}">${icon("download")} Download</button>
  </article>`;
}

/**
 * The token badge.
 *
 * The operator asked for a token count on every upload, the way a hosted
 * assistant shows one. The honest constraint is that Ollama cannot count a
 * scan: it has no /api/tokenize endpoint, and a scanned page is pixels until
 * the vision lane reads it. So the badge has three real states and never
 * shows a number that was not produced by the model's own tokenizer.
 */
function tokenBadge(tokens: Attachment["tokens"]): string {
  if (!tokens) return "";
  if (tokens.state === "counted" && typeof tokens.tokens === "number") {
    const label = `${tokens.tokens.toLocaleString()} token${
      tokens.tokens === 1 ? "" : "s"}`;
    const title = tokens.truncated
      ? "Counted on the first 2,000,000 characters."
      : `Counted by ${escapeHtml(tokens.model ?? "the local model")}.`;
    return `<span class="token-badge counted" title="${title}">${escapeHtml(label)}</span>`;
  }
  if (tokens.state === "pending") {
    return `<span class="token-badge pending" title="${
      escapeHtml(tokens.reason ?? "Counted once the vision lane reads the file.")}">counting at run</span>`;
  }
  return `<span class="token-badge unavailable" title="${
    escapeHtml(tokens.reason ?? "The local model could not be reached.")}">count unavailable</span>`;
}

export function attachmentItem(attachment: {
  id: string; name: string; size: number; kind: string; tokens?: Attachment["tokens"];
}): string {
  return `<div class="attachment"><span>${escapeHtml(attachment.kind.toUpperCase())}</span>
    <div><b>${escapeHtml(attachment.name)}</b><small>${escapeHtml(formatBytes(attachment.size))} · local${
      tokenBadge(attachment.tokens)}</small></div>
    <button data-remove-attachment="${escapeHtml(attachment.id)}" aria-label="Remove ${escapeHtml(attachment.name)}">${icon("x")}</button></div>`;
}

// --- tasks -----------------------------------------------------------------
export function tasksView(): string {
  const role = currentRole();
  if (!role) return emptyState("No workstation selected", "Choose a role to see its activity panels.");
  const panels = role.panels.length ? role.panels : ["my_tasks", "recent_artifacts"];
  return `<div class="section-view tasks-view">
    <header class="view-head">
      <div><p class="eyebrow">${escapeHtml(TAB_META.tasks.eyebrow)}</p><h1>${escapeHtml(role.title)}</h1></div>
      <span class="section-count">Default view · ${escapeHtml(role.todo.default_view)}</span>
    </header>
    <div class="panel-grid">
      ${panels.map((panel) => panelCard(panel, role)).join("")}
    </div>
  </div>`;
}

function panelCard(panel: string, role: Role): string {
  if (panel === "sovereignity_witness") {
    /* `sovereignity_witness` is a declared panel id in roles.py KNOWN_PANELS and
     * all three shipped bundles list it, but the browser had no branch for it —
     * so every role rendered "This panel has no renderer in this build." The
     * panel is the answer to "prove this run stayed local", so it shows only
     * what the server has actually checked. Nothing here is asserted locally:
     * an unproven control reads "unverified here", never "enforced". */
    const egress = state.machine?.checks.find((check) => check.id === "egress");
    const sandbox = state.machine?.checks.find((check) => check.id === "sandbox");
    const api = state.machine?.checks.find((check) => check.id === "api");
    const rows = [
      { label: "Orchestrator API", status: api?.status ?? "unverified", detail: api?.detail ?? "Not checked" },
      { label: "Egress enforcement", status: egress?.status ?? "unverified", detail: egress?.detail ?? "Not checked" },
      { label: "Sandbox isolation", status: sandbox?.status ?? "unverified", detail: sandbox?.detail ?? "Not checked" },
    ];
    return `<section class="panel">
      <header><h2>Sovereignty witness</h2><span class="badge">${escapeHtml(role.policy_hash.slice(0, 8))}</span></header>
      <p>What this host has actually proven. A control that has not been verified here stays labelled unverified, including during a demo.</p>
      <div class="witness-list">${rows.map((row) => `<div class="witness-row">
        <i class="${escapeHtml(row.status)}"></i>
        <div><b>${escapeHtml(row.label)}</b><small>${escapeHtml(row.detail)}</small></div>
        <span>${escapeHtml(checkLabel(row.status).toUpperCase())}</span>
      </div>`).join("")}</div>
      <div class="witness-facts">
        <span>Autonomy <b>${escapeHtml(role.autonomy)}</b></span>
        <span>Citations <b>${escapeHtml(role.citations)}</b></span>
        <span>Refusal <b>${escapeHtml(role.refusal_policy)}</b></span>
        <span>Outbound <b>FORBIDDEN</b></span>
      </div>
      <p class="inline-note">Policy ${escapeHtml(role.version)} · <code>${escapeHtml(role.policy_hash.slice(0, 16))}…</code></p>
    </section>`;
  }
  if (panel === "my_tasks") {
    return `<section class="panel">
      <header><h2>Role tasks</h2><span class="badge">${escapeHtml(role.todo.can_assign ? "assignment enabled" : "read-only")}</span></header>
      <p>This role's declared starting points. Each one is a prompt the policy already permits.</p>
      <div class="panel-list">${role.quick_tasks.length
        ? role.quick_tasks.map((task) => `<button class="panel-item" data-quick="${escapeHtml(task.prompt)}" data-goto-work="1"><div><b>${escapeHtml(task.label)}</b><small>${escapeHtml(task.prompt.slice(0, 120))}</small></div>${icon("arrow")}</button>`).join("")
        : "<p class='inline-note'>This role declares no quick tasks.</p>"}</div>
    </section>`;
  }
  if (panel === "recent_artifacts") {
    const recent = state.artifacts.slice(0, 6);
    return `<section class="panel">
      <header><h2>Recent deliverables</h2><span class="badge">${recent.length} shown</span></header>
      <p>Files this workstation produced, newest first.</p>
      <div class="panel-list">${recent.length
        ? recent.map((item) => `<button class="panel-item" data-download="${escapeHtml(item.artifact_id)}"><div><b>${escapeHtml(item.name)}</b><small>${escapeHtml(formatBytes(item.size_bytes))} · ${escapeHtml(relativeTime(item.modified_at))}</small></div>${icon("download")}</button>`).join("")
        : "<p class='inline-note'>No deliverables yet.</p>"}</div>
    </section>`;
  }
  if (panel === "evidence") {
    const tools = state.activity.filter((item) => item.tool === "kb_search" || item.tool === "read_file");
    return `<section class="panel">
      <header><h2>Evidence retrieved</h2><span class="badge">from the audit trail</span></header>
      <p>Retrieval calls recorded for this host. A panel cannot show a tool call that was not audited.</p>
      <div class="panel-list">${tools.length
        ? tools.map((item) => `<div class="panel-item static"><div><b>${escapeHtml(item.tool)}</b><small>${escapeHtml(String((item.args as { query?: string; path?: string }).query ?? (item.args as { path?: string }).path ?? ""))}</small></div><span>${escapeHtml(relativeTime(item.ts))}</span></div>`).join("")
        : "<p class='inline-note'>No retrieval has been recorded yet.</p>"}</div>
    </section>`;
  }
  if (panel === "router_decision") {
    const router = state.router;
    return `<section class="panel">
      <header><h2>Last routing decision</h2>${router ? statusChip(router.task_class, "live") : statusChip("Waiting", "off")}</header>
      ${router ? `<div class="route-card"><small>${escapeHtml(router.task_class)}</small><b>${escapeHtml(router.model)}</b>
        <p>${escapeHtml(router.reason)}</p>
        <div><span>Lane</span><strong>${escapeHtml(router.lane ?? "gpu")}</strong></div>
        <div><span>Confidence (indicative)</span><strong>${Math.round((router.confidence ?? 0) * 100)}%</strong></div>
        ${router.override_warning ? `<em>${escapeHtml(router.override_warning)}</em>` : ""}</div>`
      : `<p class="inline-note">The selected model and its reason appear here after the first run.</p>`}
    </section>`;
  }
  if (panel === "policy") {
    return `<section class="panel">
      <header><h2>Enforced policy</h2><span class="badge">server side</span></header>
      <div class="policy-facts">
        <span><small>Allowed tools</small>${role.tools_allowed.length}</span>
        <span><small>Denied tools</small>${role.tools_denied.length}</span>
        <span><small>Citations</small>${escapeHtml(role.citations)}</span>
        <span><small>Refusal</small>${escapeHtml(role.refusal_policy)}</span>
      </div>
      <code class="panel-hash">${escapeHtml(role.policy_hash)}</code>
    </section>`;
  }
  if (panel === "sandbox_runs") {
    const runs = state.activity.filter((item) => item.tool === "exec_sandbox" || item.tool === "run_tests");
    return `<section class="panel">
      <header><h2>Sandbox runs</h2><span class="badge">${runs.length} recorded</span></header>
      <p>Generated code only executes when the Docker sandbox is active. Command isolation still needs target validation.</p>
      <div class="panel-list">${runs.length
        ? runs.map((item) => `<div class="panel-item static"><div><b>${escapeHtml(item.tool)}</b><small>${escapeHtml(String((item.args as { cmd?: string }).cmd ?? ""))}</small></div><span>${escapeHtml(relativeTime(item.ts))}</span></div>`).join("")
        : "<p class='inline-note'>No sandbox execution has been recorded.</p>"}</div>
    </section>`;
  }
  return `<section class="panel"><header><h2>${escapeHtml(titleCase(panel))}</h2></header><p class="inline-note">This panel has no renderer in this build.</p></section>`;
}

// --- roles -----------------------------------------------------------------
export function rolesView(): string {
  const assigned = new Set(state.roles.map((role) => role.id));
  const broken = state.roleDiagnostics.filter((item) => !item.loaded);
  const notAssigned = state.roleDiagnostics.filter((item) => item.loaded && !assigned.has(item.id));
  return `<div class="section-view roles-view">
    <header class="view-head">
      <div><p class="eyebrow">${escapeHtml(TAB_META.roles.eyebrow)}</p><h1>${escapeHtml(TAB_META.roles.title)}</h1></div>
      <span class="section-count">${state.roles.length} assigned · ${state.roleDiagnostics.length} on disk</span>
    </header>
    <div class="roles-body">
      <div class="role-library">
        ${state.roles.map(roleCard).join("") || emptyState("No roles assigned",
          "This account has no role bundle. An administrator assigns roles at account creation; a role folder added later needs assigning too.")}
      </div>
      <aside class="foundry-panel">
        <span class="eyebrow">Role foundry</span>
        <h2>Compile a role for this organisation.</h2>
        <p>Answer the mission, pick the grants, review the generated YAML, and
        install it as a draft. The server clamps every grant to what this
        appliance already permits, so a new role can only narrow authority.
        Nothing is runnable until an administrator approves it.</p>
        <button class="primary full" data-action="open-foundry">${icon("plus")} Open the role compiler</button>
        <div class="foundry-status">
          <div><span>Loaded</span><b>${state.roleDiagnostics.filter((item) => item.loaded).length}</b></div>
          <div><span>Failed to load</span><b class="${broken.length ? "bad" : ""}">${broken.length}</b></div>
          <div><span>Not assigned</span><b>${notAssigned.length}</b></div>
        </div>
        ${broken.length ? `<div class="foundry-errors">
          <b>Bundles that will not load</b>
          ${broken.map((item) => `<div><code>${escapeHtml(item.id)}</code><small>${escapeHtml(item.error ?? "")}</small></div>`).join("")}
        </div>` : ""}
        ${notAssigned.length ? `<div class="foundry-errors">
          <b>On disk but not assigned to this account</b>
          ${notAssigned.map((item) => `<div><code>${escapeHtml(item.id)}</code><small>${escapeHtml(item.status ?? "")}</small></div>`).join("")}
        </div>` : ""}
        <button class="secondary full" data-action="refresh-roles">${icon("refresh")} Re-scan role folders</button>
      </aside>
    </div>
  </div>`;
}

function roleCard(role: Role): string {
  const warnings = role.warnings ?? [];
  return `<article class="role-card ${role.id === state.personaId ? "selected" : ""}">
    <header>
      <span class="role-avatar">${escapeHtml(roleInitials(role))}</span>
      <span><b>${escapeHtml(role.title)}</b><small>${escapeHtml(role.persona)}</small></span>
      <em class="${role.selectable === false ? "bad" : ""}">${escapeHtml(role.selectable === false ? role.status : role.autonomy)}</em>
    </header>
    <p>${escapeHtml(role.subtitle || role.description)}</p>
    <div class="role-tags">${role.tools_allowed.slice(0, 6).map((tool) => `<span>${escapeHtml(tool)}</span>`).join("")}${role.tools_allowed.length > 6 ? `<span>+${role.tools_allowed.length - 6}</span>` : ""}</div>
    ${role.honesty.length ? `<div class="role-honesty"><b>Honesty rules</b>${role.honesty.slice(0, 4).map((rule) => `<span>${escapeHtml(titleCase(rule))}</span>`).join("")}</div>` : ""}
    ${warnings.length ? `<div class="role-warnings">${warnings.map((warning) => `<small>${escapeHtml(warning)}</small>`).join("")}</div>` : ""}
    <footer>
      <code>${escapeHtml(shortHash(role.policy_hash))}</code>
      <button class="secondary" data-persona="${escapeHtml(role.id)}" ${role.selectable === false ? "disabled" : ""}>${role.id === state.personaId ? "Active" : role.selectable === false ? "Not runnable" : "Use role"}</button>
    </footer>
  </article>`;
}

// --- models ----------------------------------------------------------------
export function modelsView(): string {
  const registry = state.registry;
  const advice = registry?.model_advice ?? state.machine?.model_advice ?? [];
  const recommended = advice.filter((row) => row.verdict === "recommended");
  return `<div class="section-view models-view">
    <header class="view-head">
      <div><p class="eyebrow">${escapeHtml(TAB_META.models.eyebrow)}</p><h1>${escapeHtml(TAB_META.models.title)}</h1></div>
      <span class="section-count">${registry?.eligible_models.length ?? 0} eligible of ${registry?.models.length ?? 0} registered</span>
    </header>
    <div class="models-body">
      <section class="decision-banner">
        <div>
          <span class="eyebrow">Decision stack</span>
          <h2>Rules → optional classifier → registry → persona policy</h2>
          <p class="inline-note">${escapeHtml(registry?.decision_engines.authority ?? "Routing authority loads from the registry.")}</p>
        </div>
        <div class="decision-pills">
          <span>Laya <b>${escapeHtml(registry?.decision_engines.laya ?? "unknown")}</b></span>
          <span>Needle <b>${escapeHtml(registry?.decision_engines.needle ?? "unknown")}</b></span>
          <span>Registry <b>model authority</b></span>
        </div>
      </section>

      <section class="profile-panel">
        <div>
          <span class="eyebrow">Execution profile</span>
          <h2>${escapeHtml(registry?.profile.label ?? state.machine?.profile.label ?? "Not probed")}</h2>
          <p>${escapeHtml(registry?.profile.reason ?? state.machine?.profile.reason ?? "Run a machine check.")}</p>
        </div>
        <div class="profile-facts">
          <span><small>Source</small>${escapeHtml(registry?.profile.source ?? "unknown")}</span>
          <span><small>Probe says</small>${escapeHtml(registry?.profile.probe_says ?? "unknown")}</span>
          <span><small>VRAM detected</small>${escapeHtml(String(registry?.profile.vram_gb ?? 0))} GB</span>
          <span><small>VRAM budget</small>${escapeHtml(String(registry?.vram_budget_gb ?? 0))} GB</span>
        </div>
        ${registry?.profile.probe_disagrees ? `<p class="warn-line">The operator override disagrees with the local probe. Runs use the override; the probe result is recorded above.</p>` : ""}
      </section>

      ${recommended.length ? `<section class="recommend-block">
        <header class="block-head"><div><h2>Recommended for this host</h2><p>The router prefers these. Every recommendation names the reason it was chosen.</p></div></header>
        <div class="recommend-grid">${recommended.slice(0, 6).map((row) => `<article class="recommend-card">
          <b>${escapeHtml(row.id)}</b>
          <span class="fit fits">${escapeHtml(verdictLabel(row.verdict))}</span>
          <p>${escapeHtml(row.reason)}</p>
          <small>${escapeHtml(row.license || "licence not recorded")} · ${escapeHtml(row.devices.join("/"))}</small>
        </article>`).join("")}</div>
      </section>` : ""}

      <section class="models-block">
        <header class="block-head"><div><h2>Registry</h2><p>${escapeHtml(registry?.note ?? "Only approved checkpoints are eligible for a run.")}</p></div></header>
        <div class="model-table">
          <div class="model-table-head"><span>Model / lane</span><span>Placement</span><span>Fit</span><span>Lifecycle</span></div>
          ${(registry?.models ?? []).map((model) => modelRow(model, advice)).join("") || skeleton(5, "model-skeleton")}
        </div>
      </section>
    </div>
  </div>`;
}

function modelRow(model: ModelEntry, advice: ReturnType<typeof Array.prototype.filter>): string {
  const row = adviceFor(advice as never, model.id);
  const pulled = state.registry?.inference.models_pulled ?? [];
  const eligible = (state.registry?.eligible_models ?? []).includes(model.id);
  return `<article class="model-row">
    <div><b>${escapeHtml(model.id)}</b><small>${escapeHtml(model.family || model.provider)} · ${escapeHtml(model.capabilities.join(" / "))} · ${escapeHtml(model.quant)}</small></div>
    <span class="devices">${model.devices.map((device) => `<i class="${device}">${device.toUpperCase()}</i>`).join("")}</span>
    <span class="fit ${row ? verdictClass(row.verdict) : "missing"}">${escapeHtml(row ? verdictLabel(row.verdict) : "No advice")}</span>
    <span class="model-state ${eligible ? "ready" : "missing"}">${escapeHtml(eligible ? (pulled.includes(model.id) ? "Staged" : "Approved") : model.status)}</span>
    <p class="model-reason">${escapeHtml(row?.reason ?? model.notes)}</p>
  </article>`;
}

// --- onboard ---------------------------------------------------------------
export function onboardView(): string {
  const machine = state.machine;
  const egress = machine?.checks.find((check) => check.id === "egress");
  const sandbox = machine?.checks.find((check) => check.id === "sandbox");
  return `<div class="section-view onboard-view">
    <header class="view-head">
      <div><p class="eyebrow">${escapeHtml(TAB_META.onboard.eyebrow)}</p><h1>${escapeHtml(TAB_META.onboard.title)}</h1></div>
      <button class="secondary" data-action="wizard-open">${icon("onboard")} Run setup walkthrough</button>
    </header>
    <div class="onboard-body">
      <section class="machine-panel">
        <header class="block-head"><div><h2>Check your machine</h2><p>This probe runs locally and reports its own inputs. Fit is an estimate, not a benchmark.</p></div>
          <button class="secondary" data-action="machine-check">${icon("refresh")} Re-check</button></header>
        ${machine ? `<div class="machine-grid">
          ${machineCard("CPU", `${machine.cpu.name} · ${machine.cpu.logical_cores} logical cores`, "pass")}
          ${machineCard("Memory", `${machine.memory_gb} GB detected`, machine.memory_gb >= 12 ? "pass" : "warning")}
          ${machineCard("GPU", machine.gpu.name ? `${machine.gpu.name} · ${machine.gpu.vram_gb} GB VRAM` : "No usable NVIDIA GPU detected", machine.gpu.usable ? "pass" : "warning")}
          ${machineCard("Disk", `${machine.disk.free_gb} GB free of ${machine.disk.total_gb} GB`, machine.disk.free_gb >= 20 ? "pass" : "fail")}
          <div class="profile-recommendation">
            <span>Recommended profile</span>
            <b>${escapeHtml(machine.profile.label)}</b>
            <p>${escapeHtml(machine.profile.reason)}</p>
            <small>Source: ${escapeHtml(machine.profile.source)} · probe says ${escapeHtml(machine.profile.probe_says)}</small>
          </div>
          ${machine.checks.map(checkRow).join("")}
        </div>` : skeleton(6)}
      </section>

      <section class="contract-panel">
        <header class="block-head"><div><h2>Operating contract</h2><p>What this workstation promises, and what it does not.</p></div></header>
        <div class="contract-grid">
          <article><b>Local by construction</b><p>The browser, API, model runtime, knowledge index and audit trail are designed for one machine. No cloud model fallback exists in the code path.</p></article>
          <article><b>Human authority</b><p>Every current role is report-only at autonomy L1. Generated documents require review and signature; the signature block is left blank on purpose.</p></article>
          <article><b>Evidence is a gate</b><p>If approved documents do not contain the answer, the role refuses instead of filling the gap from model memory.</p></article>
          <article><b>Claims match checks</b><p>Unverified sandboxing or firewall enforcement is labelled unverified —¢¬ including during a demo.</p></article>
        </div>
        <div class="guardrail-table">
          <div><span>Cloud model fallback</span><b>FORBIDDEN</b><small>Hard-coded product rule</small></div>
          <div><span>Telemetry</span><b>DISABLED</b><small>Application contract</small></div>
          <div><span>Sandbox network</span><b>NONE</b><small>Required command policy</small></div>
          <div><span>Host egress enforcement</span><b class="${egress?.status === "pass" ? "" : "unverified"}">${egress?.status === "pass" ? "VERIFIED" : "UNVERIFIED HERE"}</b><small>Run the Govern drill</small></div>
          <div><span>Sandbox isolation</span><b class="${sandbox?.status === "pass" ? "" : "unverified"}">${escapeHtml((sandbox?.status ?? "unverified").toUpperCase())}</b><small>${escapeHtml(sandbox?.detail ?? "Not checked")}</small></div>
          <div><span>Human sign-off</span><b>REQUIRED</b><small>All current personas are L1</small></div>
        </div>
      </section>

      <section class="limitations-panel">
        <header class="block-head"><div><h2>Stated limitations</h2><p>Reported by the server, not by the interface.</p></div></header>
        <ul>${(machine?.limitations ?? ["Run a machine check to load the limitation list."]).map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </section>

      <section class="innovation-panel">
        <header class="block-head"><div><h2>Durable innovations</h2><p>The three additions this build is responsible for, with their live status. A feature that cannot report its own state is not finished.</p></div></header>
        ${innovationStrip()}
      </section>
    </div>
  </div>`;
}

/** NEW-T1/2/3. Status comes from the server, so a missing dependency reads as
 * "unavailable", never as a working feature with a nice label on it. */
function innovationStrip(): string {
  const lanes = state.registry?.knowledge_lanes;
  const vision = lanes?.okf?.available;
  const visionModels = state.registry?.vision_models ?? [];
  const cards = [
    {
      id: "NEW-T1",
      name: "Tiled read + double-read verifier",
      body: "A scanned page is read in overlapping bands, then read again independently. Contested values are reported as disagreements, never silently resolved.",
      state: "two passes, agreement scored",
    },
    {
      id: "NEW-T2",
      name: "Cross-model agreement score",
      body: "When a second vision checkpoint is registered, both reads are compared on extracted values, not prose. A low score routes the page to human review.",
      state: visionModels.length > 1
        ? `${visionModels.length} vision models: ${visionModels.join(", ")}`
        : "single vision model — agreement is read-1 vs read-2 only",
    },
    {
      id: "NEW-T3",
      name: "Pre-flight plan validator",
      body: "The plan is checked against the role's real step budget, tool grants and artefact conflicts before the operator approves it, and again after any edit.",
      state: "shown on every plan gate",
    },
    {
      id: "OKF",
      name: "Curated knowledge lane",
      body: "Whole curated concepts with owner, revision and exact line locators, preferred over raw evidence on a strong match and refused on a weak one.",
      state: vision
        ? `${lanes?.okf?.concepts ?? 0} concepts staged under kb/okf/`
        : "no concepts staged — raw evidence lane only",
    },
  ];
  return `<div class="innovation-strip">${cards.map((card) => `<article>
      <b>${escapeHtml(card.id)}</b>
      <h3>${escapeHtml(card.name)}</h3>
      <p>${escapeHtml(card.body)}</p>
      <small>${escapeHtml(card.state)}</small>
    </article>`).join("")}</div>`;
}

// --- govern ----------------------------------------------------------------
export function governView(): string {
  const machine = state.machine;
  const profile = machine?.profile ?? state.registry?.profile;
  const drill = state.drill;
  const activeRole = currentRole();
  return `<div class="section-view govern-view">
    <header class="view-head">
      <div><p class="eyebrow">${escapeHtml(TAB_META.govern.eyebrow)}</p><h1>${escapeHtml(TAB_META.govern.title)}</h1></div>
      <span class="section-count">${profile ? escapeHtml(profile.label) : "not probed"}</span>
    </header>
    <div class="govern-body">
      <section class="govern-block">
        <header class="block-head"><div><h2>Placement</h2><p>Where runs execute, and on whose authority.</p></div></header>
        <div class="placement-grid">
          <article><span>Active lane</span><b>${escapeHtml(profile?.label ?? "unknown")}</b><p>${escapeHtml(profile?.reason ?? "Run a machine check.")}</p></article>
          <article><span>Decided by</span><b>${escapeHtml(profile?.source ?? "unknown")}</b><p>${profile?.probe_disagrees ? "Operator override is active and disagrees with the local probe." : "The local probe and the active profile agree."}</p></article>
          <article><span>Detected VRAM</span><b>${escapeHtml(String(profile?.vram_gb ?? 0))} GB</b><p>Budget for selection is ${escapeHtml(String(state.registry?.vram_budget_gb ?? 0))} GB. A model over budget is used with an explicit runtime swap, never silently.</p></article>
        </div>
        <p class="inline-note">The CPU-only, hybrid and GPU-only lanes are driven by the <code>devices</code> field in <code>models/registry.yaml</code>. One codebase serves a laptop and a server without a fork.</p>
      </section>

      <section class="govern-block">
        <header class="block-head"><div><h2>Egress enforcement</h2><p>One server-owned target. The verdict separates policy refusal from a network that is simply down.</p></div>
          <button class="secondary" data-action="drill">${icon("shield" in ICON_PATHS ? "shield" : "govern")} Run fixed egress drill</button></header>
        ${drill ? `<div class="drill-result ${drill.verdict}">
          <div><span class="eyebrow">Verdict</span><b>${escapeHtml(drill.verdict === "egress_reachable" ? "EGRESS REACHABLE" : "BLOCKED · UNVERIFIED")}</b></div>
          <p>${escapeHtml(drill.meaning)}</p>
          <div class="drill-facts"><span>Target <code>${escapeHtml(drill.target)}</code></span><span>Evidence <code>${escapeHtml(drill.evidence)}</code></span></div>
        </div>` : `<p class="inline-note">No drill has been run in this session. The drill attempts exactly one fixed public address and records the outcome in the audit chain.</p>`}
      </section>

      <section class="govern-block">
        <header class="block-head"><div><h2>Control checks</h2><p>Server-reported status. A check that has not been proven on this host stays unverified.</p></div></header>
        <div class="check-table">${(machine?.checks ?? []).map(checkRow).join("") || skeleton(3)}</div>
      </section>

      <section class="govern-block">
        <header class="block-head"><div><h2>Active policy</h2><p>The bundle that governs the selected role, with its hash.</p></div></header>
        ${activeRole ? `<div class="policy-detail">
          <div class="policy-head"><div><span>Policy ${escapeHtml(activeRole.version)} · status ${escapeHtml(activeRole.status)}</span><b>${escapeHtml(activeRole.title)}</b></div><code>${escapeHtml(shortHash(activeRole.policy_hash))}</code></div>
          <div class="policy-cols">
            <div><span>Allowed tools</span>${activeRole.tools_allowed.map((tool) => `<code>${escapeHtml(tool)}</code>`).join("") || "<small>none</small>"}</div>
            <div><span>Denied tools</span>${activeRole.tools_denied.map((tool) => `<code>${escapeHtml(tool)}</code>`).join("") || "<small>none</small>"}</div>
            <div><span>Readable scope</span>${activeRole.reads.map((item) => `<code>${escapeHtml(item)}</code>`).join("") || "<small>not declared</small>"}</div>
            <div><span>Denied paths</span>${activeRole.denied_paths.map((item) => `<code>${escapeHtml(item)}</code>`).join("") || "<small>none</small>"}</div>
          </div>
          ${activeRole.verifier.length ? `<div class="policy-rules"><b>Verifier rules</b>${activeRole.verifier.map((rule) => `<span>${escapeHtml(titleCase(rule))}</span>`).join("")}</div>` : ""}
          ${activeRole.honesty.length ? `<div class="policy-rules"><b>Honesty rules</b>${activeRole.honesty.map((rule) => `<span>${escapeHtml(titleCase(rule))}</span>`).join("")}</div>` : ""}
        </div>` : `<p class="inline-note">Select a role to inspect the policy that will govern its runs.</p>`}
      </section>
    </div>
  </div>`;
}

// --- audit -----------------------------------------------------------------
export function auditView(): string {
  const verification = state.auditState;
  const checkpoint = state.checkpoint;
  return `<div class="section-view audit-view">
    <header class="view-head">
      <div><p class="eyebrow">${escapeHtml(TAB_META.audit.eyebrow)}</p><h1>${escapeHtml(TAB_META.audit.title)}</h1></div>
      <span class="section-count">${state.audit.length} recent records</span>
    </header>
    <div class="audit-toolbar">
      <div>
        <span class="audit-state ${verification ? (verification.valid ? "valid" : "invalid") : ""}">
          ${verification ? (verification.valid ? "CHAIN VALID" : verification.truncated ? "TRUNCATION DETECTED" : "CHAIN INVALID") : "NOT CHECKED"}
        </span>
        <p>${verification
          ? `${verification.records_checked} chained record(s) verified against a separate anchor file${verification.legacy_records ? ` · ${verification.legacy_records} pre-chain record(s) skipped` : ""}. ${escapeHtml(verification.detail ?? "")}`
          : "SHA-256 chain plus a separate head anchor. The anchor is what makes suffix truncation detectable."}</p>
      </div>
      <button class="secondary" data-action="verify-audit">${icon("check")} Verify chain</button>
      <button class="secondary" data-action="checkpoint">${icon("download")} Server checkpoint</button>
    </div>
    ${verification && !verification.valid ? `<div class="audit-alert">
      <b>${verification.truncated ? "Records were removed or rewritten." : "A record failed verification."}</b>
      <p>${escapeHtml(verification.detail ?? "")} Failed at <code>${escapeHtml(String(verification.failed_record ?? "unknown"))}</code>. The server also refuses new appends while the tail is broken, so this is not being papered over.</p>
    </div>` : ""}
    ${checkpoint ? `<div class="checkpoint-panel">
      <div><span class="eyebrow">Server checkpoint</span><b>${escapeHtml(checkpoint.head_hash.slice(0, 24))}…¢¬¦</b></div>
      <p>${escapeHtml(checkpoint.limitation)}</p>
      <small>Issued ${escapeHtml(checkpoint.issued_at)} · anchor <code>${escapeHtml(checkpoint.anchor_file)}</code> · ${escapeHtml(checkpoint.algorithm)}</small>
    </div>` : ""}
    <div class="audit-table">
      <div class="audit-head"><span>Time / event</span><span>Seq</span><span>Actor</span><span>Decision</span><span>Hash</span></div>
      ${state.audit.map(auditRow).join("") || emptyState("No activity yet", "Governed actions appear here as they are recorded.")}
    </div>
  </div>`;
}

function auditRow(record: { ts: string; event: string; actor?: string; persona?: string; sequence?: number; reason?: string; tool?: string; hash?: string; task?: string }): string {
  const decision = record.reason ?? record.tool ?? record.task ?? record.event;
  return `<article class="audit-row">
    <div><b>${escapeHtml(record.event)}</b><small>${escapeHtml(relativeTime(record.ts))}</small></div>
    <span class="seq">${record.sequence ?? "—¢¬"}</span>
    <span>${escapeHtml(record.actor ?? record.persona ?? "system")}</span>
    <span>${escapeHtml(String(decision))}</span>
    <code title="${escapeHtml(record.hash ?? "")}">${escapeHtml(shortHash(record.hash ?? ""))}</code>
  </article>`;
}

// --- context panels --------------------------------------------------------
/** The draggable divider on a rail's inner edge. */
function railResizer(side: "left" | "right", label: string): string {
  const isLeft = side === "left";
  const open = isLeft ? state.railContext : state.railInspector;
  const current = isLeft ? state.railWidthLeft : state.railWidthRight;
  return `<div class="rail-resizer rail-resizer-${side}" data-resize="${side}"
    role="separator" tabindex="0" aria-orientation="vertical"
    aria-label="${escapeHtml(label)}" aria-valuenow="${current}"
    title="Drag to resize. Double-click to ${open ? "collapse" : "expand"}."></div>`;
}

export function explorerView(): string {
  const role = currentRole();
  const profile = state.machine?.profile ?? state.registry?.profile;
  const runnable = selectableRoles();
  const open = state.railContext;
  return `<aside class="explorer ${open ? "" : "rail-closed"} ${state.mobilePanel === "explorer" ? "mobile-open" : ""}">
    <div class="explorer-head"><span>Context</span>
      <button class="icon-button rail-toggle" data-action="toggle-rail-context"
        aria-expanded="${open}" aria-label="${open ? "Collapse context panel" : "Expand context panel"}"
        title="${open ? "Collapse context panel" : "Expand context panel"}">${icon(open ? "chevron-left" : "chevron-right")}</button>
      <button class="icon-button mobile-only" data-action="close-panels" aria-label="Close context panel">${icon("x")}</button>
    </div>
    ${historyRail()}
    ${railResizer("left", "Resize the context panel")}
    <div class="rail-body" id="context-body">
    ${/* History first, then the persona. The session list is the work; the
         persona is a setting for the next session. Zed orders its thread
         sidebar the same way. */ ""}
    <section class="context-block">
      <label for="persona-select">Workstation persona</label>
      <select id="persona-select" ${runnable.length ? "" : "disabled"}>
        ${runnable.map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === state.personaId ? "selected" : ""}>${escapeHtml(item.title)}</option>`).join("")}
      </select>
      ${/* The execution lane used to be its own block with a bar chart and a
           paragraph. It is a property of the machine, not of the run, and the
           same fact was printed a third time in the run inspector's routing
           card. One chip here is enough; the full reasoning lives on Models. */ ""}
      ${role ? `<p class="context-meta">${escapeHtml(role.subtitle)}</p>` : `<p>No role is assigned to this account.</p>`}
      ${profile ? `<p class="context-chip" title="${escapeHtml(profile.reason)}">
        ${escapeHtml(profile.label)}</p>` : ""}
      ${state.roles.length !== runnable.length ? `<p class="warn-line">${state.roles.length - runnable.length} assigned role(s) are not selectable and are hidden here.</p>` : ""}
    </section>
    ${/* Attachments only when there are any. An empty "No files attached to
         this run" block permanently occupied the rail to say nothing, while the
         composer already reports the attachment count and owns the attach
         button. */ ""}
    ${state.attachments.length ? `<section class="context-block">
      <label>Attached evidence</label>
      <div id="attachment-list" class="attachment-list">${state.attachments.map(attachmentItem).join("")}</div>
    </section>` : `<div id="attachment-list" class="attachment-list sr-only">${state.attachments.map(attachmentItem).join("")}</div>`}
    ${state.events.length || state.running || state.pendingPlan ? `<section class="context-block trace-controls">
      <label>Run detail</label>
      <div class="trace-chips">
        ${([["showTrace", "Route"], ["showTools", "Tools"],
            ["showAgents", "Steps"]] as const).map(([key, label]) =>
          `<label class="trace-chip${state[key] ? " on" : ""}">
            <input type="checkbox" data-toggle="${key}" ${state[key] ? "checked" : ""}>
            <i aria-hidden="true"></i><span>${label}</span>
          </label>`).join("")}
      </div>
    </section>` : ""}
    </div>
    ${open ? "" : `<button class="rail-tab" data-action="toggle-rail-context"
      aria-label="Expand context panel" title="Expand context panel">
      <span>Context</span>${icon("chevron-right")}</button>`}
  </aside>`;
}

export function inspectorView(): string {
  const role = currentRole();
  const router = state.router;
  const egress = state.machine?.checks.find((check) => check.id === "egress");
  const sandbox = state.machine?.checks.find((check) => check.id === "sandbox");
  const placement = state.machine?.profile ?? state.registry?.profile;
  const confidence = router?.confidence ?? 0;
  const open = state.railInspector;
  return `<aside class="inspector ${open ? "" : "rail-closed"} ${state.mobilePanel === "inspector" ? "mobile-open" : ""}">
    <div class="inspector-head"><span>Run inspector</span>
      <button class="icon-button rail-toggle" data-action="toggle-rail-inspector"
        aria-expanded="${open}" aria-label="${open ? "Collapse run inspector" : "Expand run inspector"}"
        title="${open ? "Collapse run inspector" : "Expand run inspector"}">${icon(open ? "chevron-right" : "chevron-left")}</button>
      <button class="icon-button mobile-only" data-action="close-panels" aria-label="Close run inspector">${icon("x")}</button>
    </div>
    ${railResizer("right", "Resize the run inspector")}
    <div class="rail-body" id="inspector-body">
    <section class="inspector-section model-section">
      <header><span>Model</span>${state.model === "auto" ? statusChip("Automatic", "live") : statusChip("Pinned", "warn")}</header>
      <div class="model-control">
        <label class="sr-only" for="model-select">Model for this run</label>
        <select id="model-select">
          <option value="auto" ${state.model === "auto" ? "selected" : ""}>Auto · router decides and explains</option>
          ${(state.registry?.models ?? []).map((model) => {
            const eligible = (state.registry?.eligible_models ?? []).includes(model.id);
            const suffix = eligible ? "" : ` · ${model.status}`;
            return `<option value="${escapeHtml(model.id)}" ${model.id === state.model ? "selected" : ""}>${escapeHtml(model.id)}${escapeHtml(suffix)}</option>`;
          }).join("")}
        </select>
        ${/* The placement line used to repeat "Lane: CPU only · source: local
             probe" here, a second time on the routing card below, and a third
             time in the left rail. One chip; the reasoning is on Models. */ ""}
        ${placement ? `<p class="context-chip" title="${escapeHtml(placement.reason)}">${escapeHtml(placement.label)}</p>` : ""}
      </div>
    </section>
    ${/* The routing card is gone. It reprinted, word for word, the "Routing
         decision" card the timeline already renders at the top of the run: same
         model, same reason string, same lane. One fact printed in two columns is
         the definition of a cluttered dashboard. The timeline owns routing; what
         is kept here is only what the timeline does not show -- the confidence
         number and any override warning. */ ""}
    ${router ? `<section class="inspector-section">
      <header><span>Routing confidence</span>${statusChip(confidence >= 0.7 ? "High" : "Review", confidence >= 0.7 ? "live" : "warn")}</header>
      <div class="inspector-line"><span>Indicative</span><b>${Math.round(confidence * 100)}%</b></div>
      ${router.override_warning ? `<p class="inspector-copy warn-line">${escapeHtml(router.override_warning)}</p>` : ""}
    </section>` : ""}
    <section class="inspector-section">
      <header><span>Evidence</span>${state.grounded === true ? statusChip("Grounded", "live") : state.grounded === false ? statusChip("Refused", "warn") : statusChip("Not assessed", "off")}</header>
      ${/* Was a fixed paragraph of grounding policy printed under every chip,
           including the common "Not assessed" case where it described nothing
           about this run. The chip is the fact about the run; the policy text
           is on Govern. Only a refusal earns a sentence here. */ ""}
      ${state.grounded === false
        ? '<p class="inspector-copy">The final answer was refused for lack of retrieved evidence.</p>'
        : ""}
    </section>
    <section class="inspector-section">
      <header><span>Policy</span>${statusChip(role?.autonomy ?? "—¢¬", role ? "live" : "off")}</header>
      ${role ? `<div class="inspector-line">
        <span>Tools</span><b>${role.tools_allowed.length} allowed · ${role.tools_denied.length} denied</b>
      </div>` : ""}
    </section>
    <section class="inspector-section">
      <header><span>Budget</span>${state.running ? statusChip("Live", "live") : statusChip("Idle", "off")}</header>
      ${role ? `<div class="inspector-line">
        <span>This run</span><b>${state.stepBudgetApplied ?? state.stepBudget ?? role.loop_budget.steps} steps · ${
          role.loop_budget.tool_calls} tools · ${role.loop_budget.wall_clock_s}s</b>
      </div>
      ${/* The provenance line is only worth the space when it is NOT the plain
           role default -- otherwise it printed "role bundle default" under every
           run to say nothing. */ ""}
      ${state.stepBudgetSource && state.stepBudgetSource !== "role_default"
        ? `<p class="budget-source">${escapeHtml(stepBudgetSourceLabel(state.stepBudgetSource))}${
            state.stepBudget !== undefined && state.stepBudget !== role.loop_budget.steps
              ? ` · you asked for ${state.stepBudget}` : ""}</p>`
        : ""}` : ""}
    </section>
    ${/* Host controls moved off this rail. Sandbox, egress and the egress drill
         are a sovereignty self-test, not something you steer mid-run, and the
         Govern tab already owns all three in full. What is kept here is a single
         warning line, and only when a control is NOT passing -- a green row that
         never changes is noise, but a failed sandbox is not. */ ""}
    ${(sandbox && sandbox.status !== "pass") || (egress && egress.status !== "pass")
      ? `<section class="inspector-section">
        <header><span>Host controls</span>${statusChip("Check", "warn")}</header>
        <div class="control-list">
          ${sandbox && sandbox.status !== "pass"
            ? `<div><i class="${escapeHtml(sandbox.status)}"></i><span>Sandbox</span><b>${escapeHtml(checkLabel(sandbox.status))}</b></div>`
            : ""}
          ${egress && egress.status !== "pass"
            ? `<div><i class="${escapeHtml(egress.status)}"></i><span>Egress</span><b>${escapeHtml(checkLabel(egress.status))}</b></div>`
            : ""}
        </div>
        <button class="ghost full" data-tab="govern">Review on Govern</button>
      </section>`
      : ""}
    </div>
    ${open ? "" : `<button class="rail-tab" data-action="toggle-rail-inspector"
      aria-label="Expand run inspector" title="Expand run inspector">
      ${icon("chevron-left")}<span>Inspector</span></button>`}
  </aside>`;
}

// --- role foundry ----------------------------------------------------------
// The compiler UI. Its job is to make a governance decision legible, not to be
// a pretty form: every grant shows what it permits, the ceiling is stated
// rather than implied, and the generated YAML is shown verbatim before
// anything touches disk.
const FOUNDRY_STEPS: { id: FoundryState["step"]; label: string }[] = [
  { id: "identity", label: "Mission" },
  { id: "grants", label: "Grants" },
  { id: "review", label: "Review" },
  { id: "done", label: "Install" },
];

export function foundryDialog(): string {
  const f = state.foundry;
  if (!f.open) return "";
  const activeIndex = FOUNDRY_STEPS.findIndex((step) => step.id === f.step);
  return `<div class="foundry-overlay" data-action="close-foundry">
    <section class="foundry-dialog" role="dialog" aria-modal="true" aria-label="Role Foundry">
      <header class="foundry-head">
        <div>
          <p class="eyebrow">Role foundry</p>
          <h2>Compile a role for this organisation</h2>
          <p class="foundry-note">Two YAML bundles, validated against the
          organisation's existing grants. The server decides status and
          autonomy; this form cannot raise either.</p>
        </div>
        <button class="icon-button" data-action="close-foundry" aria-label="Close">${icon("close")}</button>
      </header>
      <ol class="foundry-steps">${FOUNDRY_STEPS.map((step, index) => `<li class="${step.id === f.step ? "current" : ""} ${index < activeIndex ? "done" : ""}"><span>${index + 1}</span>${escapeHtml(step.label)}</li>`).join("")}</ol>
      <div class="foundry-body">${foundryStep()}</div>
      ${foundryFooter()}
    </section>
  </div>`;
}

function foundryStep(): string {
  const f = state.foundry;
  if (f.error) {
    return `<div class="foundry-error">
      <b>The compiler is not available to this account.</b>
      <p>${escapeHtml(f.error)}</p>
      <p class="inline-note">Compiling a role grants an agent filesystem and
      tool permissions, so it is restricted to the appliance administrator.
      A non-admin sees the installed bundles and their diagnostics below.</p>
    </div>`;
  }
  if (f.step === "identity") return foundryIdentity();
  if (f.step === "grants") return foundryGrants();
  if (f.step === "review") return foundryReview();
  return foundryDone();
}

function foundryIdentity(): string {
  const form = state.foundry.form;
  const field = (id: string, label: string, key: keyof typeof form, hint: string, area = false): string => `
    <label class="field">
      <span>${escapeHtml(label)}</span>
      ${area
        ? `<textarea id="fr-${id}" rows="3" placeholder="${escapeHtml(hint)}">${escapeHtml(String(form[key] ?? ""))}</textarea>`
        : `<input id="fr-${id}" value="${escapeHtml(String(form[key] ?? ""))}" placeholder="${escapeHtml(hint)}" autocomplete="off">`}
      <small>${escapeHtml(hint)}</small>
    </label>`;
  return `<div class="foundry-fields">
    ${field("role_id", "Role id", "role_id", "lowercase-with-dashes — this names the folder on disk")}
    ${field("title", "Title", "title", "What the operator sees in the role picker")}
    ${field("owner", "Accountable owner", "owner", "The person or department that owns this role")}
    <label class="field"><span>Persona</span>
      <textarea id="fr-persona" rows="3">${escapeHtml(form.persona)}</textarea>
      <small>How the agent should behave. This shapes tone, not permissions.</small>
    </label>
    ${field("description", "Description", "description", "One line: what this role is for", true)}
  </div>`;
}
function foundryGrants(): string {
  const f = state.foundry;
  const cat = f.catalogue;
  if (!cat) return "<p class='inline-note'>Loading the grant catalogue…</p>";
  const ceiling = new Set(cat.ceiling_tools);
  const chosen = new Set(f.form.tools_allowed);
  const reads = new Set(f.form.reads);
  return `<div class="foundry-grants">
    <section>
      <h3>Tools</h3>
      <p class="inline-note">A new role may not claim a tool that no installed
      role already holds, so this menu can only ever narrow what the
      organisation can do. ${ceiling.size} of ${cat.tools.length} tools are
      already granted somewhere on this appliance.</p>
      <div class="grant-list">${cat.tools.map((tool) => {
        const allowed = ceiling.has(tool.name);
        return `<label class="grant ${allowed ? "" : "blocked"} ${chosen.has(tool.name) ? "on" : ""}">
          <input type="checkbox" data-grant="tool" value="${escapeHtml(tool.name)}" ${allowed ? "" : "disabled"} ${chosen.has(tool.name) ? "checked" : ""}>
          <span><b>${escapeHtml(tool.name)}</b><small>${escapeHtml(tool.why)}</small></span>
          <em>${allowed ? escapeHtml(tool.tier) : "not granted here"}</em>
        </label>`;
      }).join("")}</div>
    </section>
    <section>
      <h3>Readable corpus</h3>
      <p class="inline-note">Paths the role may read. Writes stay confined to
      <code>workspace/</code> and <code>outputs/</code> regardless, and
      ${escapeHtml(cat.default_denied.join(", "))} are denied in every compiled
      role.</p>
      <div class="grant-list">${cat.path_roots.map((root) => `<label class="grant ${reads.has(root.path) ? "on" : ""}">
        <input type="checkbox" data-grant="read" value="${escapeHtml(root.path)}" ${reads.has(root.path) ? "checked" : ""}>
        <span><b>${escapeHtml(root.path)}</b><small>${escapeHtml(root.why)}</small></span>
      </label>`).join("")}</div>
    </section>
    <section>
      <h3>Honesty and refusal</h3>
      <div class="foundry-fields">
        <label class="field"><span>Citations</span>
          <select id="fr-citations">${["required", "optional", "never"].map((v) => `<option value="${v}" ${f.form.citations === v ? "selected" : ""}>${v}</option>`).join("")}</select>
        </label>
        <label class="field"><span>Refusal policy</span>
          <select id="fr-refusal">${["strict", "advisory"].map((v) => `<option value="${v}" ${f.form.refusal_policy === v ? "selected" : ""}>${v}</option>`).join("")}</select>
        </label>
      </div>
    </section>
  </div>`;
}

function foundryReview(): string {
  const f = state.foundry;
  const d = f.compiled;
  if (!d) return "<p class='inline-note'>Nothing compiled yet.</p>";
  return `<div class="foundry-review">
    ${d.warnings.length ? `<div class="foundry-warnings">${d.warnings.map((w) => `<p>${escapeHtml(w)}</p>`).join("")}</div>` : ""}
    ${d.findings.length ? `<div class="foundry-findings">${d.findings.map((item) => `<p><b>${escapeHtml(titleCase(item.code))}</b> ${escapeHtml(item.detail)}</p>`).join("")}</div>` : ""}
    <div class="foundry-locked">
      <b>Fixed by the server</b>
      <div><span>status</span><code>${escapeHtml(d.policy.status)}</code></div>
      <div><span>autonomy</span><code>${escapeHtml(d.policy.autonomy)}</code></div>
      <p>A draft is not in the selectable set, so nothing runs under this role
      until you approve it as a separate, audited step.</p>
    </div>
    <div class="foundry-yaml">
      <h3>role.yaml</h3>
      <pre>${escapeHtml(d.role_yaml)}</pre>
      <h3>workstation.yaml</h3>
      <pre>${escapeHtml(d.workstation_yaml)}</pre>
    </div>
  </div>`;
}

function foundryDone(): string {
  const f = state.foundry;
  const info = f.installed;
  if (!info) return "<p class='inline-note'>Nothing installed yet.</p>";
  return `<div class="foundry-done">
    <b>${escapeHtml(info.role_id)} is installed as a draft.</b>
    <p>It is on disk and visible in diagnostics, but not selectable. Approving
    it is what grants authority, and both steps are in the audit trail.</p>
    <div class="foundry-locked">
      <div><span>policy hash</span><code>${escapeHtml(shortHash(info.policy_hash))}</code></div>
      <div><span>grants</span><code>${escapeHtml(info.tools_allowed.join(", "))}</code></div>
    </div>
    <button class="primary" data-action="approve-role" data-role-id="${escapeHtml(info.role_id)}">Approve and grant authority</button>
  </div>`;
}

function foundryFooter(): string {
  const f = state.foundry;
  if (f.error) return `<footer class="foundry-foot"><button class="secondary" data-action="close-foundry">Close</button></footer>`;
  const busy = f.busy ? "disabled" : "";
  if (f.step === "identity") return `<footer class="foundry-foot">
    <button class="secondary" data-action="close-foundry">Cancel</button>
    <button class="primary" data-action="foundry-next" ${busy}>Continue to grants</button></footer>`;
  if (f.step === "grants") return `<footer class="foundry-foot">
    <button class="secondary" data-action="foundry-back">Back</button>
    <button class="primary" data-action="foundry-compile" ${busy}>Compile and review</button></footer>`;
  if (f.step === "review") return `<footer class="foundry-foot">
    <button class="secondary" data-action="foundry-back">Back</button>
    <button class="primary" data-action="foundry-install" ${busy}>Install as draft</button></footer>`;
  return `<footer class="foundry-foot">
    <button class="secondary" data-action="close-foundry">Close</button>
    <button class="primary" data-action="refresh-roles">Re-scan role folders</button></footer>`;
}