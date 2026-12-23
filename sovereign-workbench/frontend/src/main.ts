import { gsap } from "gsap";
import { api, ApiError, clearCsrf, setUnauthorizedHandler } from "./api";
import { escapeHtml, initials as initialsOf, requestedStepBudget } from "./domain";
import {
  currentRole, emptyScan, resetRun, selectableRoles, setNotice, state,
  TAB_META, type PendingPlan, type ScanState, type Tab,
} from "./state";
import { auditView, explorerView, filesView, governView, historyRowsMarkup,
         historyView, icon, inspectorView, modelsView, onboardView, planCard,
         rolesView, statusChip, tasksView, foundryDialog, timelineView, workView } from "./views";
import type { ModelAdvice, RunEvent, ScoredModel } from "./types";

const ONBOARDING_KEY = "karkhana_onboarding_v3";

const app = document.querySelector<HTMLDivElement>("#app")!;
let toastTimer: number | undefined;
let runController: AbortController | undefined;

// --- primitives -------------------------------------------------------------
function toast(message: string, tone: "info" | "warn" | "bad" = "info"): void {
  const node = document.querySelector<HTMLDivElement>("#toast");
  if (!node) return;
  node.textContent = message;
  node.dataset.tone = tone;
  node.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => node.classList.remove("visible"), 4200);
}

/** Text-only live region. Whole-view aria-live re-announces everything; this does not. */
function announce(text: string, assertive = false): void {
  const region = document.querySelector(assertive ? "#sr-alert" : "#sr-status");
  if (region) region.textContent = text;
}

function animateIn(nodes: Element[]): void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.fromTo(nodes, { autoAlpha: 0, y: 8 },
    { autoAlpha: 1, y: 0, duration: 0.34, stagger: 0.035, ease: "power2.out", clearProps: "all" });
}

function errorText(error: unknown): { message: string; next?: string | null } {
  if (error instanceof ApiError) return { message: error.message, next: error.next ?? null };
  return { message: error instanceof Error ? error.message : "Unexpected local error." };
}

// --- shell ------------------------------------------------------------------
function shell(): string {
  const role = currentRole();
  return `<div class="workbench">
    <header class="topbar">
      <a class="brand compact" href="#" aria-label="KARKHANA"><span class="brand-mark">K</span><span>KARKHANA</span></a>
      <nav class="primary-nav" aria-label="Primary">
        ${(Object.keys(TAB_META) as Tab[]).map((tab) => `
          <button data-tab="${tab}" class="${state.tab === tab ? "active" : ""}"
            aria-current="${state.tab === tab ? "page" : "false"}">${TAB_META[tab].label}</button>`).join("")}
      </nav>
      <div class="top-status">
        ${statusChip("API", state.registry ? "live" : "off")}
        ${statusChip("Local", state.registry?.inference.ok ? "live" : "warn")}
        <button class="icon-button mobile-only" data-action="toggle-explorer" aria-label="Open context panel">${icon("menu")}</button>
        <button class="user-menu" data-action="profile-menu">
          <span>${escapeHtml(initialsOf(state.user?.display_name ?? "Local Operator"))}</span>
          <div><b>${escapeHtml(state.user?.display_name ?? "Operator")}</b>
          <small>${escapeHtml(role?.title ?? "No persona")}</small></div>
        </button>
      </div>
    </header>
    <div class="workspace" data-rail-l="${state.railContext ? "on" : "off"}" data-rail-r="${state.railInspector ? "on" : "off"}">
      ${explorerView()}
      <main class="main-view" id="main" tabindex="-1">${mainContent()}</main>
      ${inspectorView()}
    </div>
  </div>`;
}

function mainContent(): string {
  switch (state.tab) {
    case "work": return workView();
    case "history": return historyView();
    case "files": return filesView();
    case "tasks": return tasksView();
    case "roles": return rolesView();
    case "models": return modelsView();
    case "onboard": return onboardView();
    case "govern": return governView();
    case "audit": return auditView();
  }
}

function render(): void {
  if (state.auth === "loading") { app.innerHTML = bootSplash(); return; }
  if (state.auth !== "ready") { app.innerHTML = authView(); return; }
  if (state.wizard) {
    const scroll = scanScrollPositions();
    app.innerHTML = wizardView();
    bindWizard();
    restoreScanScroll(scroll);
    syncScanDom();
    revealScanConsole();
    return;
  }
  app.innerHTML = shell() + foundryDialog();
  // The workspace element is recreated by the render, so the rail widths the
  // operator dragged to have to be re-applied to the new node.
  applyRailWidths();
  animateIn(Array.from(app.querySelectorAll(".timeline-item, .machine-card, .role-card")));
}

// --- resizable rails --------------------------------------------------------
// A rail is a column the operator is expected to change their mind about: a
// wide context rail for reading a role bundle, a narrow one for writing a
// prompt. The limits are enforced here rather than in CSS so the drag path and
// the keyboard path cannot disagree about what is allowed.
const RAIL_MIN = 200;
const RAIL_MAX = 480;
/**
 * At or below this width the rail counts as "against the border" and toggles
 * closed; dragging back out re-opens it, because the same expression is
 * evaluated on the way back. A rail that vanished to zero would be
 * indistinguishable from one that was never built, which is why the collapsed
 * state keeps a 34px tab instead.
 */
const RAIL_SNAP = 12;

type RailSide = "left" | "right";

const railWidth = (side: RailSide): number =>
  side === "left" ? state.railWidthLeft : state.railWidthRight;

const railOpen = (side: RailSide): boolean =>
  side === "left" ? state.railContext : state.railInspector;

function setRailOpen(side: RailSide, open: boolean): void {
  if (side === "left") {
    state.railContext = open;
    sessionStorage.setItem("karkhana_rail_l", open ? "1" : "0");
  } else {
    state.railInspector = open;
    sessionStorage.setItem("karkhana_rail_r", open ? "1" : "0");
  }
}

function setRailWidth(side: RailSide, px: number): void {
  const clamped = Math.min(RAIL_MAX, Math.max(RAIL_MIN, Math.round(px)));
  if (side === "left") {
    state.railWidthLeft = clamped;
    localStorage.setItem("karkhana_w_l", String(clamped));
  } else {
    state.railWidthRight = clamped;
    localStorage.setItem("karkhana_w_r", String(clamped));
  }
}

/**
 * Reflect rail width and open/closed state onto the live DOM.
 *
 * Deliberately does NOT re-render. `render()` replaces `app.innerHTML`, which
 * destroys the very element holding pointer capture, so a mid-drag render would
 * stop tracking the pointer at exactly the moment it crosses the border -- the
 * one gesture this feature exists for. The collapsed-rail visuals are already
 * driven by the `data-rail-*` attributes and the `*:not(.rail-tab)` rule, so
 * flipping the attribute is enough; nothing else needs rebuilding.
 *
 * Called both after a render (to stamp a freshly built workspace) and during a
 * drag (where it is the only thing that may touch the DOM).
 */
function applyRailWidths(): void {
  const workspace = app.querySelector<HTMLElement>(".workspace");
  if (!workspace) return;
  workspace.dataset.railL = state.railContext ? "on" : "off";
  workspace.dataset.railR = state.railInspector ? "on" : "off";
  // Written only while OPEN. An inline custom property outranks the
  // `.workspace[data-rail-l="off"]{--rail-l:34px}` rule, so setting the width
  // while collapsed would silently defeat the collapse.
  workspace.style.setProperty("--rail-l",
    state.railContext ? `${state.railWidthLeft}px` : "");
  workspace.style.setProperty("--rail-r",
    state.railInspector ? `${state.railWidthRight}px` : "");
  for (const handle of Array.from(app.querySelectorAll<HTMLElement>("[data-resize]"))) {
    const side = handle.dataset.resize as RailSide;
    const open = railOpen(side);
    handle.setAttribute("aria-expanded", String(open));
    handle.title = `Drag to resize. Double-click to ${open ? "collapse" : "expand"}.`;
  }
}

/** One drag step, shared by the pointer and keyboard paths. */
function applyRailDrag(side: RailSide, delta: number, fromWidth: number): void {
  const next = fromWidth + delta;
  // At or against the border the rail toggles. `fromWidth` stays the width the
  // drag STARTED at, so dragging back out continues from there instead of
  // snapping to a minimum and having to be dragged all the way again.
  if (next <= RAIL_SNAP) {
    if (railOpen(side)) { setRailOpen(side, false); applyRailWidths(); }
    return;
  }
  if (!railOpen(side)) setRailOpen(side, true);
  setRailWidth(side, next);
  applyRailWidths();
}

let railDrag: { side: RailSide; startX: number; fromWidth: number } | undefined;

app.addEventListener("pointerdown", (event) => {
  const handle = (event.target as HTMLElement).closest<HTMLElement>("[data-resize]");
  if (!handle?.dataset.resize) return;
  event.preventDefault();
  const side = handle.dataset.resize as RailSide;
  railDrag = { side, startX: event.clientX, fromWidth: railWidth(side) };
  handle.setPointerCapture(event.pointerId);
  document.body.classList.add("rail-resizing", `rail-resizing-${side}`);
});

app.addEventListener("pointermove", (event) => {
  if (!railDrag) return;
  const delta = railDrag.side === "left"
    ? event.clientX - railDrag.startX
    : railDrag.startX - event.clientX;
  applyRailDrag(railDrag.side, delta, railDrag.fromWidth);
});

const endRailDrag = (event: PointerEvent): void => {
  if (!railDrag) return;
  // The captured node may already be gone if a render happened; releasing
  // capture on a node that never had it throws, so this is guarded rather than
  // optional-chained.
  try {
    app.querySelector<HTMLElement>(`[data-resize="${railDrag.side}"]`)
      ?.releasePointerCapture(event.pointerId);
  } catch {
    /* the handle was replaced mid-drag; the drag is over either way */
  }
  railDrag = undefined;
  document.body.classList.remove(
    "rail-resizing", "rail-resizing-left", "rail-resizing-right");
  // Safe to render only now that the gesture has finished.
  render();
};
app.addEventListener("pointerup", endRailDrag);
app.addEventListener("pointercancel", endRailDrag);

app.addEventListener("dblclick", (event) => {
  const handle = (event.target as HTMLElement).closest<HTMLElement>("[data-resize]");
  if (!handle?.dataset.resize) return;
  const side = handle.dataset.resize as RailSide;
  setRailOpen(side, !railOpen(side));
  applyRailWidths();
  render();
});

/**
 * Keyboard resizing. A pointer-only divider is unusable without a mouse, and
 * the collapse gesture in particular needs a non-drag route.
 *
 * Arrow keys are absolute rather than relative to a drag origin: the handle sits
 * on the left rail's RIGHT edge, so ArrowRight widens the left rail and narrows
 * the right one -- which is what the arrow nearest the handle should do.
 */
app.addEventListener("keydown", (event) => {
  const handle = (event.target as HTMLElement).closest<HTMLElement>("[data-resize]");
  if (!handle?.dataset.resize) return;
  const side = handle.dataset.resize as RailSide;
  const step = event.shiftKey ? 48 : 16;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    if (!railOpen(side)) { setRailOpen(side, true); applyRailWidths(); }
    const grow = (side === "left") === (event.key === "ArrowRight");
    setRailWidth(side, railWidth(side) + (grow ? step : -step));
  } else if (event.key === "Home") {
    event.preventDefault();
    setRailOpen(side, false);
  } else if (event.key === "End") {
    event.preventDefault();
    setRailOpen(side, true);
    setRailWidth(side, RAIL_MAX);
  } else {
    return;
  }
  applyRailWidths();
  render();
});

/**
 * Bar lengths are data, and the response carries `style-src 'self'`, which
 * blocks a `style` attribute written into the markup — so a 91 and a 35 drew as
 * two identical full-width bars, which is worse than drawing nothing at all.
 * The width is written through the CSSOM after render instead: the policy does
 * not gate property assignment, and the header is worth more than the
 * convenience of setting it inline.
 */
function sizeScanBars(): void {
  for (const fill of app.querySelectorAll<HTMLElement>(".scan-bar-fill[data-fill]")) {
    const value = Number(fill.dataset.fill);
    if (Number.isFinite(value)) fill.style.width = `${Math.min(100, Math.max(3, value))}%`;
  }
}

const reduceMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Grow the axis bars from nothing to the score they carry. This runs on
 *  selection, not on every render: a bar that re-animates on each streamed line
 *  is a flicker, not an animation. `scaleX` rather than `width` so the tween is
 *  a transform and the CSSOM width `sizeScanBars` set stays the single source of
 *  truth for the final value. */
