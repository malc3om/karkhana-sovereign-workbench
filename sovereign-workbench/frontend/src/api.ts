import type {
  ActivityRecord, Artifact, Attachment, AuditCheckpoint, AuditRecord, AuditVerification,
  AuthStatus, Conversation, ConversationMessage, ConversationSummary, DrillResult,
  FoundryCatalogue, FoundryDraft, InstalledRole, Me, OutputFolder, Registry,
  Role, RoleDiagnostic, RoleDraft, RunEvent, ScanEvent, SessionRun,
  SystemStatus, User,
} from "./types";

let csrfToken = sessionStorage.getItem("karkhana_csrf") ?? "";
let onUnauthorized: (() => void) | undefined;

/**
 * The session cookie is HttpOnly and can expire mid-session. When that happens
 * every subsequent call returns 401 and the UI would otherwise sit there looking
 * broken. Registering a handler lets the shell drop back to the sign-in screen
 * with an explanation instead.
 */
export const setUnauthorizedHandler = (handler: () => void): void => { onUnauthorized = handler; };

export class ApiError extends Error {
  constructor(public status: number, message: string, public code = "REQUEST_FAILED",
              public next?: string | null) {
    super(message);
  }
}

type ErrorBody = { error?: { code?: string; detail?: string; next?: string | null }; detail?: string };

function readError(status: number, body: ErrorBody): ApiError {
  const detail = body.error?.detail ?? body.detail ?? `Request failed (${status})`;
  const code = body.error?.code ?? (status === 401 ? "AUTH_REQUIRED" : "REQUEST_FAILED");
  return new ApiError(status, detail, code, body.error?.next ?? null);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (((init.method && init.method !== "GET") || path === "/api/auth/status") && csrfToken) {
    headers.set("X-CSRF-Token", csrfToken);
  }
  const response = await fetch(path, { ...init, headers, credentials: "same-origin" });
  if (!response.ok) {
    let body: ErrorBody = {};
    try { body = await response.json() as ErrorBody; } catch { /* not JSON */ }
    const error = readError(response.status, body);
    if (response.status === 401 && !path.startsWith("/api/auth/")) onUnauthorized?.();
    throw error;
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function keepCsrf(user: User): User {
  if (user.csrf_token) {
    csrfToken = user.csrf_token;
    sessionStorage.setItem("karkhana_csrf", csrfToken);
  }
  return user;
}

export const clearCsrf = (): void => {
  csrfToken = "";
  sessionStorage.removeItem("karkhana_csrf");
};

/** Parse one NDJSON line. A malformed line is skipped, never fatal. */
function parseLine(line: string): RunEvent | undefined {
  try {
    const value = JSON.parse(line) as unknown;
    if (!value || typeof value !== "object" || !("type" in value)) return undefined;
    return value as RunEvent;
  } catch {
    return undefined;
  }
}

async function* stream(path: string, body: unknown): AsyncGenerator<RunEvent> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}) },
    body: JSON.stringify(body),
    credentials: "same-origin",
  });
  if (!response.ok || !response.body) {
    let parsed: ErrorBody = {};
    try { parsed = await response.json() as ErrorBody; } catch { /* not JSON */ }
    const error = readError(response.status, parsed);
    if (response.status === 401) onUnauthorized?.();
    throw error;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let malformed = 0;
  for (;;) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.trim()) continue;
      const event = parseLine(line);
      if (event) yield event; else malformed += 1;
    }
    if (done) break;
  }
  if (buffer.trim()) {
    const event = parseLine(buffer);
    if (event) yield event; else malformed += 1;
  }
  if (malformed) {
    yield { type: "error", code: "STREAM_INCOMPLETE",
            error: `${malformed} line(s) of the local event stream could not be read.`,
            next: "The run may have been cut short. Check the audit trail." };
  }
}

