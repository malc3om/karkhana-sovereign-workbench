export type User = {
  user_id: string;
  username: string;
  display_name: string;
  organisation: string;
  system_role: "admin" | "member";
  personas: string[];
  csrf_token?: string;
};

export type AuthStatus = {
  setup_required: boolean;
  authenticated: boolean;
  user?: User;
  csrf_token?: string;
};

export type QuickTask = { label: string; prompt: string };

export type Role = {
  id: string;
  version: string;
  status: string;
  /** Server-side verdict on whether this role may be started at all. */
  selectable: boolean;
  owner: string;
  description: string;
  title: string;
  subtitle: string;
  persona: string;
  icon: string;
  tools_allowed: string[];
  tools_denied: string[];
  reads: string[];
  denied_paths: string[];
  citations: "required" | "optional" | string;
  refusal_policy: string;
  autonomy: string;
  honesty: string[];
  verifier: string[];
  output_template: string;
  escalation: string;
  evals: string;
  loop_budget: { steps: number; tool_calls: number; wall_clock_s: number };
  quick_tasks: QuickTask[];
  panels: string[];
  artifacts: string[];
  upload_hint: string;
  upload_accept: string[];
  todo: { default_view: string; can_assign: boolean };
  plan_gate: { require_plan_approval: "always" | "writes_only" | "never"; allow_step_editing: boolean };
  policy_hash: string;
  warnings: string[];
};

export type RoleDiagnostic = {
  id: string;
  loaded: boolean;
  error?: string;
  status?: string;
  selectable?: boolean;
  version?: string;
  title?: string;
  policy_hash?: string;
  warnings?: string[];
};

export type Me = {
  user: User;
  roles: Role[];
  unavailable_personas: string[];
  csrf_token: string | null;
};

export type ModelEntry = {
  id: string;
  provider: string;
  capabilities: string[];
  rank: number;
  vram_gb: number;
  quant: string;
  enabled: boolean;
  notes: string;
  status: "approved" | "pending" | "retired";
  license: string;
  digest: string;
  family: string;
  context: number;
  devices: Array<"gpu" | "cpu">;
};

export type ModelAdvice = {
  id: string;
  verdict: "recommended" | "fits_with_swap" | "will_not_fit" | "wrong_device" | "not_approved";
  devices: string[];
  vram_gb: number;
  license: string;
  reason: string;
};

export type ExecutionProfile = {
  profile: "cpu" | "hybrid" | "gpu";
  label: string;
  reason: string;
  source: string;
  probe_says: "cpu" | "hybrid" | "gpu";
  probe_disagrees: boolean;
  vram_gb: number;
  gpu_usable: boolean;
};

export type Registry = {
  models: ModelEntry[];
  eligible_models: string[];
  lifecycle: { approved: string[]; pending: string[]; retired: string[]; disabled: string[] };
  vram_budget_gb: number;
  profile: ExecutionProfile;
  model_advice: ModelAdvice[];
  inference: { ok: boolean; models_pulled?: string[]; error?: string };
  decision_engines: { laya: string; needle: string; authority: string };
  /** Retrieval lanes the server actually has, so the UI never claims a lane
   * that is not staged on this host. */
  knowledge_lanes: {
    okf: { available: boolean; concepts: number; index_md: boolean; root: string; citation_unit: string };
    kb: { available: boolean; documents: number; citation_unit: string };
    strong_match_threshold: number;
  };
  /** Approved vision checkpoints, for the cross-model agreement status. */
  vision_models: string[];
  note: string;
};

export type Check = {
  id: string;
  label: string;
  status: "pass" | "warning" | "fail" | "unverified" | "partial";
  detail: string;
  fix?: string | null;
};

/* --- hardware scan ---------------------------------------------------------
 * The scan reports the inputs behind every fit judgement rather than a single
 * opaque "fits: yes". `basis` strings are generated server-side and are meant
 * to be read verbatim: they are what an auditor screenshots into a PSU
 * evidence pack, so a number without its derivation is treated as a defect.
 */