function growScanBars(): void {
  const fills = app.querySelectorAll<HTMLElement>(".scan-bar-fill[data-fill]");
  if (!fills.length || reduceMotion()) return;
  gsap.fromTo(fills, { scaleX: 0, transformOrigin: "left center" },
    { scaleX: 1, duration: 0.45, ease: "power2.out", stagger: 0.05, overwrite: "auto" });
}

/** The pane swaps a full column of text when the selection moves; a short fade
 *  stops that from reading as a flash in the middle of a dense page. */
function pulseScanPane(): void {
  const pane = app.querySelector("#scan-pane");
  if (!pane || reduceMotion()) return;
  gsap.fromTo(pane, { autoAlpha: 0.3 },
    { autoAlpha: 1, duration: 0.26, ease: "power1.out", clearProps: "opacity,visibility" });
}

/**
 * One reveal for the whole console, in the order an eye reads it: frame, host
 * chips, filter bar, rows, side pane. It is deliberately run-once per scan —
 * every streamed line re-renders the app, so without the flag a running scan
 * would replay the whole entrance on each line.
 */
let scanRevealed = false;

function revealScanConsole(): void {
  if (scanRevealed || !app.querySelector(".scan-console")) return;
  scanRevealed = true;
  if (reduceMotion()) return;
  gsap.timeline({ defaults: { ease: "power2.out", duration: 0.3 } })
    .fromTo(".scan-term-bar", { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0 })
    .fromTo(".scan-chips", { autoAlpha: 0 }, { autoAlpha: 1 }, "-=0.18")
    .fromTo(".scan-filters .scan-field", { autoAlpha: 0, y: 6 },
      { autoAlpha: 1, y: 0, stagger: 0.04 }, "-=0.2")
    .fromTo(".scan-tr[data-scan-row]", { autoAlpha: 0, x: -8 },
      { autoAlpha: 1, x: 0, stagger: 0.018, duration: 0.22 }, "-=0.15")
    .fromTo(".scan-pane", { autoAlpha: 0, x: 14 }, { autoAlpha: 1, x: 0 }, "<");
}

/**
 * Re-apply the two things a fresh `innerHTML` cannot know: the live search text
 * (so a re-render mid-typing does not clear the field) and whether the
 * highlighted row survived the filter bar.
 */
function syncScanDom(): void {
  if (!app.querySelector(".scan-console")) return;
  const search = app.querySelector<HTMLInputElement>("#scan-search");
  if (search && document.activeElement !== search) search.value = scanView.q;
  // Keep the state and the DOM telling the same story. When the highlighted row
  // does not survive the filter bar the console falls back to the first row it
  // is showing, rather than marking a row selected while the status line says
  // "nothing selected".
  if (!app.querySelector(".scan-tr.picked")) {
    scanView.sel = app.querySelector<HTMLElement>(".scan-tr[data-scan-row]")?.dataset.scanRow ?? null;
  }
  sizeScanBars();
}

/** A re-render must not teleport the operator's scroll position. The console
 *  scrolls in two places and both remember where they were. */
function scanScrollPositions(): { table: number; pane: number } {
  return {
    table: app.querySelector<HTMLElement>("#scan-scroll")?.scrollTop ?? 0,
    pane: app.querySelector<HTMLElement>("#scan-pane")?.scrollTop ?? 0,
  };
}

function restoreScanScroll(position: { table: number; pane: number }): void {
  const table = app.querySelector<HTMLElement>("#scan-scroll");
  if (table) table.scrollTop = position.table;
  const pane = app.querySelector<HTMLElement>("#scan-pane");
  if (pane) pane.scrollTop = position.pane;
}


function bootSplash(): string {
  return `<main class="auth-shell"><section class="auth-intro">
    <a class="brand auth-brand" href="#" aria-label="KARKHANA"><span class="brand-mark">K</span><span>KARKHANA</span></a>
    <p class="eyebrow">Sovereign workbench · local only</p>
    <h1>Checking the local boundary…</h1>
    <p class="lede">${escapeHtml(state.loadError ?? "Reading session state and host profile.")}</p>
  </section></main>`;
}

// --- auth -------------------------------------------------------------------
function authView(): string {
  const setup = state.auth === "setup" && state.setupRequired;
  // First-run setup is a one-shot action, not a mode. Once an administrator
  // exists the server answers 409 to every setup call, so the tab is not
  // rendered at all: offering it invites an operator who forgot their password
  // down a form that cannot succeed and gives them no way back.
  const tabs = state.setupRequired
    ? `<div class="auth-tabs" role="tablist">
        <button class="auth-tab ${setup ? "active" : ""}" data-auth-tab="setup" role="tab" aria-selected="${setup}">First-run setup</button>
        <button class="auth-tab ${!setup ? "active" : ""}" data-auth-tab="login" role="tab" aria-selected="${!setup}">Sign in</button>
      </div>`
    : "";
  return `<main class="auth-shell">
    <section class="auth-intro anim">
      <a class="brand auth-brand" href="#" aria-label="KARKHANA home"><span class="brand-mark">K</span><span>KARKHANA</span></a>
      <p class="eyebrow">Sovereign workbench · local only</p>
      <h1>Confidential work stays on this machine.</h1>
      <p class="lede">A governed AI workstation for industrial documents, evidence-backed answers, and real deliverables. No cloud fallback. No hidden permissions.</p>
      <div class="auth-principles">
        <div><span>01</span><p><b>Explainable routing</b><br>Every model choice shows its task class and reason.</p></div>
        <div><span>02</span><p><b>Persona policy</b><br>Tools and data scope are enforced on the server.</p></div>
        <div><span>03</span><p><b>Evidence before answer</b><br>No source match means an explicit refusal.</p></div>
      </div>
    </section>
    <section class="auth-card anim" aria-labelledby="auth-title">
      ${tabs}
      <div class="auth-card-head">
        <p class="eyebrow">${setup ? "Local administrator" : "Operator access"}</p>
        <h2 id="auth-title">${setup ? "Seal this workstation" : "Open your workstation"}</h2>
        <p>${setup
          ? "This account owns local approvals. Every selectable role bundle on disk is assigned to it."
          : "Use the account created during first-run setup."}</p>
      </div>
      <form id="auth-form" class="form-stack">
        ${setup ? `<label>Full name<input name="display_name" autocomplete="name" required minlength="2" maxlength="120" placeholder="Ananya Iyer"></label>
        <label>Organisation / unit<input name="organisation" autocomplete="organization" required minlength="2" maxlength="160" placeholder="Process Engineering · MRPL"></label>` : ""}
        <label>Username<input name="username" autocomplete="username" required minlength="3" maxlength="64" pattern="[A-Za-z0-9._-]+" placeholder="ananya.iyer"></label>
        <label>Password<input name="password" type="password" autocomplete="${setup ? "new-password" : "current-password"}" required minlength="${setup ? 12 : 1}" maxlength="256" placeholder="${setup ? "At least 12 characters" : "Your local password"}"></label>
        <p id="auth-error" class="form-error" role="alert"></p>
        <button class="primary wide" type="submit">${setup ? "Create administrator" : "Sign in locally"} ${icon("arrow")}</button>
      </form>
      <p class="auth-footnote">Credentials are Argon2id-hashed. Sessions use an HttpOnly, SameSite=Strict cookie. CSRF protection is enabled for every mutation.</p>
    </section>
  </main>`;
}

async function submitAuth(form: HTMLFormElement): Promise<void> {
  const data = new FormData(form);
  const errorNode = form.querySelector<HTMLParagraphElement>("#auth-error");
  const payload = {
    username: String(data.get("username") ?? "").trim(),
    password: String(data.get("password") ?? ""),
    ...(state.auth === "setup" ? {
      display_name: String(data.get("display_name") ?? "").trim(),
      organisation: String(data.get("organisation") ?? "").trim(),
    } : {}),
  };
  try {
    if (state.auth === "setup") {
      state.user = await api.setup(payload as never);
      announce("Administrator account created. Workstation is ready.");
    } else {
      state.user = await api.login(payload);
      announce("Signed in locally.");
    }
    state.auth = "ready";
    state.wizard = state.auth === "ready" && sessionStorage.getItem(ONBOARDING_KEY) !== "1";
    await loadWorkspace();
    render();
  } catch (error) {
    const { message, next } = errorText(error);
    // A 409 here means another administrator already sealed this host - a race
    // with a second tab, or a stale page. Retrying setup will never work, so
    // fall back to sign-in and say why, instead of leaving a dead form on screen.
    if (error instanceof ApiError && error.status === 409 && state.auth === "setup") {
      state.setupRequired = false;
      state.auth = "login";
      const sealed = next
        ? `${message} ${next}`
        : "This workstation is already sealed. Sign in with the existing administrator account.";
      announce("This workstation is already sealed. Sign in instead.", true);
      // Render first, then write into the *new* error node: the node captured
      // from the setup form is detached by the re-render and its text is lost.
      render();
      const live = app.querySelector<HTMLParagraphElement>("#auth-error");
      if (live) live.textContent = sealed;
      return;
    }
    if (errorNode) errorNode.textContent = next ? `${message} ${next}` : message;
    announce(`Sign-in failed: ${message}`, true);
  }
}

// --- wizard -----------------------------------------------------------------
const wizardMeta = [
  ["Welcome", "Operating contract"],
  ["Machine", "Local capabilities"],
  ["Workstation", "Persona and scope"],
  ["Models", "Confirm staging"],
  ["Guardrails", "Confirm the boundary"],
] as const;

// --- hardware scan console --------------------------------------------------
/**
 * The wizard's machine step, rebuilt as one terminal window.
 *
 * This is a full-window TUI surface modelled on `llmfit`: a titled frame with
 * the host's own numbers as chips, a row of boxed filter fields, a dense table
 * whose header row stays put while the body scrolls, a second table for task
 * lanes, a side pane that holds the derivation, and a status line at the
 * bottom. Everything is inside the frame — the window is sized to the viewport
 * and scrolls internally, so the step never becomes a long page you have to
 * drag past. That is the whole difference between a report and an instrument.
 *
 * Two rules keep it honest under the stream:
 *
 * 1. The console re-renders on every scan line. Filter, sort, tab and selection
 *    therefore live in `scanView`, not in the DOM, and are re-applied after each
 *    render — otherwise a filter would silently reset mid-scan, and the row the
 *    operator was reading would jump.
 * 2. Nothing in the table is invented. `Weights`, `Need`, `Mem %` and `Ctx` all
 *    come from the scan payload and are named for exactly what they measure;
 *    the long derivation strings sit in the `FIT` pane instead of being
 *    summarised into a number that looks more certain than it is.
 */
let scanLineId = 0;

/** The status glyph for each console line kind, rendered as its own column.
 *  The glyph used to be typed into the message text, so a wrapped line fell
 *  back to column 0 and the step symbols stopped forming a readable edge. */
const scanMark: Record<ScanState["lines"][number]["kind"], string> = {
  run: "$", step: "·", ok: "✓", warn: "!", bad: "✗", note: "→",
};

/** The `Fit` column in one token — the verdict is the answer the row exists to
 *  give, and it must not need a legend to read. */
const scanFit: Record<ScoredModel["verdict"], string> = {
  recommended: "FIT", fits_with_swap: "SWAP", will_not_fit: "NO FIT",
  wrong_device: "DEVICE", not_approved: "UNAPPR.",
};

type ScanSort = "score" | "speed" | "weights" | "need";
type ScanFit = "all" | ScoredModel["verdict"];
type ScanLane = "all" | "gpu" | "cpu";
type ScanPane = "fit" | "plan" | "notes";

/** Sort keys. `Score` descends because the best fit is what you came for;
 *  `Weights` and `Need` ascend because on a small host the question is "what is
 *  the cheapest thing that still does the job". */
const scanSorts: Record<ScanSort, { label: string; mark: string; of: (row: ScoredModel) => number }> = {
  score: { label: "Score", mark: "▼", of: (row) => -row.overall },
  speed: { label: "tok/s*", mark: "▼", of: (row) => -(row.speed.tok_s ?? -1) },
  weights: { label: "Weights", mark: "▲", of: (row) => row.vram_gb },
  need: { label: "Need", mark: "▲", of: (row) => row.memory.required_gb },
};
const scanSortOrder: ScanSort[] = ["score", "speed", "weights", "need"];

/**
 * Console view state. The filter, sort, tab and selected row survive the
 * per-line re-render because they are kept here and re-applied afterwards.
 */
const scanView: {
  q: string; fit: ScanFit; staged: boolean; lane: ScanLane;
  sort: ScanSort; pane: ScanPane; sel: string | null;
} = { q: "", fit: "all", staged: false, lane: "all", sort: "score", pane: "notes", sel: null };

/** Called when a scan starts: the console opens on the transcript and on no
 *  particular model, never on a stale selection from the previous run. */
