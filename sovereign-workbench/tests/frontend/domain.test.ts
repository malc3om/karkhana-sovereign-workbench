import { describe, expect, test } from "bun:test";
import { escapeHtml, formatBytes, requestedStepBudget, shortHash, stepBudgetSourceLabel, verdictClass, verdictLabel } from "../../frontend/src/domain";

describe("UI domain boundaries", () => {
  test("escapes untrusted display values", () => {
    expect(escapeHtml('<script>alert("x")</script>')).not.toContain("<script>");
    expect(escapeHtml("' &")).toBe("&#039; &amp;");
  });

  test("formats local file sizes", () => {
    expect(formatBytes(900)).toBe("900 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2.0 MB");
  });

  test("does not present a tight model as a perfect fit", () => {
    expect(verdictLabel("fits_with_swap")).toContain("expect swap");
    expect(verdictClass("fits_with_swap")).toBe("swap");
    expect(verdictClass("recommended")).toBe("fits");
    expect(verdictClass("will_not_fit")).toBe("outside");
  });

  test("fit is never re-derived in the browser", async () => {
    const source = await Bun.file(new URL("../../frontend/src/domain.ts", import.meta.url)).text();
    expect(source).not.toContain("modelFit");
  });

  test("short hash remains visibly abbreviated", () => {
    expect(shortHash("0123456789abcdef0123")).toContain("…");
    expect(shortHash("")).toBe("not available");
  });
});

describe("step budget input", () => {
  test("an empty field means the role's own budget", () => {
    // undefined is what makes the request omit step_budget entirely, so the
    // server falls back to the bundle instead of being handed a number the
    // operator never chose.
    expect(requestedStepBudget("", 12)).toBeUndefined();
    expect(requestedStepBudget("   ", 12)).toBeUndefined();
  });

  test("a manual entry is honoured when it is within the ceiling", () => {
    expect(requestedStepBudget("4", 12)).toBe(4);
    expect(requestedStepBudget("12", 12)).toBe(12);
  });

  test("the UI never offers a number the server would clamp", () => {
    // The server clamps regardless; this only stops the control lying about
    // what is going to happen.
    expect(requestedStepBudget("500", 12)).toBe(12);
  });

  test("nonsense cannot produce a budget of zero", () => {
    expect(requestedStepBudget("0", 12)).toBe(1);
    expect(requestedStepBudget("-4", 12)).toBe(1);
    expect(requestedStepBudget("abc", 12)).toBeUndefined();
  });
});

describe("step budget provenance", () => {
  test("a granted budget and a clamped one are worded differently", () => {
    // Rendering both as "Steps 12" is how a workbench ends up claiming a limit
    // it never applied, so the source has to survive all the way to the screen.
    expect(stepBudgetSourceLabel("role_default")).toBe("role bundle default");
    expect(stepBudgetSourceLabel("operator")).toBe("set by you");
    expect(stepBudgetSourceLabel("clamped_to_role_ceiling"))
      .toBe("reduced to the role ceiling");
    expect(stepBudgetSourceLabel("operator")).not.toBe(
      stepBudgetSourceLabel("clamped_to_role_ceiling"));
  });

  test("an unknown or missing source falls back to the role default", () => {
    expect(stepBudgetSourceLabel(undefined)).toBe("role bundle default");
    expect(stepBudgetSourceLabel("something_new")).toBe("role bundle default");
  });
});