export type ScanDimension = { score: number; basis: string };

export type ScoredModel = {
  id: string;
  verdict: "recommended" | "fits_with_swap" | "will_not_fit" | "wrong_device" | "not_approved";
  overall: number;
  weights: Record<string, number>;
  scores: Record<string, number>;
  memory: { weights_gb: number; kv_cache_gb: number; required_gb: number;
            vram_free_gb: number; vram_total_gb: number; ram_free_gb: number;
            ram_total_gb: number; lane: string; basis: string };
  speed: { tok_s: number | null; score: number; basis: string };
  quality: { tier: string; score: number; rank: number; basis: string };
  /** `tokens` is the server's literal `unavailable` string when the registry
   *  states no context length for the model — the scan says so rather than
   *  inventing a number, and the console renders that as a dash. */
  context: { tokens: number | string; assumed_tokens?: number; fits: boolean | null; basis: string };
  license: string;
  devices: string[];
  vram_gb: number;
  /** Registry metadata copied onto the scored row so the console can show the
   *  quantisation and the capability lane without a second lookup. */
  capabilities: string[];
  quant: string;
  pulled: boolean;
  missing_reason: string | null;
};

export type HardwareScan = {
  detected_at: string;
  host: { platform: string; release: string; machine: string; python: string; node: string };
  network_access: string;
  cpu: { name: string; physical_cores: number; logical_cores: number;
         flags?: Record<string, boolean>; source?: string };
  memory: { total_gb: number; available_gb: number; total_source?: string; available_source?: string };
  gpu: Array<{ name: string; vendor: string; vram_total_gb: number; vram_free_gb: number;
                driver?: string; cuda?: string; note?: string;
                host?: string; transport?: string }>;
  gpu_summary: { count: number; present: boolean; max_vram_gb: number;
                 lane: string; reason: string; best_card_host?: string;
                 physical?: { count: number;
                              cards: Array<{ name: string; host: string;
                                             vram_total_gb: number; source: string }>;
                              inference_host: string; inference_probe: string };
                 effective?: { profile: string; label: string; source: string;
                               reason: string; vram_gb: number } };
  disk: { free_gb: number; total_gb: number; path?: string };
  ollama: { reachable: boolean; base: string; models_pulled: string[];
            registry_pulled: string[]; detail: string; engine_host?: string };
  registry_match: { models_in_registry: number; models_approved: number;
                    pulled: string[]; not_pulled: string[]; engine_reachable: boolean };
  limitations: string[];
};

export type LaneRecommendation = {
  primary: string | null;
  fallback: string | null;
  why: string;
};

export type InstallRow = {
  id: string;
  vram_gb: number;
  device: string;
  command: string;
  size_gb: number;
  stageable_offline: boolean;
  note: string;
};

export type ScanStep = { type: "step"; stage: string; label: string };
export type ScanDetected = { type: "detected"; hardware: HardwareScan };
export type ScanRecommendation = {
  type: "recommendation";
  lanes: Record<string, LaneRecommendation>;
  rows: ScoredModel[];
  weights: Record<string, number>;
  limitations: string[];
};
export type ScanInstallPlan = { type: "install_plan"; rows: InstallRow[] };
export type ScanDone = { type: "done"; limitations: string[] };

export type ScanEvent =
  | ScanStep | ScanDetected | ScanRecommendation | ScanInstallPlan | ScanDone;

export type SystemStatus = {
  generated_at: string;
  network_access: string;
  cpu: { name: string; logical_cores: number };
  memory_gb: number;
  disk: { path: string; free_gb: number; total_gb: number };
  gpu: { present: boolean; usable: boolean; name: string | null; vram_gb: number; driver: string | null; detail: string };
  recommended: { profile: "cpu" | "hybrid" | "gpu"; label: string; reason: string };
  profile: ExecutionProfile;
  vram_budget_gb: number;
  registry_models: string[];
  model_advice: ModelAdvice[];
  checks: Check[];
  limitations: string[];
};