function resetScanView(): void {
  scanView.q = ""; scanView.fit = "all"; scanView.staged = false; scanView.lane = "all";
  scanView.sort = "score"; scanView.pane = "notes"; scanView.sel = null;
}

/** The memory pool a row is judged against: its lane's budget, by the same rule
 *  the server uses to pick the lane in the first place. */
const lanePoolGb = (row: ScoredModel): number => {
  const memory = row.memory;
  return memory.lane === "gpu"
    ? memory.vram_total_gb || memory.vram_free_gb || 0
    : memory.ram_total_gb || memory.ram_free_gb || 0;
};

/** Percent of the lane pool this checkpoint needs. Above 100 is the number that
 *  explains a swap verdict, so it is drawn in colour rather than hidden. */
const memPct = (row: ScoredModel): number | null => {
  const pool = lanePoolGb(row);
  return pool > 0 ? Math.round((row.memory.required_gb / pool) * 100) : null;
};

/** The registry does not state a context length for every model, and the scan
 *  says so with the literal `unavailable` rather than inventing a number, so
 *  this has to cope with a string. A dash plus the pane's basis line is the
 *  honest cell; printing the word in a 40px column is neither. */
const ctxLabel = (tokens: number | string): string =>
  typeof tokens === "number" && Number.isFinite(tokens)
    ? (tokens >= 1024 ? `${Math.round(tokens / 1024)}k` : String(tokens))
    : "\u2014";

const gbLabel = (value: number): string =>
  `${value >= 100 ? Math.round(value) : value.toFixed(1)} GB`;

/** Provider is read from the loaded registry. The scan payload names the model
 *  but not who serves it, and guessing it from the id prefix would be a lie in
 *  a column that exists to be compared. */
const providerOf = (id: string): string | null =>
  state.registry?.models.find((entry) => entry.id === id)?.provider ?? null;

/** Rows after the filter bar and in the sort order the table header advertises. */
function scanRows(scan: ScanState): ScoredModel[] {
  const needle = scanView.q.trim().toLowerCase();
  const rows = scan.rows.filter((row) => {
    if (scanView.fit !== "all" && row.verdict !== scanView.fit) return false;
    if (scanView.staged && !row.pulled) return false;
    if (scanView.lane !== "all" && row.memory.lane !== scanView.lane) return false;
    if (!needle) return true;
    return row.id.toLowerCase().includes(needle)
      || (providerOf(row.id) ?? "").toLowerCase().includes(needle);
  });
  const sort = scanSorts[scanView.sort];
  return [...rows].sort((a, b) =>
    sort.of(a) - sort.of(b) || b.overall - a.overall || a.id.localeCompare(b.id));
}

/** The highlighted row: the operator's pick when it is still visible, otherwise
 *  the best row the current filter leaves on screen. */
const scanSelected = (scan: ScanState): ScoredModel | undefined => {
  const rows = scanRows(scan);
  return rows.find((row) => row.id === scanView.sel) ?? rows[0];
};

/**
 * One console window. Every band inside it is fixed except `.scan-scroll` and
 * `.scan-pane-body`, which are the only two things that ever scroll — so a step
 * that grows a row longer than the viewport still shows its header, its filters
 * and its status line at the same time as the data.
 */
function scanConsole(scan: ScanState): string {
  const hw = scan.hardware;
  const rows = scanRows(scan);
  const lanes = Object.entries(scan.lanes);
  const assigned = lanes.filter(([, lane]) => lane.primary).length;
  const hidden = scan.rows.length - rows.length;
  const flags = hw?.cpu.flags;
  const simd = flags
    ? Object.entries(flags).filter(([, on]) => on).map(([key]) => key.toUpperCase()).join(" ") || "none read"
    : "";
  const sort = scanSorts[scanView.sort];
  const selected = scanSelected(scan);
  const phase = scan.running ? "SCANNING" : scan.rows.length ? "READY" : "IDLE";
  // Which host the card is in is not decoration. Reading "GPU none detected"
  // next to a live 7/7 engine is how an operator concludes the scan is broken,
  // when the truth is that the card is on the inference host and the engine
  // already proved it is there.
  const cardHost = hw?.gpu_summary.best_card_host;
  const hostWord = cardHost === "inference" ? "inference host" : "this host";
  const remote = cardHost === "inference";
  return `<div class="scan-console" data-running="${scan.running ? "1" : "0"}">
    <div class="scan-term">
      <div class="scan-term-bar">
        <span class="scan-term-lamp" aria-hidden="true"></span>
        <span class="scan-term-title">KARKHANA HARDWARE TELEMETRY</span>
        <span class="scan-term-tag">SYS_PROBE_V2</span>
        <span class="scan-term-state">${phase}</span>
        <span class="scan-term-meta">[ ${hw ? escapeHtml(
          (hw.ollama.engine_host && hw.ollama.engine_host !== "this host"
            ? "ENGINE ON " + hw.ollama.engine_host + " &middot; " : "LOOPBACK ENGINE &middot; ")
          + "NO CATALOGUE") : "AWAITING PROBE"} ]</span>
        <button class="scan-rescan" data-action="machine-check"${scan.running ? " disabled" : ""}>${
          scan.lines.length || scan.running ? "RE-SCAN" : "RUN SCAN"}</button>
      </div>
      ${hw ? `<div class="scan-chips">
        <span class="scan-chip"><em>CPU</em><b>${escapeHtml(hw.cpu.name)}</b><i>${
          hw.cpu.physical_cores}P/${hw.cpu.logical_cores}T${simd ? ` &middot; ${simd}` : ""}</i></span>
        <span class="scan-chip"><em>RAM</em><b>${hw.memory.available_gb} GB free</b><i>of ${hw.memory.total_gb} GB</i></span>
        <span class="scan-chip" title="${escapeHtml(hw.gpu_summary.reason)}"><em>GPU</em><b${
          hw.gpu.length ? (remote ? ' class="ok"' : "") : ' class="warn"'}>${hw.gpu.length
            ? `${escapeHtml(hw.gpu[0]?.name ?? "accelerator")} &middot; ${hw.gpu_summary.max_vram_gb} GB VRAM`
            : "none detected"}</b><i>${hw.gpu.length ? `on ${hostWord}` : `lane ${escapeHtml(hw.gpu_summary.lane)}`}</i></span>
        <span class="scan-chip" title="${escapeHtml(hw.ollama.detail)}"><em>ENGINE</em><b${
          hw.ollama.reachable ? "" : ' class="warn"'}>${hw.ollama.reachable
            ? "ollama reachable" : "ollama unreachable"}</b><i>${
          hw.registry_match.pulled.length}/${hw.registry_match.models_approved} approved staged</i></span>
        <span class="scan-chip" title="${
          escapeHtml(hw.gpu_summary.effective?.reason ?? hw.gpu_summary.reason)}"><em>LANE</em><b class="${
          hw.gpu_summary.lane === "gpu" ? "ok" : ""}">${escapeHtml(hw.gpu_summary.lane.toUpperCase())}</b><i>${
          escapeHtml(hw.gpu_summary.effective?.source ?? "local probe")}</i></span>
        <span class="scan-chip"><em>DISK</em><b>${hw.disk.free_gb} GB free</b><i>of ${hw.disk.total_gb} GB</i></span>
      </div>` : ""}

      <div class="scan-filters">
        <label class="scan-field scan-field-search"><span class="scan-field-label">Search <em>/</em></span>
          <input id="scan-search" type="search" value="${escapeHtml(scanView.q)}" placeholder="model or provider&hellip;" autocomplete="off" spellcheck="false"></label>
        <button class="scan-field" data-scan-filter="fit"><span class="scan-field-label">Fit <em>f</em></span><b>${
          scanView.fit === "all" ? "All" : scanFit[scanView.fit]}</b><i>&#8645;</i></button>
        <button class="scan-field" data-scan-filter="staged"><span class="scan-field-label">Staged <em>a</em></span><b>${
          scanView.staged ? "Staged only" : "All"}</b><i>&#8645;</i></button>
        <button class="scan-field" data-scan-filter="lane"><span class="scan-field-label">Lane <em>l</em></span><b>${
          scanView.lane === "all" ? "All" : scanView.lane.toUpperCase()}</b><i>&#8645;</i></button>
        <button class="scan-field" data-scan-filter="sort"><span class="scan-field-label">Sort <em>s</em></span><b>${
          sort.label} ${sort.mark}</b><i>&#8645;</i></button>
        <button class="scan-field" data-scan-filter="pane"><span class="scan-field-label">Pane <em>p</em></span><b>${
          scanView.pane.toUpperCase()}</b><i>&#8645;</i></button>
      </div>
      <div class="scan-body">
        <div class="scan-scroll" id="scan-scroll">
          <div class="scan-count"><span>Models <b>(${rows.length}/${scan.rows.length})</b></span>
            <span class="scan-hidden">${hidden ? `${hidden} hidden by the filter bar` : ""}</span></div>

          ${rows.length ? `<div class="scan-table" role="table" aria-label="Every registry model, scored">
            <div class="scan-tr scan-thead" role="row">
              <span role="columnheader" aria-label="selection"></span>
              <span role="columnheader" class="scan-c-inst">Inst</span>
              <span role="columnheader" class="scan-c-model">Model</span>
              <span role="columnheader" class="scan-n scan-c-wts">Wts</span>
              <span role="columnheader" class="scan-n scan-c-score">Score</span>
              <span role="columnheader" class="scan-n scan-c-speed">Tok/s</span>
              <span role="columnheader" class="scan-c-quant">Quant</span>
              <span role="columnheader" class="scan-n scan-c-need">Need</span>
              <span role="columnheader" class="scan-n scan-c-mem">Mem&nbsp;%</span>
              <span role="columnheader" class="scan-n scan-c-ctx">Ctx</span>
              <span role="columnheader" class="scan-c-fit">Fit</span>
              <span role="columnheader" class="scan-c-use">Use&nbsp;case</span>
            </div>
            ${rows.map((row) => scanTableRow(row, selected?.id ?? null)).join("")}
          </div>` : `<p class="scan-empty">${scan.running
            ? "reading the registry and scoring every entry&hellip;"
            : "No registry model survived the filter bar. Clear the filters to see the rejected rows."}</p>`}
          ${lanes.length ? `<div class="scan-count"><span>Task lanes <b>(${assigned}/${lanes.length})</b></span>
            <span class="scan-count-note">primary and fallback chosen by the server</span></div>
          <div class="scan-table scan-lane-table" role="table" aria-label="Task class routing lanes">
            <div class="scan-tr scan-thead" role="row">
              <span role="columnheader">Task class</span>
              <span role="columnheader">Primary</span>
              <span role="columnheader">Fallback</span>
              <span role="columnheader">Why this lane</span>
            </div>
            ${lanes.map(([task, lane]) => `<div class="scan-tr scan-lane-row" role="row" data-empty="${
              lane.primary ? "0" : "1"}">
              <span class="scan-c-task" role="cell">${escapeHtml(task)}</span>
              <span class="scan-c-primary" role="cell">${lane.primary
                ? `<button class="scan-link" data-scan-row="${escapeHtml(lane.primary)}">${escapeHtml(lane.primary)}</button>`
                : `<b class="scan-none">none fits</b>`}</span>
              <span class="scan-c-fallback" role="cell">${lane.fallback ? escapeHtml(lane.fallback) : "&mdash;"}</span>
              <span class="scan-c-why" role="cell" title="${escapeHtml(lane.why)}">${escapeHtml(lane.why)}</span>
            </div>`).join("")}
          </div>` : ""}
        </div>
        <aside class="scan-pane">
          <div class="scan-tabs" role="tablist" aria-label="Console pane">
            <button class="scan-tab${scanView.pane === "fit" ? " active" : ""}" data-scan-pane="fit"
              role="tab" aria-selected="${scanView.pane === "fit"}">Fit</button>
            <button class="scan-tab${scanView.pane === "plan" ? " active" : ""}" data-scan-pane="plan"
              role="tab" aria-selected="${scanView.pane === "plan"}">Plan${scan.install.length ? ` ${scan.install.length}` : ""}</button>
            <button class="scan-tab${scanView.pane === "notes" ? " active" : ""}" data-scan-pane="notes"
              role="tab" aria-selected="${scanView.pane === "notes"}">Notes</button>
          </div>
          <div class="scan-pane-body" id="scan-pane">${scanPaneBody(scan)}</div>
        </aside>
      </div>
      ${scan.error ? `<div class="scan-error-banner"><span class="scan-error-prefix">FAULT</span> <span>${escapeHtml(scan.error)}</span></div>` : ""}
      <div class="scan-foot">
        <span class="scan-foot-sel">${scan.running
          ? `<i class="scan-caret" aria-hidden="true"></i>${escapeHtml(scan.lines[scan.lines.length - 1]?.text ?? "starting the probe")}`
          : selected ? `&#9656; ${escapeHtml(selected.id)}` : "&#9656; nothing selected"}</span>
        <span class="scan-foot-keys"><i>/</i>search &middot; <i>f</i>fit &middot; <i>a</i>staged
          &middot; <i>l</i>lane &middot; <i>s</i>sort &middot; <i>p</i>pane
          &middot; <i>&uarr;&darr;</i>select &middot; <i>r</i>re-scan</span>
        <span class="scan-foot-state">${phase.toLowerCase()} &middot; ${scan.rows.length} scored</span>
      </div>
    </div>
  </div>`;
}

/**
 * One row of the model table. The column set is fixed and every numeric cell is
 * right-aligned, so a column of scores reads as a column — which is the whole
 * reason a table beats a card grid for "which of these fits". `Mem %` is the one
 * cell allowed colour, because above 100 it is the number that explains a swap
 * verdict rather than a detail.
 */
function scanTableRow(row: ScoredModel, selected: string | null): string {
  const pct = memPct(row);
  const picked = row.id === selected;
  const note = row.missing_reason ?? (row.pulled ? "staged on this host" : "not staged");
  return `<div class="scan-tr${picked ? " picked" : ""}" role="row" data-scan-row="${escapeHtml(row.id)}"
    data-verdict="${row.verdict}" data-staged="${row.pulled ? "1" : "0"}" tabindex="0" aria-selected="${picked}">
    <span class="scan-c-cursor" role="cell" aria-hidden="true">${picked ? "&#9656;" : ""}</span>
    <span class="scan-c-inst" role="cell" title="${escapeHtml(note)}">${row.pulled ? "&#9679;" : "&#9675;"}</span>
    <span class="scan-c-model" role="cell" title="${escapeHtml(note)}">${escapeHtml(row.id)}</span>
    <span class="scan-n scan-c-wts" role="cell">${row.vram_gb.toFixed(1)}</span>
    <span class="scan-n scan-c-score" role="cell">${Math.round(row.overall)}</span>
    <span class="scan-n scan-c-speed" role="cell">${row.speed.tok_s ? row.speed.tok_s.toFixed(1) : "&mdash;"}</span>
    <span class="scan-c-quant" role="cell">${escapeHtml(row.quant)}</span>
    <span class="scan-n scan-c-need" role="cell">${row.memory.required_gb.toFixed(1)}</span>
    <span class="scan-n scan-c-mem" role="cell"${pct !== null && pct > 100 ? ' data-over="1"' : ""}>${
      pct === null ? "&mdash;" : `${pct}%`}</span>
    <span class="scan-n scan-c-ctx" role="cell"${row.context.fits === false ? ' data-tight="1"' : ""}
      title="${escapeHtml(typeof row.context.tokens === "number"
        ? `${row.context.tokens} tokens stated in the registry` : "context not stated in the registry")}">${
      ctxLabel(row.context.tokens)}</span>
    <span class="scan-c-fit" role="cell" data-verdict="${row.verdict}">${scanFit[row.verdict]}</span>
    <span class="scan-c-use" role="cell" title="${
      escapeHtml(row.capabilities.join(", ") || "no capability advertised")}">${
      escapeHtml(row.capabilities.join("+") || "\u2014")}</span>
  </div>`;
}

/** The side pane. `FIT` answers "why this number", `PLAN` answers "what do I
 *  type", `NOTES` is the transcript and the caveats — the three questions an
 *  operator actually has, instead of one long page holding all of them. */
const scanPaneBody = (scan: ScanState): string =>
  scanView.pane === "fit" ? scanFitPane(scan)
    : scanView.pane === "plan" ? scanPlanPane(scan) : scanNotesPane(scan);

/**
 * FIT pane: the selected row and the arithmetic behind its number.
 *
 * Every figure is a string the server produced — `basis`, `missing_reason`,
 * `lane` — and nothing here re-derives a score in the browser. A second
 * implementation would eventually disagree with the one that gates the run, and
 * the disagreement would surface as a support ticket rather than a bug.
 */
function scanFitPane(scan: ScanState): string {
  const row = scanSelected(scan);
  if (!row) {
    return `<div class="scan-pane-empty">No scored model to explain. Every registry entry is
      either filtered out above or was rejected before scoring.</div>`;
  }
  const pct = memPct(row);
  const provider = providerOf(row.id);
  // Written as the formula it is. A `memory 40% · speed 25% · quality 25% ·
  // context 10%` list wrapped inside a 330px pane and left a single orphan
  // token on the second line, which reads as a rendering fault rather than as a
  // statement about how the composite was built.
  const weights = Object.entries(scan.weights)
    .map(([axis, value]) => `${escapeHtml(axis.slice(0, 3))}&times;${value.toFixed(2)}`)
    .join(" + ");
  return `<div class="scan-pane-head">
      <b>${escapeHtml(row.id)}</b>
      <span class="scan-c-fit" data-verdict="${row.verdict}">${scanFit[row.verdict]}</span>
    </div>
    <dl class="scan-kv">
      <dt>Provider</dt><dd>${provider ? escapeHtml(provider) : "&mdash;"}</dd>
      <dt>Weights</dt><dd>${gbLabel(row.vram_gb)} &middot; ${escapeHtml(row.quant)}</dd>
      <dt>Lane</dt><dd>${escapeHtml(row.memory.lane.toUpperCase())}${
        pct === null ? "" : ` &middot; ${pct}% of the ${gbLabel(lanePoolGb(row))} pool`}</dd>
      <dt>Devices</dt><dd>${escapeHtml(row.devices.join(", ") || "unstated")}</dd>
      <dt>Capabilities</dt><dd>${escapeHtml(row.capabilities.join(", ") || "none advertised")}</dd>
      <dt>License</dt><dd>${escapeHtml(row.license || "unstated")}</dd>
      <dt>Staged</dt><dd>${row.pulled ? "yes" : escapeHtml(row.missing_reason ?? "no")}</dd>
    </dl>
    ${row.missing_reason ? `<p class="scan-flag">${escapeHtml(row.missing_reason)}</p>` : ""}
    <h5 class="scan-section">Score breakdown<em>${weights}</em></h5>
    <p class="scan-overall"><b>${row.overall.toFixed(1)}</b><em>/ 100</em></p>
    <div class="scan-axes">
      ${Object.entries(row.scores).map(([axis, value]) => `<span class="scan-bar">
        <em>${escapeHtml(axis.toUpperCase())}</em>
        <i class="scan-bar-track"><i class="scan-bar-fill" data-fill="${value}"></i></i>
        <small>${value}</small></span>`).join("")}
    </div>
    <h5 class="scan-section">Derivation</h5>
    <p class="scan-basis"><b>MEMORY</b> ${escapeHtml(row.memory.basis)}</p>
    <p class="scan-basis"><b>SPEED</b> ${escapeHtml(row.speed.basis)}</p>
    <p class="scan-basis"><b>QUALITY</b> ${escapeHtml(row.quality.basis)}</p>
    <p class="scan-basis"><b>CONTEXT</b> ${escapeHtml(row.context.basis)}</p>`;
}