export const api = {
  authStatus: () => request<AuthStatus>("/api/auth/status").then((status) => {
    if (status.csrf_token) {
      csrfToken = status.csrf_token;
      sessionStorage.setItem("karkhana_csrf", csrfToken);
    }
    return status;
  }),
  setup: (body: { username: string; display_name: string; organisation: string; password: string }) =>
    request<User>("/api/auth/setup", { method: "POST", body: JSON.stringify(body) }).then(keepCsrf),
  login: (body: { username: string; password: string }) =>
    request<User>("/api/auth/login", { method: "POST", body: JSON.stringify(body) }).then(keepCsrf),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" })
    .finally(() => clearCsrf()),
  sealSetup: () => request<{ sealed: boolean }>("/api/setup/seal", { method: "POST" }),
  me: () => request<Me>("/api/me"),
  registry: () => request<Registry>("/api/registry"),
  roles: (scope: "assigned" | "all" = "assigned") =>
    request<{ scope: string; roles: Role[]; diagnostics?: RoleDiagnostic[]; unavailable_personas?: string[] }>(
      `/api/roles?scope=${scope}`),
  roleDiagnostics: () =>
    request<{ roles: RoleDiagnostic[]; roles_dir: string }>("/api/roles/diagnostics"),
  /** The role compiler's menus, plus the ceiling every new grant is clamped to. */
  foundryCatalogue: () => request<FoundryCatalogue>("/api/roles/catalogue"),
  /** Compile and validate without writing. Admin only, CSRF required. */
  draftRole: (body: RoleDraft) =>
    request<FoundryDraft>("/api/roles/draft",
      { method: "POST", body: JSON.stringify(body) }),
  /** Write a validated draft as `status: draft` - present, but not runnable. */
  installRole: (body: RoleDraft) =>
    request<{ installed: InstalledRole; draft: FoundryDraft; next: string }>(
      "/api/roles/install", { method: "POST", body: JSON.stringify(body) }),
  /** Promote a draft to `approved`. A separate, audited act from installing. */
  approveRole: (roleId: string) =>
    request<{ approved: InstalledRole }>("/api/roles/approve",
      { method: "POST", body: JSON.stringify({ role_id: roleId }) }),
  system: () => request<SystemStatus>("/api/system"),
  artifacts: () => request<{ artifacts: Artifact[]; count: number; directory: string; note: string }>("/api/artifacts"),
  activity: (params: { tool?: string; actor?: string; limit?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.tool) query.set("tool", params.tool);
    if (params.actor) query.set("actor", params.actor);
    query.set("limit", String(params.limit ?? 30));
    return request<{ activity: ActivityRecord[]; count: number }>(`/api/activity?${query}`);
  },
  audit: () => request<{ records: AuditRecord[] }>("/api/audit?n=120"),
  verifyAudit: () => request<AuditVerification>("/api/audit/verify"),
  checkpoint: () => request<AuditCheckpoint>("/api/audit/checkpoint"),
  /** Records the provisioning decision. Downloads nothing, by design. */
  recordProvision: (action: "accepted" | "override", models: string[]) =>
    request<{ recorded: boolean; action: string }>("/api/audit/provision", {
      method: "POST", body: JSON.stringify({ action, models }),
    }),
  pendingRuns: () => request<{ pending: number }>("/api/runs/pending"),
  drill: () => request<DrillResult>("/api/sovereignty/drill", { method: "POST" }),

  /* --- conversations (history, not model memory) --------------------------
   * Reopening a conversation replays the transcript for the operator. The
   * transcript is never fed back into a prompt, so a re-read run behaves
   * exactly like a fresh one and stays reproducible in the audit trail.
   */
  conversations: () => request<{ conversations: ConversationSummary[]; count: number; note: string }>(
    "/api/conversations"),
  newConversation: (body: { title: string; persona: string; attachments?: Attachment[] }) =>
    request<Conversation>("/api/conversations",
      { method: "POST", body: JSON.stringify(body) }),
  conversation: (id: string) => request<Conversation>(`/api/conversations/${id}`),
  /** Store the run so reopening this session restores the timeline, not just prose. */
  saveRun: (id: string, body: { run_id: string; persona: string; task_class: string;
                                model: string; plan: string[]; artifacts: string[];
                                output_folder: string; events: RunEvent[];
                                budget: Record<string, unknown>;
                                grounded: boolean | null }) =>
    request<SessionRun>(`/api/conversations/${id}/run`,
      { method: "POST", body: JSON.stringify(body) }),
  renameConversation: (id: string, title: string) =>
    request<Conversation>(`/api/conversations/${id}`,
      { method: "PATCH", body: JSON.stringify({ title }) }),
  saveTurn: (id: string, body: { role: string; content: string; kind?: string }) =>
    request<ConversationMessage>(`/api/conversations/${id}/messages`,
      { method: "POST", body: JSON.stringify(body) }),
  deleteConversation: (id: string) =>
    request<{ deleted: string }>(`/api/conversations/${id}`, { method: "DELETE" }),

  /* --- output destinations -----------------------------------------------
   * Server-side, deliberately. The browser could ask for a directory handle
   * with showDirectoryPicker(), but that is unsupported in Firefox and Safari
   * and would let the page write files outside the policy gate. The server
   * creates the folder under workspace/outputs so every write stays confined,
   * hashed and audited.
   */
  outputFolders: () => request<{ root: string; folders: OutputFolder[]; note: string }>(
    "/api/output-folders"),
  createOutputFolder: (name: string) =>
    request<{ name: string; created: boolean; path: string }>("/api/output-folders",
      { method: "POST", body: JSON.stringify({ name }) }),
  async upload(file: File): Promise<Attachment> {
    const form = new FormData();
    form.append("file", file);
    const response = await fetch("/api/upload", {
      method: "POST", body: form,
      headers: csrfToken ? { "X-CSRF-Token": csrfToken } : {},
      credentials: "same-origin",
    });
    if (!response.ok) {
      let parsed: ErrorBody = {};
      try { parsed = await response.json() as ErrorBody; } catch { /* not JSON */ }
      throw readError(response.status, parsed);
    }
    return response.json() as Promise<Attachment>;
  },
  /** Stream a run. Parks at the plan gate when the role policy requires it. */
  run: (body: { text: string; persona: string; model: string; attachments: Attachment[];
                step_budget?: number }) =>
    stream("/api/chat", body),
  /** Approve or deny a parked plan. Resumes the same run id on approval. */
  decidePlan: (body: { run_id: string; decision: "approve" | "deny"; steps?: string[];
                       note?: string; step_budget?: number }) =>
    stream("/api/chat/plan", body),
  /**
   * Hardware + model-fit scan, streamed.
   *
   * This reuses the NDJSON reader rather than adding a second transport: the
   * payload shape is the same (a `type` field per line), and one malformed line
   * is handled the same way. The scan takes seconds because it shells out to
   * nvidia-smi/CIM and polls the local Ollama, so the wizard renders each step
   * as it arrives instead of showing a spinner and hoping.
   */
  async *scanHardware(): AsyncGenerator<ScanEvent> {
    for await (const event of stream("/api/hardware/scan", {})) {
      yield event as ScanEvent;
    }
  },
  /** Fetch an artifact as a Blob so the UI can save it under its real name. */
  async downloadArtifact(artifact: Artifact): Promise<void> {
    const response = await fetch(artifact.download_url, { credentials: "same-origin" });
    if (!response.ok) {
      let parsed: ErrorBody = {};
      try { parsed = await response.json() as ErrorBody; } catch { /* not JSON */ }
      throw readError(response.status, parsed);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = artifact.name;
    link.click();
    URL.revokeObjectURL(url);
  },
};