export type TokenInfo = {
  /** `counted` is a real count from the model's own tokenizer (via
   *  /api/embed prompt_eval_count). `pending` means the file is a scan or
   *  binary and has no countable text until the vision lane reads it.
   *  `unavailable` means the local model could not answer. Never a guess. */
  state: "counted" | "pending" | "unavailable";
  tokens: number | null;
  reason?: string;
  model?: string;
  chars?: number;
  truncated?: boolean;
};

export type Attachment = {
  id: string;
  name: string;
  path: string;
  size: number;
  /* The server's `_file_kind` also emits "data"; the union lists it so a
   * server-side addition fails the type check instead of the render. */
  kind: "image" | "pdf" | "sheet" | "doc" | "text" | "data" | "code";
  /** Present on uploads from the current server. Every read tolerates its
   *  absence, because an attachment stored by an older build has no count. */
  tokens?: TokenInfo;
};

export type ConversationSummary = {
  id: string;
  title: string;
  persona: string;
  created_at: number;
  updated_at: number;
  message_count: number;
  attachment_count: number;
  /** Headline facts about the run, so a session list can label each row without
   *  loading every transcript. Present on newer records only. */
  run_id?: string;
  task_class?: string;
  model?: string;
  artifact_count?: number;
  step_count?: number;
  grounded?: boolean | null;
};

/**
 * The run a session restores.
 *
 * Zed and Cline both bring back the whole conversation when you reopen a thread
 * or a task, not just the prose. This is that record: the routing decision, the
 * plan, every event and the artefacts, so the timeline can be re-rendered
 * instead of showing a bare transcript.
 */
export type SessionRun = {
  run_id: string;
  persona: string;
  task_class: string;
  model: string;
  plan: string[];
  artifacts: string[];
  output_folder: string;
  events: RunEvent[];
  event_count: number;
  /** Non-zero when the stored copy was cut. Never silently shortened. */
  truncated_events: number;
  budget: Record<string, unknown>;
  grounded?: boolean | null;
  recorded_at: number;
};

export type ConversationMessage = {
  role: "user" | "assistant" | "system";
  kind: string;
  content: string;
  at: number;
};

export type Conversation = ConversationSummary & {
  attachments: Attachment[];
  messages: ConversationMessage[];
  run?: SessionRun;
};

export type OutputFolder = { name: string; file_count: number };

export type Artifact = {
  artifact_id: string;
  name: string;
  kind: string;
  size_bytes: number;
  modified_at: string;
  sha256: string;
  download_url: string;
};

export type ActivityRecord = {
  ts: string;
  tool: string;
  actor: string;
  args: Record<string, unknown>;
  run_id: string;
  record_id: string;
};

export type RouterEvent = {
  type: "router";
  run_id: string;
  task_class: string;
  model: string;
  reason: string;
  plan: string[];
  fallbacks: string[];
  confidence: number;
  stages: Array<{ stage: string; result: string; why: string; confidence?: number }>;
  requested_model?: string | null;
  override_applied?: boolean;
  override_warning?: string | null;
  lane?: "cpu" | "hybrid" | "gpu";
  device?: "cpu" | "gpu";
  profile?: string;
  profile_source?: string;
  placement_note?: string;
};

/** NEW-T3: the plan checked against the role's real budget and tool grants. */
export type Preflight = {
  verdict: "ok" | "warn" | "blocked" | "unchecked";
  summary: string;
  findings: {
    level: "block" | "warn" | "info";
    code: string;
    step: number | null;
    detail: string;
  }[];
  steps: number;
  tool_steps: number;
  est_s: number;
  budget: { steps?: number; tool_calls?: number; wall_clock_s?: number };
  /** true when the operator edited the steps, i.e. this is a fresh verdict */
  edited?: boolean;
};