/** PLAN pane: the offline staging protocol. The command IS the deliverable here
 *  — it is what an air-gapped operator has to type — so it is a code block with
 *  its size and its caveat beside it, not a sentence about staging. */
function scanPlanPane(scan: ScanState): string {
  if (!scan.install.length) {
    return `<div class="scan-pane-empty">${scan.running
      ? "Waiting for the recommendation pass to name the checkpoints to stage."
      : "Every model this host recommends is already staged, so there is nothing to pull."}</div>`;
  }
  return `<div class="scan-pane-head"><b>Offline checkpoint staging</b>
      <span class="scan-pane-tag">${scan.install.length} to pull</span></div>
    ${scan.install.map((row) => `<div class="scan-install-row">
      <code>${escapeHtml(row.command)}</code>
      <span class="scan-install-size">${gbLabel(row.size_gb)} &middot; ${escapeHtml(row.device)}</span>
      <i>${escapeHtml(row.note)}</i>
    </div>`).join("")}`;
}

/** NOTES pane: the transcript, the host's own readout and the calibration
 *  boundaries. This is where the six facts and their reasons went — a chip in
 *  the header can hold a value, but a reason needs a sentence, and one of them
 *  ("no accelerator detected") is the finding this whole step exists to
 *  produce. */
function scanNotesPane(scan: ScanState): string {
  const hw = scan.hardware;
  return `<pre class="scan-log" id="scan-log">${scan.lines.map((line) =>
      `<span class="scan-line k-${line.kind}"><i class="scan-mark" aria-hidden="true">${
        scanMark[line.kind]}</i><span class="scan-line-text">${escapeHtml(line.text)}</span></span>`).join("")}${
      scan.running ? `<span class="scan-line k-run"><i class="scan-mark" aria-hidden="true">${
        scanMark.run}</i><span class="scan-line-text"><i class="scan-caret"></i></span></span>` : ""}</pre>
    ${hw ? `<h5 class="scan-section">Host readout</h5>
    <dl class="scan-kv">
      <dt>Host</dt><dd>${escapeHtml(hw.host.platform)} ${escapeHtml(hw.host.release)} &middot; ${
        escapeHtml(hw.host.machine)}</dd>
      <dt>CPU</dt><dd>${escapeHtml(hw.cpu.name)}</dd>
      <dt>Memory</dt><dd>${hw.memory.available_gb} GB free of ${hw.memory.total_gb} GB</dd>
      <dt>Inference host</dt><dd>${escapeHtml(
        hw.gpu_summary.physical?.inference_host ?? "this host")} &mdash; probe: ${
        escapeHtml(hw.gpu_summary.physical?.inference_probe ?? "not attempted")}</dd>
      <dt>Accelerator</dt><dd>${hw.gpu.length
        ? escapeHtml(hw.gpu.map((card) => card.name).join(", ")) : "none detected"} &mdash; ${
        escapeHtml(hw.gpu_summary.reason)}</dd>
      <dt>Compute lane</dt><dd>${escapeHtml(hw.gpu_summary.lane.toUpperCase())} &mdash; ${
        escapeHtml(hw.gpu_summary.effective?.source ?? "local probe")}: ${
        escapeHtml(hw.gpu_summary.effective?.reason ?? hw.gpu_summary.reason)}</dd>
      <dt>Engine</dt><dd>${escapeHtml(hw.ollama.base)} &mdash; ${escapeHtml(hw.ollama.detail)}</dd>
      <dt>Disk</dt><dd>${hw.disk.free_gb} GB free of ${hw.disk.total_gb} GB</dd>
      <dt>Network</dt><dd>${escapeHtml(hw.network_access)}</dd>
      <dt>Probed</dt><dd>${escapeHtml(hw.detected_at)}</dd>
    </dl>` : ""}
    ${scan.limitations.length ? `<h5 class="scan-section">Calibration boundaries</h5>
    <ul class="scan-limits">${scan.limitations.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : ""}`;
}

// --- console interaction ----------------------------------------------------
/**
 * Cycle one filter field. The bar shows a caret glyph next to every cyclable
 * value because a filter that changes without saying so is indistinguishable
 * from a filter that is broken.
 */
function cycleScanFilter(field: "fit" | "staged" | "lane" | "sort" | "pane"): void {
  if (field === "fit") {
    scanView.fit = scanView.fit === "all" ? "recommended"
      : scanView.fit === "recommended" ? "fits_with_swap" : "all";
  } else if (field === "staged") {
    scanView.staged = !scanView.staged;
  } else if (field === "lane") {
    scanView.lane = scanView.lane === "all" ? "gpu" : scanView.lane === "gpu" ? "cpu" : "all";
  } else if (field === "sort") {
    const index = scanSortOrder.indexOf(scanView.sort);
    scanView.sort = scanSortOrder[(index + 1) % scanSortOrder.length] ?? "score";
  } else {
    scanView.pane = scanView.pane === "fit" ? "plan" : scanView.pane === "plan" ? "notes" : "fit";
  }
  render();
}

/** One click handler for the whole console: a filter field, a pane tab, or a
 *  row. Everything ends in a render so the table, the count line and the pane
 *  can never disagree about what is selected. */
function scanInteract(node: HTMLElement): void {
  const filter = node.dataset.scanFilter;
  if (filter) { cycleScanFilter(filter as "fit" | "staged" | "lane" | "sort" | "pane"); return; }
  const pane = node.dataset.scanPane;
  if (pane) { scanView.pane = pane as ScanPane; render(); return; }
  const row = node.dataset.scanRow;
  if (!row) return;
  scanView.sel = row;
  scanView.pane = "fit";
  render();
  growScanBars();
  pulseScanPane();
}

/**
 * The search field filters the rendered table in place. A render per keystroke
 * would tear the input out of the DOM and drop the caret, so the one control
 * that is used fastest in a console is the one control that is never rebuilt
 * while you type in it.
 */
function applyScanFilter(): void {
  const rows = scanRows(state.scan);
  const visible = new Set(rows.map((row) => row.id));
  for (const node of app.querySelectorAll<HTMLElement>("[data-scan-row].scan-tr")) {
    node.hidden = !visible.has(node.dataset.scanRow ?? "");
  }
  const count = app.querySelector<HTMLElement>(".scan-count b");
  if (count) count.textContent = `(${rows.length}/${state.scan.rows.length})`;
  const note = app.querySelector<HTMLElement>(".scan-hidden");
  if (note) {
    const hidden = state.scan.rows.length - rows.length;
    note.textContent = hidden ? `${hidden} hidden by the filter bar` : "";
  }
}

/** TUI key bindings, live only while the machine step is on screen. Every key
 *  here is printed inside the filter bar or the status line: a binding nobody
 *  can discover is not a feature. */
function scanKey(event: KeyboardEvent): boolean {
  if (!state.wizard || state.wizardStep !== 1 || !app.querySelector(".scan-console")) return false;
  const typing = event.target instanceof HTMLInputElement;
  if (typing) {
    // Inside the search field only Escape and Enter are ours; everything else
    // must reach the input, or the console is unusable for its main job.
    if (event.key === "Escape") { event.target.blur(); return true; }
    if (event.key === "Enter") { event.target.blur(); return true; }
    return false;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  const rows = Array.from(app.querySelectorAll<HTMLElement>("[data-scan-row].scan-tr"));
  const move = (delta: number): boolean => {
    if (!rows.length) return true;
    const current = rows.findIndex((row) => row.dataset.scanRow === scanView.sel);
    const index = Math.min(rows.length - 1, Math.max(0, (current < 0 ? 0 : current) + delta));
    scanView.sel = rows[index]?.dataset.scanRow ?? null;
    scanView.pane = "fit";
    render();
    growScanBars();
    return true;
  };
  switch (event.key) {
    case "/": app.querySelector<HTMLInputElement>("#scan-search")?.focus(); return true;
    case "f": cycleScanFilter("fit"); return true;
    case "a": cycleScanFilter("staged"); return true;
    case "l": cycleScanFilter("lane"); return true;
    case "s": cycleScanFilter("sort"); return true;
    case "p": cycleScanFilter("pane"); return true;
    case "r":
      if (!state.scan.running) { void runHardwareScan(); }
      return true;
    case "ArrowDown": case "j": return move(1);
    case "ArrowUp": case "k": return move(-1);
    default: return false;
  }
}

/** Append one console line, keeping the log pinned to the newest output. */
function scanSay(kind: ScanState["lines"][number]["kind"], text: string): void {
  state.scan = { ...state.scan, lines: [...state.scan.lines, { id: ++scanLineId, kind, text }].slice(-200) };
  render();
  const log = document.getElementById("scan-log");
  if (log) log.scrollTop = log.scrollHeight;
}

/**
 * Drive the streamed scan. Each server event becomes one console line, so the
 * operator watches the probe advance rather than staring at a spinner. A failed
 * step is printed as a failure and the scan stops —ƒ™ƒš¢ƒ¢ƒ¢¢š¬¡ƒš¬ƒ¢ƒ¢¢¬¡¬ƒš a partial report that looks
 * complete is worse than none.
 */
async function runHardwareScan(): Promise<void> {
  state.scan = { ...emptyScan(), running: true };
  // A new run starts on a clean console: no filter from the last one, the
  // transcript open, and the entrance allowed to play again.
  resetScanView();
  scanRevealed = false;
  scanSay("run", "karkhana scan --local --explain");
  try {
    for await (const event of api.scanHardware()) {
      if (event.type === "step") {
        scanSay("step", event.label);
      } else if (event.type === "detected") {
        const hw = event.hardware;
        state.scan = { ...state.scan, hardware: hw };
        scanSay(hw.gpu.length ? "ok" : "warn", hw.gpu.length
          ? `${hw.gpu.length} accelerator(s) on ${hw.gpu_summary.best_card_host === "inference" ? "inference host" : "this host"}, ${hw.gpu_summary.max_vram_gb} GB VRAM, lane=${hw.gpu_summary.lane}`
          : `no accelerator detected — lane=${hw.gpu_summary.lane} (${hw.gpu_summary.reason})`);
        scanSay(hw.ollama.reachable ? "ok" : "warn", hw.ollama.reachable
          ? `ollama reachable, ${hw.registry_match.pulled.length}/${hw.registry_match.models_approved} approved models present`
          : `ollama not reachable (${hw.ollama.detail}) — weights must be staged`);
      } else if (event.type === "recommendation") {
        state.scan = { ...state.scan, lanes: event.lanes, rows: event.rows,
                       weights: event.weights, limitations: event.limitations };
        // The first table worth reading is the ranking, so the console lands on
        // the best row's derivation rather than on the transcript that produced
        // it. The transcript is one keypress away and stays in the status line.
        scanView.pane = "fit";
        scanView.sel = event.rows.find((row) => row.verdict === "recommended")?.id
          ?? event.rows[0]?.id ?? null;
        const total = Object.keys(event.lanes).length;
        const named = Object.values(event.lanes).filter((lane) => lane.primary).length;
        scanSay(named ? "ok" : "warn",
          `${named}/${total} lane(s) assigned${total - named ? `, ${total - named} with no fitting model` : ""}`);
      } else if (event.type === "install_plan") {
        state.scan = { ...state.scan, install: event.rows };
        if (event.rows.length) scanSay("note", `${event.rows.length} checkpoint(s) to stage`);
      } else if (event.type === "done") {
        scanSay("ok", "complete — every figure in this console is an estimate, not a benchmark");
      }
    }
    state.scan = { ...state.scan, running: false };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    scanSay("bad", `scan failed: ${detail}`);
    state.scan = { ...state.scan, running: false, error: detail };
  }
  render();
}

function wizardView(): string {
  const step = state.wizardStep;
  return `<main class="wizard-shell">
    <aside class="wizard-rail">
      <a class="brand" href="#" aria-label="KARKHANA"><span class="brand-mark">K</span><span>KARKHANA</span></a>
      <p class="eyebrow">Workstation setup</p>
      <ol>${wizardMeta.map(([label, sub], index) => {
        const cls = index === step ? "current" : index < step ? "done" : "";
        // Every step is a button, not a static <li>. The rail is the fastest
        // route between steps and an operator who already knows this wizard
        // should not have to walk it five times. The current step stays a
        // non-interactive element so focus does not land somewhere inert.
        const inner = `<span>${String(index + 1).padStart(2, "0")}</span><div><b>${label}</b><small>${sub}</small></div>`;
        if (index === step) return `<li class="${cls}" aria-current="step">${inner}</li>`;
        return `<li class="${cls}"><button type="button" class="wizard-step-link"
          data-action="wizard-goto" data-step="${index}"
          aria-label="Go to step ${index + 1}: ${escapeHtml(label)}">${inner}</button></li>`;
      }).join("")}</ol>
      <p class="wizard-note">Everything on these screens is read from this machine. Nothing leaves it.</p>
    </aside>
    <section class="wizard-main" id="main">
      <div class="wizard-top"><span>Step ${step + 1} of ${wizardMeta.length}</span>
        <button class="text-button" data-action="wizard-finish-later">Skip for now ${icon("arrow")}</button></div>
      <div class="wizard-content anim" id="wizard-content" data-step="${step}">${wizardStepContent()}</div>
      <footer class="wizard-footer">
        <button class="ghost" data-action="wizard-back" ${step === 0 ? "disabled" : ""}>Back</button>
        <div><span class="save-state">All checks run locally</span>
        <button class="primary" data-action="wizard-next">${step === wizardMeta.length - 1 ? "Enter workstation" : "Continue"} ${icon("arrow")}</button></div>
      </footer>
    </section>
  </main>`;
}

function wizardStepContent(): string {
  const roles = selectableRoles();
  if (state.wizardStep === 0) return `<div class="step-intro">
    <p class="eyebrow">Operating contract</p>
    <h1>Set up the machine, not a black box.</h1>
    <p class="lede">KARKHANA inspects this host, fits a local model profile, and binds every run to a versioned role policy. Deliverables are files, answers cite their sources, and refusals are explicit.</p></div>`;
  if (state.wizardStep === 1) return `<div class="step-intro step-wide step-tight">
    <p class="eyebrow">Check your machine</p>
    <h1>Know what this host can actually run.</h1>
    <p class="lede">The probe is local and reports its own inputs. Fit is an estimate, not a benchmark &mdash; target validation happens on the deployment machine.</p>
    <p class="inline-note">This is the gate, not a suggestion: the device and VRAM budget it measures decide which
      checkpoints the router is allowed to choose, on every request. Step 4 only confirms what is already staged.</p>
    ${state.scan.lines.length || state.scan.running
      ? scanConsole(state.scan)
      : `<button class="secondary" data-action="machine-check">Run the local scan</button>`}
    </div>`;
  if (state.wizardStep === 2) return `<div class="step-intro step-wide">
    <p class="eyebrow">Workstation role</p>
    <h1>Choose the job, not a personality.</h1>
    <p class="lede">A role is a versioned server policy: allowed tools, data scope, citation rule, refusal behaviour, and autonomy level.</p>
    <div class="role-picker">${roles.map((role) => `
      <button class="role-option ${role.id === state.personaId ? "active" : ""}" data-persona="${escapeHtml(role.id)}">
        <span class="role-avatar">${escapeHtml(role.title.slice(0, 2).toUpperCase())}</span>
        <div><b>${escapeHtml(role.title)}</b><small>${escapeHtml(role.subtitle)}</small></div>
        <em>${escapeHtml(role.autonomy)}</em>
      </button>`).join("") || "<p class='inline-note'>No selectable role is assigned to this account yet.</p>"}</div></div>`;
  if (state.wizardStep === 3) return provisionStep();
  return `<div class="step-intro">
    <p class="eyebrow">Guardrails</p>
    <h1>Confirm the boundary before the first run.</h1>
    <div class="guardrail-table">
      <div><span>Cloud model fallback</span><b>FORBIDDEN</b><small>Product rule</small></div>
      <div><span>Telemetry</span><b>DISABLED</b><small>Product rule</small></div>
      <div><span>Sandbox network</span><b>NONE</b><small>Required policy</small></div>
      <div><span>Host egress enforcement</span><b>UNVERIFIED HERE</b><small>Run the drill in Govern</small></div>
      <div><span>Human sign-off</span><b>REQUIRED</b><small>All current roles are L1</small></div>
    </div>
    <label class="confirm-check"><input type="checkbox" id="wizard-confirm">
      <span>I understand this workstation reports unverified controls as unverified, and that generated documents require human review and signature.</span></label></div>`;
}

/**
 * Enter a wizard step, loading whatever that step displays before it renders.
 *
 * Shared by Continue/Back and by the rail, because a step that renders before
 * its data arrives shows a lie: the machine step without a probe is an empty
 * card, and the models step without a registry is an empty table. Jumping
 * straight to step 4 must fetch the registry exactly as Continue does.
 */
async function gotoWizardStep(target: number): Promise<void> {
  const next = Math.min(wizardMeta.length - 1, Math.max(0, target)) as typeof state.wizardStep;
  if (next === state.wizardStep) return;
  if (next === 1 && !state.machine) await refreshMachine();
  if (next === 2 && !state.personaId) {
    const first = selectableRoles()[0];
    if (first) state.personaId = first.id;
  }
  if (next === 3 && !state.registry) await refreshRegistry();
  state.wizardStep = next;
  render();
}

/**
 * Step 4 — confirm the provisioning decision, after step 2 measured the host.
 *
 * The division of labour is the point. Step 2 is a gate: its probe decides which
 * device lane the router may use on *every* request, so skipping it does not
 * stop the router picking, it just stops the router being told what is allowed.
 * This step is a checklist: which recommended checkpoints are actually on disk,
 * and a recorded decision to accept or override that recommendation.
 *
 * It deliberately does not download anything. The PS describes an air-gapped
 * deployment, so weights are staged from an offline bundle on a connected
 * staging host; a pull button here would contradict the product's own claim and
 * would also fail on a small disk. Missing rows carry the exact command so the
 * operator can stage them out of band.
 */
function provisionStep(): string {
  const advice = state.registry?.model_advice ?? [];
  const pulled = new Set(state.registry?.inference.models_pulled ?? []);
  // Recommended = the probe says this host should use it. Ordering is the
  // server's, so the browser never re-ranks the pool.
  const recommended = advice.filter((row) => row.verdict === "recommended"
    || row.verdict === "fits_with_swap");
  const others = advice.filter((row) => !recommended.includes(row));
  // Staging commands come from the scan's install plan, already computed
  // server-side. If the scan has not run, there is no command to show and the
  // row says so rather than inventing one.
  const planFor = new Map(state.scan.install.map((row) => [row.id, row]));
  const wanted = state.provision === "override"
    ? advice.map((row) => row.id)
    : recommended.map((row) => row.id);

  const row = (item: ModelAdvice): string => {
    const staged = pulled.has(item.id);
    const plan = planFor.get(item.id);
    return `<div class="fit-row">
      <div><b>${escapeHtml(item.id)}</b>
        <small>${escapeHtml(item.license)} &middot; ${item.vram_gb} GB &middot; ${escapeHtml(item.devices.join(" / "))}</small></div>
      <div class="fit-reason">
        <span class="fit ${item.verdict === "recommended" ? "fits" : item.verdict === "fits_with_swap" ? "swap" : "outside"}">${escapeHtml(item.reason)}</span>
        <span class="stage-state ${staged ? "ready" : "missing"}">${staged ? "Staged" : "Not staged"}</span>
        ${!staged && plan ? `<code class="stage-cmd">${escapeHtml(plan.command)}</code>` : ""}
        ${!staged && !plan ? '<small class="stage-hint">Run the local scan on step 2 for the staging command.</small>' : ""}
      </div>
    </div>`;
  };

  return `<div class="step-intro step-wide">
    <p class="eyebrow">Provisioning</p>
    <h1>Confirm what this host will run.</h1>
    <p class="lede">Step 2 measured this machine and set the budget the router obeys on every request.
      This step only confirms which of the recommended checkpoints are already on disk.</p>
    ${recommended.length ? `<div class="fit-table">
      <div class="fit-head"><span>Recommended for this host</span><span>Verdict &amp; staging</span></div>
      ${recommended.map(row).join("")}
    </div>` : '<p class="inline-note">Nothing is recommended yet. Run the local scan on step 2, or check the Models tab for the full pool.</p>'}
    ${others.length ? `<details class="fit-more">
      <summary>${others.length} other registered checkpoint${others.length === 1 ? "" : "s"}</summary>
      <div class="fit-table">${others.map(row).join("")}</div>
    </details>` : ""}
    <div class="provision-actions">
      <button class="primary" data-action="provision-accept" ${state.provision === "accepted" ? 'data-done="1"' : ""}>Accept the recommendation</button>
      <button class="secondary" data-action="provision-override" ${state.provision === "override" ? 'data-done="1"' : ""}>Use the pre-staged set instead</button>
    </div>
    <p class="inline-note" id="provision-status">${state.provision === "override"
      ? `Recorded as an override: the router will use the staged set (${escapeHtml(wanted.join(", ")) || "nothing staged yet"}) rather than what the probe recommended. The decision is in the evidence ledger.`
      : state.provision === "accepted"
        ? `Recorded: the router will use the probe's recommendation.`
        : "Either choice is recorded in the evidence ledger. Nothing is downloaded from here &mdash; this deployment stages weights from an offline bundle on a connected staging host."}</p>
  </div>`;
}

function bindWizard(): void {
  app.querySelector<HTMLButtonElement>('[data-action="wizard-back"]')
    ?.addEventListener("click", () => {
      state.wizardStep = Math.max(0, state.wizardStep - 1) as typeof state.wizardStep;
      render();
    });
  // The rail: jump straight to any other step. Delegated on the rail itself so
  // the listeners survive the re-render that follows every step change.
  app.querySelector(".wizard-rail")?.addEventListener("click", (event) => {
    const node = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '[data-action="wizard-goto"]');
    const index = Number(node?.dataset.step);
    if (!node || !Number.isInteger(index)) return;
    event.preventDefault();
    void gotoWizardStep(index);
  });
  app.querySelector<HTMLButtonElement>('[data-action="wizard-next"]')
    ?.addEventListener("click", async () => {
      if (state.wizardStep === wizardMeta.length - 1) {
        const confirmed = app.querySelector<HTMLInputElement>("#wizard-confirm")?.checked;
        if (!confirmed) { toast("Confirm the guardrail acknowledgement to continue.", "warn"); return; }
        
        try {
          await api.sealSetup();
        } catch (e) {
          console.error("Failed to seal setup", e);
        }
        
        state.wizard = false;
        sessionStorage.setItem(ONBOARDING_KEY, "1");
        render();
        return;
      }
      await gotoWizardStep(state.wizardStep + 1);
    });
  app.querySelector<HTMLButtonElement>('[data-action="wizard-finish-later"]')
    ?.addEventListener("click", () => {
      state.wizard = false;
      sessionStorage.setItem(ONBOARDING_KEY, "1");
      render();
    });
  // Provisioning decision. Recorded server-side in the audit trail, because
  // "we bypassed the recommendation" should be evidence, not a silent default.
  // A failed write leaves the choice unrecorded and says so, rather than
  // claiming a decision the ledger does not actually contain.
  for (const action of ["provision-accept", "provision-override"] as const) {
    app.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)
      ?.addEventListener("click", async () => {
        const choice = action === "provision-accept" ? "accepted" : "override";
        const advice = state.registry?.model_advice ?? [];
        const models = choice === "override"
          ? advice.map((row) => row.id)
          : advice.filter((row) => row.verdict === "recommended"
            || row.verdict === "fits_with_swap").map((row) => row.id);
        try {
          await api.recordProvision(choice, models);
          state.provision = choice;
          toast(choice === "accepted"
            ? "Recommendation accepted and recorded."
            : "Override recorded. The router will use the staged set.", "info");
        } catch (error) {
          const { message } = errorText(error);
          toast(`Could not record the decision: ${message}`, "warn");
        }
        render();
      });
  }
}

// --- data loading -----------------------------------------------------------
async function loadWorkspace(): Promise<void> {
  const results = await Promise.allSettled([
    api.roles("assigned"), api.registry(), api.system(), api.artifacts(),
    api.audit(), api.verifyAudit(), api.activity({ limit: 40 }),
  ]);
  const [roles, registry, machine, artifacts, audit, auditState, activity] = results;
  if (roles.status === "fulfilled") state.roles = roles.value.roles;
  if (registry.status === "fulfilled") state.registry = registry.value;
  if (machine.status === "fulfilled") state.machine = machine.value;
  if (artifacts.status === "fulfilled") state.artifacts = artifacts.value.artifacts;
  if (audit.status === "fulfilled") state.audit = audit.value.records;
  if (auditState.status === "fulfilled") state.auditState = auditState.value;
  if (activity.status === "fulfilled") state.activity = activity.value.activity;

  for (const result of results) {
    if (result.status === "rejected") {
      const { message } = errorText(result.reason);
      setNotice({ tone: "warn", text: `Some workspace data could not be loaded: ${message}` });
      break;
    }
  }
  // Stale persona repair: never leave the operator stuck with a dead role id.
  const selectable = selectableRoles();
  if (!state.personaId || !selectable.some((role) => role.id === state.personaId)) {
    state.personaId = selectable[0]?.id;
  } else if (currentRole()?.selectable === false) {
    state.personaId = selectable[0]?.id;
  }
  // History and destination folders are optional conveniences, so they load
  // outside the allSettled batch above: a refusal here must not raise the
  // "some workspace data could not be loaded" notice for the whole workbench.
  await refreshConversations();
  await refreshOutputFolders();
}

async function refreshRoles(): Promise<void> {
  try {
    const [assigned, all] = await Promise.all([api.roles("assigned"), api.roles("all")]);
    state.roles = assigned.roles;
    state.roleDiagnostics = all.diagnostics ?? [];
    state.rolesDir = "roles";
    const selectable = selectableRoles();
    if (!selectable.some((role) => role.id === state.personaId)) {
      state.personaId = selectable[0]?.id;
    }
    render();
    toast("Role folders re-scanned.");
  } catch (error) {
    const { message } = errorText(error);
    toast(message, "bad");
  }
}

async function refreshRegistry(): Promise<void> {
  try { state.registry = await api.registry(); } catch (error) {
    const { message } = errorText(error);
    toast(`Registry unavailable: ${message}`, "warn");
  }
}

async function refreshMachine(): Promise<void> {
  try { state.machine = await api.system(); } catch (error) {
    const { message } = errorText(error);
    toast(`Machine probe failed: ${message}`, "warn");
  }
}

async function refreshArtifacts(): Promise<void> {
  try { state.artifacts = (await api.artifacts()).artifacts; } catch (error) {
    const { message } = errorText(error);
    toast(`Artifacts unavailable: ${message}`, "warn");
  }
}

async function refreshAudit(): Promise<void> {
  try {
    const [records, verification] = await Promise.all([api.audit(), api.verifyAudit()]);
    state.audit = records.records;
    state.auditState = verification;
  } catch (error) {
    const { message } = errorText(error);
    toast(`Audit unavailable: ${message}`, "warn");
  }
}

// --- run flow ---------------------------------------------------------------
/**
 * Persist one turn of a run.
 *
 * Failures are swallowed on purpose. History is a convenience, and a run that
 * produced a real answer must not be reported as failed because the
 * transcript could not be written. The audit trail is the record that counts;
 * this is the operator's scrollback.
 */
async function saveTurn(role: "user" | "assistant", content: string,
                        kind = "text"): Promise<void> {
  if (!state.conversationId || !content) return;
  try {
    await api.saveTurn(state.conversationId, { role, content, kind });
  } catch {
    /* non-fatal: the run itself already succeeded */
  }
}

async function ensureConversation(title: string): Promise<void> {
  if (state.conversationId) return;
  try {
    const record = await api.newConversation({
      title: title.slice(0, 120), persona: state.personaId ?? "",
      attachments: state.attachments,
    });
    state.conversationId = record.id;
  } catch {
    /* non-fatal: the run proceeds without a history entry */
  }
}

async function refreshConversations(): Promise<void> {
  try {
    state.conversations = (await api.conversations()).conversations;
  } catch {
    /* the list is optional; a failure must not break the workbench */
  }
}

async function refreshOutputFolders(): Promise<void> {
  try {
    const result = await api.outputFolders();
    state.outputFolders = result.folders;
  } catch {
    /* the picker falls back to the output root */
  }
}

/**
 * Open a past session, the way Zed switches threads and Cline loads a task.
 *
 * The whole session comes back: the stored run's routing decision, plan, tool
 * observations and final answer re-render as a timeline, not as a bare
 * transcript. That is the difference between a history log and a session.
 *
 * Two things are deliberately NOT done here. The transcript is never fed into
 * the next prompt -- the agent loop is stateless by design, and a run that
 * silently carried prior turns would stop being reproducible, which is the
 * property the audit chain depends on. And the record is never adopted as the
 * write target: the open-for-reading id (`replayId`) is kept separate from
 * `conversationId`, so the next run creates its own record instead of
 * appending to this one. The composer is disabled while a session is open,
 * which is what Zed and Cline both do to keep the restored state unambiguous.
 */
async function openConversation(id: string): Promise<void> {
  try {
    const record = await api.conversation(id);
    state.replayId = record.id;
    state.replay = {
      title: record.title,
      persona: record.persona,
      messages: record.messages ?? [],
    };
    // The run record is what makes this a session rather than a transcript. An
    // older record may not have one, and that is stated rather than faked.
    state.sessionRun = record.run;
    state.sessionOpen = true;
    // Go to the Work tab, because that is where the restored session renders.
    // Opening a record and staying on the list leaves the operator staring at
    // the thing they just clicked without seeing it.
    state.tab = "work";
    render();
    announce(record.run
      ? `Opened session ${record.title}. ${record.run.event_count} recorded event(s).`
      : `Opened ${record.title}. No run record was stored for it.`);
  } catch (error) {
    const { message } = errorText(error);
    toast(`Could not open that session: ${message}`, "bad");
  }
}

/** Close the restored session and return to an empty workbench. */
function closeReplay(): void {
  state.replayId = undefined;
  state.replay = undefined;
  state.sessionRun = undefined;
  state.sessionOpen = false;
  render();
  announce("Session closed.");
}

/**
 * Start a brand-new session: its own record, no restored run.
 *
 * Split out from the click handler so "New session" in the rail, in the banner
 * and on the History page cannot drift apart.
 */
function newRun(): void {
  state.conversationId = undefined;
  state.replayId = undefined;
  state.replay = undefined;
  state.sessionRun = undefined;
  state.sessionOpen = false;
  state.attachments = [];
  state.stepBudget = undefined;
  state.stepBudgetApplied = undefined;
  state.stepBudgetSource = undefined;
  resetRun();
  state.tab = "work";
  render();
  app.querySelector<HTMLTextAreaElement>("#prompt")?.focus();
  announce("New session started.");
}

/** Rename a session. Names outlive the prompt that created them. */
async function renameConversation(id: string): Promise<void> {
  const current = state.conversations.find((item) => item.id === id);
  const requested = window.prompt(
    "Name this session.", current?.title ?? "");
  if (requested === null) return;
  const title = requested.trim();
  if (!title || title === current?.title) return;
  try {
    await api.renameConversation(id, title);
    // Update locally too, so the rail updates without a full refetch round trip.
    state.conversations = state.conversations.map((item) =>
      item.id === id ? { ...item, title } : item);
    if (state.replayId === id && state.replay) state.replay = { ...state.replay, title };
    toast(`Renamed to "${title}".`);
    announce(`Session renamed to ${title}.`);
  } catch (error) {
    const { message } = errorText(error);
    toast(`Could not rename: ${message}`, "bad");
  }
  render();
}

async function startRun(text: string): Promise<void> {
  const role = currentRole();
  if (!role || state.running) return;
  // Read the live control rather than trusting a mirrored copy: the number input
  // is the source of truth while the operator is typing in it.
  state.stepBudget = readStepBudgetInput(role.loop_budget.steps);
  resetRun();
  state.running = true;
  state.stepBudgetApplied = undefined;
  state.stepBudgetSource = undefined;
  // A run always opens a conversation, so the transcript is there to read back
  // even if the operator never touches the history list.
  await ensureConversation(text);
  await saveTurn("user", text);
  render();
  announce(`Run started on ${role.title}.`);
  await consumeStream(api.run({
    text, persona: role.id, model: state.model, attachments: state.attachments,
    // Omitted when undefined so the server falls back to the role's own budget
    // rather than being handed an explicit number the operator never chose.
    ...(state.stepBudget !== undefined ? { step_budget: state.stepBudget } : {}),
  }));
  await refreshConversations();
}

/** The composer's step-budget field, clamped to the role ceiling. */
function readStepBudgetInput(ceiling: number): number | undefined {
  return requestedStepBudget(
    app.querySelector<HTMLInputElement>("#step-budget")?.value ?? "", ceiling);
}

async function decidePlan(decision: "approve" | "deny"): Promise<void> {
  const plan = state.pendingPlan;
  if (!plan || state.running) return;
  state.planNote = app.querySelector<HTMLInputElement>("#plan-note")?.value ?? "";
  // Steps the operator unticked are dropped here rather than sent as empty
  // text: the server receives a shorter plan, and its pre-flight re-check
  // re-validates that reduced plan against the budget and tool grants. A
  // checkbox is the only difference between "edit this step" and "do not run
  // this step", so the two controls cannot be confused.
  const unticked = new Set(
    Array.from(app.querySelectorAll<HTMLInputElement>(".plan-step-on"))
      .filter((input) => !input.checked)
      .map((input) => input.dataset.planOn ?? ""),
  );
  const steps = plan.allow_step_editing
    ? Array.from(app.querySelectorAll<HTMLInputElement>(".plan-step-input"))
        .filter((input) => !unticked.has(input.dataset.planStep ?? ""))
        .map((input) => input.value.trim()).filter(Boolean)
    : undefined;
  if (plan.allow_step_editing && steps && !steps.length) {
    toast("Untick at least one step, or deny the plan.", "bad");
    announce("Every step was unticked, so there is nothing to run.", true);
    return;
  }
  state.pendingPlan = undefined;
  state.running = true;
  state.events = [];
  // The gate's own budget field wins when it was filled in, clamped to the role
  // ceiling the plan event reported. Blank means "keep what you were shown".
  const gateBudget = requestedStepBudget(
    app.querySelector<HTMLInputElement>("#plan-step-budget")?.value ?? "",
    plan.budget.role_ceiling_steps ?? plan.budget.steps);
  render();
  announce(decision === "approve" ? "Plan approved. Governed loop starting." : "Plan denied. Nothing was executed.");
  await consumeStream(api.decidePlan({
    run_id: plan.run_id, decision,
    ...(steps && steps.length ? { steps } : {}),
    ...(state.planNote ? { note: state.planNote } : {}),
    ...(gateBudget !== undefined ? { step_budget: gateBudget } : {}),
  }));
}

async function consumeStream(stream: AsyncGenerator<RunEvent>): Promise<void> {
  runController = new AbortController();
  let finalAnswer: string | undefined;
  let grounded: boolean | undefined;
  try {
    for await (const event of stream) {
      if (event.type === "plan" && event.requires_approval) {
        state.pendingPlan = {
          run_id: event.run_id, steps: event.steps, gate: event.gate,
          task_class: event.task_class, model: event.model,
          allow_step_editing: event.allow_step_editing, budget: event.budget,
          ...(event.preflight
            ? { preflight: event.preflight as NonNullable<PendingPlan["preflight"]> }
            : {}),
          note: event.note,
        };
        // Record what the server actually applied. The operator's request and the
        // enforced number can differ, and the UI must not claim otherwise.
        state.stepBudgetApplied = event.budget.steps;
        state.stepBudgetSource = event.budget.step_budget_source;
        state.running = false;
        announce(
          event.preflight?.verdict === "blocked"
            ? "Plan cannot run as written. Edit the steps or deny it."
            : "Plan ready for your decision.",
          true,
        );
      } else {
        if (event.type === "router") state.router = event;
        if (event.type === "awaiting_approval") {
          state.running = false;
          updateStage();
          continue;
        }
        if (event.type === "step") {
          // The step event carries the budget the loop is really running under,
          // which is the authority if a clamp happened after the plan was shown.
          const budget = event.budget as { max_steps?: number; step_budget_source?: string } | undefined;
          if (budget?.max_steps) state.stepBudgetApplied = budget.max_steps;
          if (budget?.step_budget_source) state.stepBudgetSource = budget.step_budget_source;
        }
        if (event.type === "final") {
          finalAnswer = String(event.answer ?? "");
          grounded = Boolean(event.grounded);
        }
        state.events.push(event);
      }
      updateStage();
    }
  } catch (error) {
    if ((error as Error).name !== "AbortError") {
      const { message, next } = errorText(error);
      state.events.push({ type: "error", code: "STREAM_FAILED", error: message, next: next ?? undefined });
      updateStage();
      announce(`Run failed: ${message}`, true);
    }
  } finally {
    state.running = false;
    state.answer = finalAnswer;
    state.grounded = grounded;
    runController = undefined;
    updateStage();
    void refreshArtifacts();
    void refreshAudit();
    void api.activity({ limit: 40 }).then((activity) => { state.activity = activity.activity; });
    // The answer is the last thing a run produced, so it is the last thing
    // written to the transcript. Saved after the stream closes because only
    // then is the final text known.
    if (finalAnswer) void saveTurn("assistant", finalAnswer, "final");
    // Store the whole run, not just the prose. Without this a reopened session
    // is a transcript with no routing decision, plan or tool observations in
    // it, which is not the session the operator remembers running.
    void saveRunRecord();
    announce(state.pendingPlan ? "Waiting for a plan decision." : "Run complete.");
    render();
  }
}

/**
 * Persist the run against its session so it can be reopened in full.
 *
 * A snapshot for read-back, never an authority: the hash-chained audit trail is
 * what proves what ran. Failures are swallowed for the same reason saveTurn's
 * are -- a run that produced a real answer must not be reported as failed
 * because its history copy could not be written.
 */
async function saveRunRecord(): Promise<void> {
  if (!state.conversationId || !state.events.length) return;
  const router = state.events.find((event) => event.type === "router");
  const plan = state.events.find((event) => event.type === "plan");
  try {
    await api.saveRun(state.conversationId, {
      run_id: state.runId ?? String(router?.run_id ?? ""),
      persona: state.personaId ?? "",
      task_class: String(router?.task_class ?? plan?.task_class ?? ""),
      model: String(router?.model ?? plan?.model ?? state.model),
      plan: (plan?.steps as string[] | undefined) ?? (router?.plan ?? []),
      artifacts: state.artifacts.map((item) => item.name),
      output_folder: state.outputFolder,
      events: state.events,
      budget: (state.pendingPlan?.budget ?? {}) as Record<string, unknown>,
      grounded: state.grounded ?? null,
    });
  } catch {
    /* non-fatal: the run already produced its answer */
  }
}

/** Update only the run stage + inspector during streaming; keeps composer text. */
function updateStage(): void {
  if (state.auth !== "ready" || state.wizard) return;
  const stage = app.querySelector<HTMLElement>(".run-stage");
  if (!stage) { render(); return; }
  stage.className = `run-stage ${state.events.length || state.pendingPlan ? "has-events" : "empty"}`;
  stage.innerHTML = state.pendingPlan
    ? planCard(state.pendingPlan)
    : state.events.length ? timelineView()
    : "";
  const progress = state.running
    ? '<div class="run-progress"><i></i><span>Local agent is working</span></div>' : "";
  stage.insertAdjacentHTML("beforeend", progress);
  const inspector = app.querySelector<HTMLElement>(".inspector");
  if (inspector) {
    // The model selector now lives in the inspector, and this swap replaces the
    // whole element. Without this, opening the dropdown while a run streams
    // snaps it shut under the operator's cursor, because the focused node is
    // destroyed mid-interaction. The rebuilt select already carries the value
    // from state.model, so restoring focus is enough.
    const modelFocused = inspector.contains(inspector.ownerDocument.activeElement)
      && inspector.ownerDocument.activeElement?.id === "model-select";
    inspector.outerHTML = inspectorView();
    if (modelFocused) {
      app.querySelector<HTMLSelectElement>("#model-select")?.focus({ preventScroll: true });
    }
  }
  animateIn(Array.from(stage.querySelectorAll(".timeline-item:not(.seen), .plan-card")));
  stage.querySelectorAll(".timeline-item").forEach((item) => item.classList.add("seen"));
  const stream = app.querySelector<HTMLElement>(".run-stage");
  if (stream) stream.scrollTop = stream.scrollHeight;
}

// --- delegated events -------------------------------------------------------
app.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const actionNode = target.closest<HTMLElement>("[data-action],[data-tab],[data-quick],[data-persona],[data-download],[data-remove-attachment],[data-goto-work],[data-auth-tab],[data-scan-filter],[data-scan-pane],[data-scan-row],[data-open-conversation],[data-delete-conversation],[data-rename-conversation]");
  if (!actionNode) return;
  void handleClick(actionNode, event);
});

async function handleClick(node: HTMLElement, event: MouseEvent): Promise<void> {
  const action = node.dataset.action;
  const tab = node.dataset.tab as Tab | undefined;
  try {
    if (node.dataset.scanFilter || node.dataset.scanPane || node.dataset.scanRow) {
      scanInteract(node);
      return;
    }
    if (node.dataset.authTab) {
      // Guard the same way the tab strip is rendered: a stale "setup" click
      // must never put the operator on a form the server will reject.
      const wanted = node.dataset.authTab === "setup" ? "setup" : "login";
      state.auth = wanted === "setup" && !state.setupRequired ? "login" : wanted;
      render();
      return;
    }
    if (tab) {
      state.tab = tab;
      state.mobilePanel = null;
      render();
      app.querySelector<HTMLElement>("#main")?.focus({ preventScroll: true });
      animateIn(Array.from(app.querySelectorAll(".main-view .timeline-item, .main-view .machine-card, .main-view .role-card, .main-view .panel")));
      return;
    }
    if (node.dataset.quick !== undefined) {
      const prompt = node.dataset.quick;
      const textarea = app.querySelector<HTMLTextAreaElement>("#prompt");
      if (textarea && prompt) {
        textarea.value = prompt;
        state.tab = "work";
        render();
        const fresh = app.querySelector<HTMLTextAreaElement>("#prompt");
        if (fresh) { fresh.value = prompt; fresh.focus(); }
      }
      return;
    }
    if (node.dataset.persona) {
      state.personaId = node.dataset.persona;
      render();
      return;
    }
    if (node.dataset.download) {
      const artifact = state.artifacts.find((item) => item.artifact_id === node.dataset.download);
      if (artifact) {
        await api.downloadArtifact(artifact);
        toast(`Saved ${artifact.name}`);
      }
      return;
    }
    if (node.dataset.removeAttachment) {
      state.attachments = state.attachments.filter(
        (item) => item.id !== node.dataset.removeAttachment);
      render();
      return;
    }
    if (node.dataset.openConversation) {
      await openConversation(node.dataset.openConversation);
      return;
    }
    if (node.dataset.renameConversation) {
      await renameConversation(node.dataset.renameConversation);
      return;
    }
    if (node.dataset.deleteConversation) {
      const id = node.dataset.deleteConversation;
      state.conversations = state.conversations.filter((item) => item.id !== id);
      if (state.replayId === id) {
        state.replayId = undefined;
        state.replay = undefined;
        state.sessionRun = undefined;
        state.sessionOpen = false;
      }
      if (state.conversationId === id) { state.conversationId = undefined; }
      render();
      try {
        await api.deleteConversation(id);
        toast("Conversation deleted.");
      } catch (error) {
        const { message } = errorText(error);
        toast(`Could not delete: ${message}`, "bad");
        await refreshConversations();
      }
      return;
    }
    if (node.dataset.gotoWork !== undefined) { state.tab = "work"; render(); return; }
    switch (action) {
      case "plan-approve": await decidePlan("approve"); return;
      case "plan-deny": await decidePlan("deny"); return;
      case "new-folder": {
        const requested = window.prompt(
          "Name the destination folder for this run's deliverables.\n"
          + "It is created by the server inside workspace/outputs.");
        if (requested === null) return;
        const name = requested.trim();
        if (!name) return;
        state.folderBusy = true;
        try {
          await api.createOutputFolder(name);
          state.outputFolder = name;
          await refreshOutputFolders();
          toast(`Deliverables will be written to workspace/outputs/${name}/`);
          announce(`Destination set to ${name}.`);
        } catch (error) {
          const { message, next } = errorText(error);
          toast(next ? `${message} — ${next}` : message, "bad");
          announce(`Folder refused: ${message}`, true);
        } finally {
          state.folderBusy = false;
        }
        render();
        return;
      }
      case "new-conversation": newRun(); return;
      case "close-replay": closeReplay(); return;
      case "refresh-conversations": await refreshConversations(); render(); return;
      case "open-files": state.tab = "files"; await refreshArtifacts(); render(); return;
      case "refresh-artifacts": await refreshArtifacts(); render(); toast("Deliverables refreshed."); return;
      case "refresh-roles": await refreshRoles(); return;
    case "open-foundry": await openFoundry(); return;
    case "close-foundry": closeFoundry(); return;
    case "foundry-next": state.foundry.step = "grants"; render(); return;
    case "foundry-back":
      state.foundry.step = state.foundry.step === "review" ? "grants" : "identity";
      render(); return;
    case "foundry-compile": await compileRole(); return;
    case "foundry-install": await installRole(); return;
    case "approve-role": {
      const roleId = node.dataset.roleId;
      if (roleId) await approveRole(roleId);
      return;
    }
      case "machine-check": await runHardwareScan(); return;
      case "wizard-open": state.wizard = true; state.wizardStep = 0; render(); return;
      case "drill": {
        setNotice(undefined);
        toast("Running the fixed egress drill…");
        state.drill = await api.drill();
        render();
        announce(`Egress drill verdict: ${state.drill.verdict}.`);
        return;
      }
      case "verify-audit": await refreshAudit(); render(); toast(state.auditState?.valid ? "Chain verified." : "Verification FAILED —ƒ™ƒš¢ƒ¢ƒ¢¢š¬¡ƒš¬ƒ¢ƒ¢¢¬¡¬ƒš see the ledger.", state.auditState?.valid ? "info" : "bad"); return;
      case "checkpoint":
        state.checkpoint = await api.checkpoint();
        render();
        toast("Server checkpoint recorded.");
        return;
      case "toggle-explorer":
        state.mobilePanel = state.mobilePanel === "explorer" ? null : "explorer";
        render();
        return;
      case "toggle-rail-context":
        state.railContext = !state.railContext;
        sessionStorage.setItem("karkhana_rail_l", state.railContext ? "1" : "0");
        render();
        return;
      case "toggle-rail-inspector":
        state.railInspector = !state.railInspector;
        sessionStorage.setItem("karkhana_rail_r", state.railInspector ? "1" : "0");
        render();
        return;
      case "close-panels": state.mobilePanel = null; render(); return;
      case "profile-menu": {
        const logout = window.confirm(
          `Signed in as ${state.user?.display_name ?? "operator"}.\n\nOK: sign out of this workstation.\nCancel: stay signed in.`);
        if (logout) {
          try { await api.logout(); } catch { /* session may already be gone */ }
          clearCsrf();
          state.user = undefined;
          state.auth = "login";
          state.personaId = undefined;
          resetRun();
          render();
          announce("Signed out.");
        }
        return;
      }
      default:
        if (event) return;
    }
  } catch (error) {
    const { message, next } = errorText(error);
    toast(next ? `${message} — ${next}` : message, "bad");
    announce(`Action failed: ${message}`, true);
  }
}

app.addEventListener("change", (event) => {
  const target = event.target as HTMLInputElement | HTMLSelectElement;
  if (target.id === "persona-select") {
    state.personaId = target.value || undefined;
    render();
    return;
  }
  if (target.id === "model-select") { state.model = target.value; render(); return; }
  if (target.id === "folder-select" && target instanceof HTMLSelectElement) {
    // The choice is client-side display state; the server still owns the path.
    state.outputFolder = target.value;
    render();
    return;
  }
  if (target.matches("[data-toggle]") && target instanceof HTMLInputElement) {
    const key = target.dataset.toggle as "showTrace" | "showTools" | "showAgents";
    state[key] = target.checked;
    updateStage();
    return;
  }
  if (target.id === "file-input" && target instanceof HTMLInputElement && target.files) {
    void uploadFiles(Array.from(target.files));
    target.value = "";
  }
  if (target.matches("[data-grant]") && target instanceof HTMLInputElement) {
    const kind = target.dataset.grant;
    const list = kind === "tool" ? state.foundry.form.tools_allowed : state.foundry.form.reads;
    state.foundry.form[kind === "tool" ? "tools_allowed" : "reads"] =
      target.checked ? [...list, target.value] : list.filter((v) => v !== target.value);
    return;
  }
  if (target.matches("#fr-persona, #fr-role_id, #fr-title, #fr-owner, #fr-description") && target instanceof HTMLTextAreaElement) {
    collectFoundryForm();
    return;
  }
  if (target instanceof HTMLInputElement && target.id === "wizard-confirm") {
    const button = app.querySelector<HTMLButtonElement>('[data-action="wizard-next"]');
    if (button) button.disabled = !target.checked;
  }
});

app.addEventListener("submit", (event) => {
  const form = event.target as HTMLFormElement;
  if (form.id === "auth-form") {
    event.preventDefault();
    void submitAuth(form);
    return;
  }
  if (form.id === "composer") {
    event.preventDefault();
    const textarea = form.querySelector<HTMLTextAreaElement>("#prompt");
    const text = textarea?.value.trim();
    if (text) void startRun(text);
  }
});

app.addEventListener("input", (event) => {
  const target = event.target as HTMLInputElement;
  if (target.id === "scan-search") {
    scanView.q = target.value;
    applyScanFilter();
    return;
  }
  if (target.id === "history-search") {
    // The list is swapped in place rather than re-rendering the shell. A full
    // render() would destroy the very input being typed into and drop the caret
    // to position 0 on every keystroke, which is the classic way a live search
    // box becomes unusable.
    state.historyQuery = target.value;
    const body = app.querySelector<HTMLElement>(".history-body");
    if (body) body.innerHTML = historyRowsMarkup();
  }
});

app.addEventListener("keydown", (event) => {
  if (scanKey(event)) { event.preventDefault(); return; }
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    const composer = app.querySelector<HTMLFormElement>("#composer");
    if (composer && !composer.querySelector<HTMLButtonElement>("button.primary")?.disabled) {
      event.preventDefault();
      composer.requestSubmit();
    }
  }
});

async function uploadFiles(files: File[]): Promise<void> {
  for (const file of files) {
    try {
      toast(`Staging ${file.name}…`);
      const attachment = await api.upload(file);
      state.attachments.push(attachment);
      announce(`Staged ${attachment.name}.`);
    } catch (error) {
      const { message, next } = errorText(error);
      toast(next ? `${message} — ${next}` : message, "bad");
    }
  }
  render();
}

// --- boot -------------------------------------------------------------------
setUnauthorizedHandler(() => {
  if (state.auth !== "ready") return;
  clearCsrf();
  state.auth = "login";
  state.user = undefined;
  resetRun();
  render();
  toast("Your session ended. Sign in again to continue.", "warn");
  announce("Session expired. Sign in again.", true);
});

window.addEventListener("beforeunload", () => runController?.abort());

void (async function boot(): Promise<void> {
  render();
  try {
    const status = await api.authStatus();
    state.setupRequired = status.setup_required === true;
    if (state.setupRequired) state.auth = "setup";
    else if (status.authenticated && status.user) {
      const { csrf_token: csrfToken, ...user } = status.user;
      state.user = csrfToken ? { ...user, csrf_token: csrfToken } : user;
      if (csrfToken) sessionStorage.setItem("karkhana_csrf", csrfToken);
      state.auth = "ready";
      state.wizard = sessionStorage.getItem(ONBOARDING_KEY) !== "1";
      await loadWorkspace();
    } else state.auth = "login";
  } catch (error) {
    const { message } = errorText(error);
    state.loadError = `The local API is not reachable (${message}). Start the orchestrator and reload.`;
    state.auth = "login";
  }
  render();
})();

// --- role foundry ----------------------------------------------------------
// The admin is not told a grant succeeded until the server says so. Each step
// below surfaces the server's own refusal rather than a local guess, because
// the clamps (catalogue, ceiling, fixed status) all live server-side and a
// client-side mirror of them would drift and start overstating what is
// possible.
async function openFoundry(): Promise<void> {
  state.foundry = { ...state.foundry, open: true, error: undefined, busy: true };
  render();
  try {
    const catalogue = await api.foundryCatalogue();
    state.foundry = { ...state.foundry, catalogue, busy: false, step: "identity" };
  } catch (error) {
    const { message } = errorText(error);
    // A 403 here is the expected answer for a non-admin, not a failure. The
    // dialog explains that rather than showing a raw error.
    state.foundry = {
      ...state.foundry, busy: false,
      error: message.includes("administrator") || message.includes("admin")
        ? "Compiling a role grants an agent tool and filesystem permissions, so it is restricted to the appliance administrator."
        : message,
    };
  }
  render();
}

function closeFoundry(): void {
  state.foundry = { ...state.foundry, open: false };
  render();
}

/** Copy the live form controls into state. Re-rendering on every keystroke
 * would fight the operator's cursor, so the DOM is the source of truth until
 * the step changes. */
function collectFoundryForm(): void {
  const form = state.foundry.form;
  const value = (id: string): string =>
    app.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#fr-${id}`)?.value.trim() ?? "";
  form.role_id = value("role_id");
  form.title = value("title");
  form.subtitle = value("subtitle");
  form.owner = value("owner");
  form.persona = value("persona");
  form.description = value("description");
  form.citations = value("citations") || "required";
  form.refusal_policy = value("refusal") || "strict";
}

