/**
 * The role compiler's working state.
 *
 * `compiled` is kept separate from `submitted` because the review step must
 * show the YAML the server actually produced. Re-rendering the form's inputs
 * would show what the operator *asked* for, which is not the same thing and
 * has been the source of overclaiming in this UI before.
 */
export type FoundryState = {
  open: boolean;
  /** The admin-gated catalogue. Undefined until an admin opens the compiler. */
  catalogue: FoundryCatalogue | undefined;
  /** Catalogue load refused, usually because the viewer is not an admin. */
  error: string | undefined;
  busy: boolean;
  step: "identity" | "grants" | "review" | "done";
  form: RoleDraft;
  compiled: FoundryDraft | undefined;
  installed: InstalledRole | undefined;
  error_field: string | undefined;
};

export const emptyFoundryForm = (): RoleDraft => ({
  role_id: "",
  title: "",
  subtitle: "",
  persona: "",
  owner: "",
  description: "",
  tools_allowed: [],
  tools_denied: [],
  reads: [],
  denied: [],
  prefer: ["general"],
  honesty: ["never_guess"],
  panels: ["my_tasks", "recent_artifacts"],
  artifacts: [],
  citations: "required",
  refusal_policy: "strict",
});

/** A stored number, or a fallback when it is absent or nonsense. */
const numberOr = (raw: string | null, fallback: number): number => {
  const parsed = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

// A function declaration, not an arrow const: `state` below initialises with
// this, and a `const` arrow is in the temporal dead zone at that point.
export function emptyFoundry(): FoundryState {
  return {
    open: false, catalogue: undefined, error: undefined, busy: false,
    step: "identity", form: emptyFoundryForm(), compiled: undefined,
    installed: undefined, error_field: undefined,
  };
}

import type {
  ActivityRecord, Artifact, Attachment, AuditCheckpoint, AuditRecord, AuditVerification,
  ConversationMessage, ConversationSummary, DrillResult, FoundryCatalogue, FoundryDraft,
  HardwareScan, InstalledRole, InstallRow,
  LaneRecommendation, OutputFolder, Preflight, Registry, Role, RoleDraft,
  RoleDiagnostic, RunEvent, ScoredModel, SessionRun, SystemStatus, User,
} from "./types";

/**
 * One line of the scan console. The wizard renders these verbatim as they
 * stream in, which is the whole reason the scan is a stream: an operator
 * watching "probing accelerators" appear knows the tool is working, and a step
 * that never arrives is itself the finding.
 */
export type ScanLine = {
  id: number;
  kind: "step" | "run" | "ok" | "warn" | "bad" | "note";
  text: string;
};

export type ScanState = {
  running: boolean;
  lines: ScanLine[];
  hardware: HardwareScan | undefined;
  lanes: Record<string, LaneRecommendation>;
  rows: ScoredModel[];
  weights: Record<string, number>;
  install: InstallRow[];
  limitations: string[];
  error: string | undefined;
};

export const emptyScan = (): ScanState => ({
  running: false, lines: [], hardware: undefined, lanes: {}, rows: [],
  weights: {}, install: [], limitations: [], error: undefined,
});

export type Tab = "work" | "history" | "files" | "tasks" | "roles" | "models" | "onboard" | "govern" | "audit";
export type AuthMode = "loading" | "setup" | "login" | "ready";
export type WizardStep = 0 | 1 | 2 | 3 | 4;

export type PendingPlan = {
  run_id: string;
  steps: string[];
  gate: string;
  task_class: string;
  model: string;
  allow_step_editing: boolean;
  budget: { steps: number; tool_calls: number; wall_clock_s: number;
            /** The role bundle's own ceiling, so a clamped value is visible. */
            role_ceiling_steps?: number;
            /** Where the applied number came from: role_default | operator | clamped_*. */
            step_budget_source?: string };
  preflight?: Preflight;
  note: string;
};

export type Notice = { tone: "info" | "warn" | "bad"; text: string; next?: string | null };

export type UiState = {
  auth: AuthMode;
  /**
   * Whether this host still has no administrator. The server decides this at
   * boot; the browser must not offer to create one when the answer is already
   * no, because that form can then only ever return 409.
   */
  setupRequired: boolean;
  user: User | undefined;
  tab: Tab;
  wizard: boolean;
  wizardStep: WizardStep;
  personaId: string | undefined;
  model: string;
  attachments: Attachment[];
  running: boolean;
  runId: string | undefined;
  router: Extract<RunEvent, { type: "router" }> | undefined;
  events: RunEvent[];
  pendingPlan: PendingPlan | undefined;
  planNote: string;
  answer: string | undefined;
  grounded: boolean | undefined;
  roles: Role[];
  roleDiagnostics: RoleDiagnostic[];
  rolesDir: string;
  registry: Registry | undefined;
  machine: SystemStatus | undefined;
  artifacts: Artifact[];
  activity: ActivityRecord[];
  audit: AuditRecord[];
  auditState: AuditVerification | undefined;
  checkpoint: AuditCheckpoint | undefined;
  drill: DrillResult | undefined;
  showTrace: boolean;
  showTools: boolean;
  showAgents: boolean;
  /**
   * Set once the operator answers the provisioning step. `override` means the
   * recommendation was deliberately bypassed, which is recorded in the audit
   * trail rather than treated as agreement.
   */
  provision: "accepted" | "override" | undefined;
  scan: ScanState;
  foundry: FoundryState;
  mobilePanel: "explorer" | "inspector" | null;
  /**
   * Desktop rail collapse. Separate from `mobilePanel` because the two solve
   * different problems: `mobilePanel` is an off-canvas overlay for a screen too
   * narrow to show three columns, while these are a deliberate space trade on a
   * wide screen where the operator wants the stage and the inspector to grow.
   * The stage is the thing being worked in; a run inspector the width of a
   * phone is not a useful default, but neither is a context panel pinned open
   * on a 2560px monitor. Both collapse to a tab and stay reachable.
   */
  railContext: boolean;
  railInspector: boolean;
  /**
   * Rail widths in px, applied as the `--rail-l` / `--rail-r` custom properties
   * that the workspace grid is driven by.
   *
   * Held in state rather than read back off the DOM so a drag can start from a
   * known width even when the rail is collapsed, and so a re-render (which
   * replaces the whole subtree) does not silently reset what the operator set.
   */
  railWidthLeft: number;
  railWidthRight: number;
  notice: Notice | undefined;
  loadError: string | undefined;
  /** Open conversation id, or undefined for a fresh run. */
  conversationId: string | undefined;
  /**
   * Which stored record is open for READING, if any.
   *
   * Deliberately separate from `conversationId`. Opening an old record must not
   * make the next run append to it: a run that lands in someone else's transcript
   * is a corrupted audit record, and the operator did not ask for it. Reading a
   * record sets this; only `ensureConversation` on a fresh run sets the other.
   */
  replayId: string | undefined;
  /**
   * The full run a reopened session restored, when it has one.
   *
   * Zed and Cline both restore the entire conversation on reopen, not just its
   * text. This is the local copy the timeline re-renders from, so clicking a
   * past session returns you to that session rather than to a bare transcript.
   */
  sessionRun: SessionRun | undefined;
  /** True while a session is open for reading, so the UI can say so plainly. */
  sessionOpen: boolean;
  conversations: ConversationSummary[];
  /** The reopened transcript, shown above the composer. Read-only: history is
   *  evidence of what ran, not context to replay into a new prompt. */
  replay: { title: string; persona: string; messages: ConversationMessage[] } | undefined;
  /**
   * Step budget for the next run, and where it came from.
   *
   * `undefined` means "use the role bundle's ceiling", which is the role's own
   * recommendation and the safe default. A number is a manual override that the
   * server clamps to the role ceiling, so this can only ever lower the budget.
   */
  stepBudget: number | undefined;
  /** Set once the server tells us what it actually applied, for honest display. */
  stepBudgetApplied: number | undefined;
  stepBudgetSource: string | undefined;
  /** Destination folder under workspace/outputs, chosen before a run. */
  outputFolder: string;
  outputFolders: OutputFolder[];
  newFolderName: string;
  folderBusy: boolean;
  /** Free-text filter for the History page. Empty means "no filter". */
  historyQuery: string;
};

export const state: UiState = {
  auth: "loading", setupRequired: false,
  tab: "work", wizard: false, wizardStep: 0,
  personaId: undefined, model: "auto", attachments: [], running: false,
  events: [], roles: [], roleDiagnostics: [], rolesDir: "roles",
  artifacts: [], activity: [], audit: [], runId: undefined,
  showTrace: true, showTools: true, showAgents: true,
  provision: undefined,
  mobilePanel: null, planNote: "",
  railContext: sessionStorage.getItem("karkhana_rail_l") !== "0",
  railInspector: sessionStorage.getItem("karkhana_rail_r") !== "0",
  railWidthLeft: numberOr(localStorage.getItem("karkhana_w_l"), 236),
  railWidthRight: numberOr(localStorage.getItem("karkhana_w_r"), 292),
  user: undefined, router: undefined, answer: undefined, grounded: undefined,
  registry: undefined, machine: undefined, auditState: undefined, checkpoint: undefined,
  drill: undefined, pendingPlan: undefined, notice: undefined, loadError: undefined,
  scan: emptyScan(),
  foundry: emptyFoundry(),
  conversationId: undefined,
  replayId: undefined,
  sessionRun: undefined,
  sessionOpen: false,
  conversations: [],
  replay: undefined,
  stepBudget: undefined,
  stepBudgetApplied: undefined,
  stepBudgetSource: undefined,
  outputFolder: "",
  outputFolders: [],
  newFolderName: "",
  folderBusy: false,
  historyQuery: "",
};

export const TAB_META: Record<Tab, { label: string; eyebrow: string; title: string; blurb: string }> = {
  work: { label: "Work", eyebrow: "Active workstation", title: "Workbench",
          blurb: "Run a governed task against the approved local corpus." },
  history: { label: "History", eyebrow: "Past sessions", title: "History",
             blurb: "Every session on this host, with the run it produced." },
  files: { label: "Files", eyebrow: "Deliverables and inputs", title: "Files",
           blurb: "Every file a run produced, plus the evidence you staged for it." },
  tasks: { label: "Tasks", eyebrow: "Role panels", title: "Tasks and evidence",
           blurb: "What this role has done recently, read back out of the audit trail." },
  roles: { label: "Roles", eyebrow: "Role foundry", title: "Persona policies",
           blurb: "Each role is a versioned server policy, loaded from disk at request time." },
  models: { label: "Models", eyebrow: "Local model pool", title: "Model lifecycle",
            blurb: "What this host can actually run, and why the router chose it." },
  onboard: { label: "Onboard", eyebrow: "Setup and validation", title: "Onboarding",
             blurb: "Machine fit, workstation policy, model pool and the honesty contract." },
  govern: { label: "Govern", eyebrow: "Sovereignty controls", title: "Governance",
            blurb: "Placement, egress enforcement, sandbox isolation and what is still unproven." },
  audit: { label: "Audit", eyebrow: "Tamper-evident activity", title: "Evidence ledger",
           blurb: "SHA-256 chained records, verified locally against a separate anchor." },
};

export const currentRole = (): Role | undefined =>
  state.roles.find((role) => role.id === state.personaId);

export const selectableRoles = (): Role[] =>
  state.roles.filter((role) => role.selectable !== false);

/** Reset everything that belongs to one run, keeping the role and model choice. */
export const resetRun = (): void => {
  state.events = [];
  state.router = undefined;
  state.answer = undefined;
  state.grounded = undefined;
  state.runId = undefined;
  state.pendingPlan = undefined;
  state.planNote = "";
};

export const setNotice = (notice: Notice | undefined): void => { state.notice = notice; };