export type PlanEvent = {
  type: "plan";
  run_id: string;
  steps: string[];
  requires_approval: boolean;
  gate: string;
  task_class: string;
  model: string;
  allow_step_editing: boolean;
  /** The budget the server APPLIED, plus the role bundle's own ceiling and where
   *  the number came from, so the operator can tell a granted limit from a clamp. */
  budget: { steps: number; tool_calls: number; wall_clock_s: number;
            role_ceiling_steps?: number;
            step_budget_source?: string };
  preflight?: Preflight;
  note: string;
};

export type RunEvent = RouterEvent | PlanEvent | {
  type: "step" | "policy_gate" | "tool" | "observation" | "blocked" | "grounding"
    | "final" | "error" | "plan_approved" | "awaiting_approval" | "budget" | "preflight";
  run_id?: string;
  [key: string]: unknown;
};

export type AuditRecord = {
  record_id?: string;
  schema_version?: string;
  chain_version?: number;
  sequence?: number;
  ts: string;
  event: string;
  actor?: string;
  persona?: string;
  task?: string;
  run_id?: string;
  tool?: string;
  allowed?: boolean;
  reason?: string;
  hash?: string;
  prev_hash?: string;
  [key: string]: unknown;
};

export type AuditVerification = {
  valid: boolean;
  truncated: boolean;
  algorithm: string;
  schema_version: string;
  records_checked: number;
  legacy_records: number;
  head_hash: string;
  failed_record: string | number | null;
  anchor_present: boolean;
  anchor_sequence?: number;
  detail?: string;
};

export type AuditCheckpoint = AuditVerification & {
  issued_at: string;
  scope: string;
  anchor_file: string;
  limitation: string;
};

export type DrillResult = {
  blocked: boolean;
  verdict: "egress_reachable" | "blocked_unverified";
  target: string;
  evidence: string;
  meaning: string;
  record: AuditRecord;
};


// --- role foundry ----------------------------------------------------------
/** One grantable tool, with the reason shown to the admin at grant time. */
export type CatalogueTool = { name: string; tier: "read" | "write" | "execute"; why: string };

/**
 * The compiler's menus. `ceiling_tools` is the organisation's existing
 * permission surface: a new role may not claim a tool that is not in it, which
 * is what makes authoring from the browser defensible.
 */
export type FoundryCatalogue = {
  tools: CatalogueTool[];
  path_roots: { path: string; why: string }[];
  default_denied: string[];
  ceiling_tools: string[];
  ceiling_denied_paths: string[];
  honesty: string[];
  panels: string[];
  artifacts: string[];
  lanes: string[];
  fixed: { status: string; autonomy: string; note: string };
  roles_dir: string;
};

/** The form's body. Mirrors the server's DraftRequest. */
export type RoleDraft = {
  role_id: string;
  title: string;
  persona: string;
  owner: string;
  description: string;
  subtitle?: string;
  upload_hint?: string;
  tools_allowed: string[];
  tools_denied?: string[];
  reads: string[];
  denied?: string[];
  prefer?: string[];
  honesty?: string[];
  panels?: string[];
  artifacts?: string[];
  citations?: string;
  refusal_policy?: string;
};

export type FoundryFinding = { level: string; code: string; detail: string };

/** A compiled bundle plus the exact YAML the operator reviews before install. */
export type FoundryDraft = {
  role_id: string;
  policy: Record<string, unknown> & { status: string; autonomy: string; tools_allowed: string[] };
  workstation: Record<string, unknown>;
  findings: FoundryFinding[];
  warnings: string[];
  role_yaml: string;
  workstation_yaml: string;
};

export type InstalledRole = {
  role_id: string;
  version: string;
  status: string;
  autonomy: string;
  policy_hash: string;
  tools_allowed: string[];
  reads: string[];
  selectable: boolean;
};