async function compileRole(): Promise<void> {
  collectFoundryForm();
  state.foundry = { ...state.foundry, busy: true };
  render();
  try {
    const draft = await api.draftRole(state.foundry.form);
    state.foundry = { ...state.foundry, compiled: draft, step: "review", busy: false };
    announce("Draft compiled. Review the generated YAML.");
  } catch (error) {
    const { message, next } = errorText(error);
    state.foundry = { ...state.foundry, busy: false };
    toast(next ? `${message} - ${next}` : message, "bad");
    announce(`Compilation refused: ${message}`, true);
  }
  render();
}

async function installRole(): Promise<void> {
  state.foundry = { ...state.foundry, busy: true };
  render();
  try {
    const result = await api.installRole(state.foundry.form);
    state.foundry = { ...state.foundry, installed: result.installed, step: "done", busy: false };
    await refreshRoles();
    announce(`${result.installed.role_id} installed as a draft. It is not runnable until approved.`);
    toast("Installed as a draft. Approve it to grant authority.");
  } catch (error) {
    const { message, next } = errorText(error);
    state.foundry = { ...state.foundry, busy: false };
    toast(next ? `${message} - ${next}` : message, "bad");
  }
  render();
}

async function approveRole(roleId: string): Promise<void> {
  state.foundry = { ...state.foundry, busy: true };
  render();
  try {
    const { approved } = await api.approveRole(roleId);
    state.foundry = { ...state.foundry, installed: approved, busy: false };
    await refreshRoles();
    announce(`${roleId} approved and now selectable.`);
    toast(`${roleId} is approved and selectable.`);
  } catch (error) {
    const { message, next } = errorText(error);
    state.foundry = { ...state.foundry, busy: false };
    toast(next ? `${message} - ${next}` : message, "bad");
  }
  render();
}