describe("history record integrity (source guards)", () => {
  const mainSource = async () =>
    Bun.file(new URL("../../frontend/src/main.ts", import.meta.url)).text();
  const viewsSource = async () =>
    Bun.file(new URL("../../frontend/src/views.ts", import.meta.url)).text();

  test("opening a record never adopts it as the write target", async () => {
    // The bug this pins: openConversation() used to set state.conversationId,
    // so reading an old run made the NEXT run append to that run's transcript.
    const source = await mainSource();
    const body = source.slice(source.indexOf("async function openConversation"),
                              source.indexOf("function closeReplay"));
    expect(body).toContain("state.replayId = record.id");
    expect(body).not.toContain("state.conversationId = record.id");
  });

  test("opening a session navigates to where the session renders", async () => {
    // The ask: clicking a conversation takes you to that session. Sitting on
    // the list after the click leaves the operator looking at the thing they
    // just clicked without seeing it.
    const source = await mainSource();
    const body = source.slice(source.indexOf("async function openConversation"),
                              source.indexOf("function closeReplay"));
    expect(body).toContain('state.tab = "work"');
    expect(body).toContain("state.sessionRun = record.run");
    expect(body).toContain("state.sessionOpen = true");
  });

  test("the archive link is always rendered, not only past five runs", async () => {
    // It used to be conditional on conversations.length > 5, so an operator
    // with a single session had no route to History at all.
    const source = await viewsSource();
    const rail = source.slice(source.indexOf("export function historyRail"),
                              source.indexOf("function sessionBanner"));
    expect(rail).toContain('data-tab="history"');
    expect(rail).not.toContain("state.conversations.length > recent.length");
  });

  test("the rail is one History button, above the persona picker", async () => {
    const source = await viewsSource();
    const rail = source.slice(source.indexOf("export function historyRail"),
                              source.indexOf("function sessionBanner"));
    // One control, not a permanent list of rows.
    expect(rail).toContain("class=\"history-trigger\"");
    expect(rail).toContain("History");
    expect(rail).not.toContain("<label>Recent</label>");
    // Hover previews a short list; the button itself opens the whole directory.
    expect(rail).toContain("slice(0, 5)");
    expect(rail).toContain('class="history-popover"');
    // Both routes end at the same searchable page.
    expect(rail.match(/data-tab="history"/g)?.length).toBe(2);
    // Zed puts threads above the per-thread settings for the same reason.
    const explorer = source.slice(source.indexOf("export function explorerView"));
    expect(explorer.indexOf("${historyRail()}"))
      .toBeLessThan(explorer.indexOf('for="persona-select"'));
  });

  test("the popover is CSS-driven, so it also opens on keyboard focus", async () => {
    // A hover-only affordance is unreachable without a mouse, so the same rule
    // covers :focus-within.
    const css = await Bun.file(new URL("../../frontend/src/app.css", import.meta.url)).text();
    expect(css).toContain(".history-rail:hover .history-popover");
    expect(css).toContain(".history-rail:focus-within .history-popover");
  });

  test("both rails are resizable and the divider survives a collapse", async () => {
    const source = await viewsSource();
    expect(source).toContain('railResizer("left"');
    expect(source).toContain('railResizer("right"');
    // If the collapsed-rail rule hid the divider there would be no way to drag
    // a collapsed rail back open, which defeats the point of keeping a 34px tab.
    const css = await Bun.file(new URL("../../frontend/src/app.css", import.meta.url)).text();
    expect(css).toContain(":not(.rail-tab):not(.rail-resizer)");
  });

  test("the trace chips out-specify the block-level label rule", async () => {
    // A bare `.trace-chip{display:inline-flex}` lost to a pre-existing
    // `.context-block label{display:grid}` and stacked the checkbox above its
    // own label. The descendant selector is the fix, so it is pinned here.
    const css = await Bun.file(new URL("../../frontend/src/app.css", import.meta.url)).text();
    expect(css).toContain(".context-block .trace-chip{");
  });

  test("every run-detail chip actually filters something", async () => {
    // A chip that renders, takes a click, and changes nothing is worse than no
    // chip: it teaches the operator that the controls here are unreliable. A
    // "Reasoning" toggle shipped against a `showThought` flag that no event
    // filter ever consulted, which is exactly that failure.
    const source = await viewsSource();
    const chips = source.slice(source.indexOf('<div class="trace-chips">'),
                               source.indexOf('</section>', source.indexOf('<div class="trace-chips">')));
    const flags = [...chips.matchAll(/\["(show\w+)",\s*"(\w+)"\]/g)]
      .map(([, flag, label]) => ({ flag, label }));
    expect(flags.length).toBeGreaterThan(0);
    const filter = source.slice(source.indexOf("export function timelineView"),
                                source.indexOf("function timelineItem"));
    for (const { flag, label } of flags) {
      expect(filter).toContain(`state.${flag}`);
      // The label has to describe the event types behind it, or rename it.
      expect(label ?? "").not.toBe("");
    }
    // No orphaned flag may be left behind in state either.
    const state = await Bun.file(new URL("../../frontend/src/state.ts", import.meta.url)).text();
    for (const [, flag] of chips.matchAll(/data-toggle="(show\w+)"/g)) {
      expect(state).toContain(`${flag}: boolean;`);
    }
    expect(source).not.toContain("showThought");
  });

  test("a refusal or a failure can never be toggled off", async () => {
    // Preflight, approval, grounding, final and error are the spine of the
    // record. Gating them behind a chip would let an operator hide the exact
    // moment the system refused or failed, so they stay unconditionally shown.
    const filter = (await viewsSource()).slice(
      (await viewsSource()).indexOf("export function timelineView"));
    const gated = filter.slice(0, filter.indexOf("});"));
    for (const type of ["preflight", "plan_approved", "grounding", "final", "error"]) {
      expect(gated).not.toContain(`"${type}"`);
    }
  });

  test("a restored session is read-only, not a live run", async () => {
    // Zed and Cline both mark restored state. Without the lock, typing into what
    // looked like yesterday's thread would quietly start a different session.
    const source = await viewsSource();
    expect(source).toContain("const sessionLocked = state.sessionOpen");
    expect(source).toContain("This session is open for reading");
  });

  test("the timeline reads restored events without overwriting the live run", async () => {
    const source = await viewsSource();
    expect(source).toContain("function visibleEvents");
    expect(source).toContain("state.sessionRun ? state.sessionRun.events : state.events");
  });

  test("the step budget is not re-derived from the role in the browser", async () => {
    // The server decides and reports the applied budget; a second client-side
    // clamp would be free to disagree with the one that actually gates the run.
    const source = await viewsSource();
    expect(source).toContain("state.stepBudgetApplied");
  });
});
