"use strict";

/* ============================================================
   JS-B1 · live panels: registry, add-model preview
   ============================================================ */
function renderModels(){
  const rows = S.registry;
  const tbl = $("modelsTable");
  if (!tbl) return;
  
  if (!rows){ tbl.innerHTML =
    '<tr><td colspan="8" class="dim">registry unavailable — is the orchestrator running?</td></tr>'; return; }
  tbl.innerHTML = rows.map(m => {
    const pulled = S.pulled && S.pulled.has(m.id);
    const status = (S.pulled === undefined)
      ? '<span class="pill">unknown</span>'
      : pulled ? '<span class="pill ok">pulled</span>'
               : '<span class="pill warn">not pulled</span>';
    return "<tr>" +
      '<td class="mono">' + esc(m.id) + "</td>" +
      "<td>" + (m.capabilities || []).map(c => '<span class="pill">' + esc(c) + "</span>").join("") + "</td>" +
      "<td>" + esc(m.vram_gb) + " GB</td>" +
      "<td>" + esc(m.quant) + "</td>" +
      "<td>" + esc(m.rank) + "</td>" +
      "<td>" + (m.enabled ? '<span class="pill ok">enabled</span>' : '<span class="pill">disabled</span>') + "</td>" +
      "<td>" + status + "</td>" +
      '<td class="dim">' + esc(m.notes) + "</td></tr>";
  }).join("");
}

function yamlPreview(){
  const idEl = $("nmId"), capsEl = $("nmCaps"), vramEl = $("nmVram"), quantEl = $("nmQuant"), prev = $("yamlPrev");
  if (!idEl || !capsEl || !vramEl || !quantEl || !prev) return;
  const id = idEl.value.trim() || "model-id:tag";
  const caps = capsEl.value.trim() || "fast";
  const vram = vramEl.value.trim() || "3";
  const quant = quantEl.value.trim() || "Q4_K_M";
  prev.textContent =
    "  - id: " + id + "\n" +
    "    provider: ollama\n" +
    "    capabilities: [" + caps + "]\n" +
    "    rank: 5\n" +
    "    vram_gb: " + vram + "\n" +
    "    quant: " + quant + "\n" +
    "    enabled: true\n" +
    "    notes: added via MODELS tab";
}
["nmId","nmCaps","nmVram","nmQuant"].forEach(id => {
  if($(id)) $(id).addEventListener("input", yamlPreview);
});

/* ============================================================
   JS-B2 · audit log -> AUDIT tab, FILES tab, witness, mini feed
   ============================================================ */
function renderAuditRows(){
  if (!$("auditFilter") || !$("auditText") || !$("auditRows")) return;
  const f = $("auditFilter").value;
  const t = $("auditText").value.trim().toLowerCase();
  let rows = (S.audit || []).slice();
  if (f) rows = rows.filter(r => r.event === f);
  if (t) rows = rows.filter(r => JSON.stringify(r).toLowerCase().includes(t));
  if($("auditCount")) $("auditCount").textContent = rows.length + " of " + (S.audit || []).length + " records" +
    (S.api ? "" : " — backend unreachable");
  $("auditRows").innerHTML = rows.slice(-300).reverse().map(r => {
    const detail = JSON.stringify(Object.fromEntries(
      Object.entries(r).filter(([k]) => !["ts","event","task"].includes(k))));
    return '<tr><td class="mono">' + esc((r.ts||"").split("T")[1] || "") + "</td>" +
      "<td>" + eventPill(r.event) + "</td>" +
      '<td class="mono dim">' + esc(r.task || "") + "</td>" +
      '<td class="mono" style="word-break:break-all">' + esc(detail.slice(0, 300)) + "</td></tr>";
  }).join("") || '<tr><td colspan="4" class="dim">no records yet</td></tr>';
}

function eventPill(ev){
  const cls = { final:"ok", tool_gate:"acc", blocked:"err", signoff_required:"warn",
                egress_attempt:"warn", model_error:"err", router:"acc" }[ev] || "";
  return '<span class="pill ' + cls + '">' + esc(ev) + "</span>";
}

if($("auditFilter")) $("auditFilter").addEventListener("change", renderAuditRows);
if($("auditText")) $("auditText").addEventListener("input", renderAuditRows);
if($("auditRefresh")) $("auditRefresh").addEventListener("click", () => { refreshAudit(); refreshHealth(); });

function renderAuditDerived(){
  const a = S.audit || [];
  const gateBlocked = a.filter(r => r.event === "blocked" ||
    (r.event === "tool_gate" && r.allow === false));
  const egressBlocked = a.filter(r => r.event === "egress_attempt" && r.blocked === true);
  const egressOpen = a.filter(r => r.event === "egress_attempt" && r.blocked === false);
  const toolCalls = a.filter(r => r.event === "tool_call");

  if($("wExt")) {
    $("wExt").textContent = egressOpen.length;
    $("wExt").className = egressOpen.length ? "blocked" : "";
  }
  if($("wInt")) $("wInt").textContent = toolCalls.length;
  if($("wBlocked")) $("wBlocked").textContent = gateBlocked.length + egressBlocked.length;
  if($("wRecs")) $("wRecs").textContent = a.length;

  if($("miniAudit")) $("miniAudit").innerHTML = a.slice(-9).reverse().map(r =>
    '<div class="mini' +
    ((r.event === "blocked" || (r.event === "egress_attempt" && r.blocked)) ? " blocked" : "") +
    '">' + esc((r.ts||"").split("T")[1] || "") + " " + esc(r.event) + " " +
    esc(r.tool || r.model || r.url || r.file || "") + "</div>").join("")
    || '<div class="mini">no records yet</div>';

  const ups = a.filter(r => r.event === "upload" && r.file);
  if($("filesUploadsCount")) $("filesUploadsCount").textContent = ups.length;
  if($("filesUploads")) $("filesUploads").innerHTML = ups.slice(-50).reverse().map(r =>
    '<div class="kvrow"><span class="mono">' + esc(r.file) + "</span><b>" +
    Math.round((r.bytes||0)/1024) + " KB · " + esc((r.ts||"").split("T")[1]||"") +
    "</b></div>").join("") ||
    '<span class="dim">no uploads recorded yet — drop a file on the WORK tab</span>';

  const outs = [];
  a.filter(r => r.event === "tool_result" && typeof r.result === "string")
   .forEach(r => {
     const m = r.result.match(/saved\s+(\S+)\s+in outputs/);
     if (m) outs.push({ name: m[1], ts: r.ts });
   });
  if($("filesOutputs")) $("filesOutputs").innerHTML = outs.slice(-50).reverse().map(o =>
    '<div class="kvrow"><span class="mono">' + esc(o.name) + "</span><b>" +
    esc((o.ts||"").split("T")[1]||"") +
    ' <span class="pill prev" title="planned: GET /api/files?dir=outputs">download pending</span></b></div>')
   .join("") || '<span class="dim">nothing generated yet — the first approval note will appear here</span>';
}

/* ============================================================
   JS-C1 · work-area feed: chat streaming, events, artifact cards
   ============================================================ */
S.busy = false;

function addMsg(kind, html, tag, sample){
  if (!$("feed")) return null;
  const d = document.createElement("div");
  d.className = "msg " + kind + (sample ? " sample" : "");
  d.innerHTML = (tag ? '<span class="tag">' + esc(tag) +
    (sample ? ' <span style="color:var(--warn)">· SAMPLE</span>' : "") + "</span>" : "") + html;
  $("feed").appendChild(d);
  $("feed").scrollTop = $("feed").scrollHeight;
  return d;
}

function renderRouter(ev){
  if($("routerLane")) $("routerLane").textContent = "lane: interactive";
  const conf = typeof ev.confidence === "number" ? ev.confidence : 0;
  const word = conf >= 0.8 ? "high" : conf >= 0.5 ? "medium" : "low";
  if($("routerBox")) $("routerBox").innerHTML =
    '<div class="kv">task class: <b>' + esc(ev.task_class) + "</b></div>" +
    '<div class="kv">model: <b>' + esc(ev.model) + "</b></div>" +
    '<div class="kv">why: <span class="dim">' + esc(ev.reason) + "</span></div>" +
    '<div class="kv">plan: <span class="mono dim">' + esc((ev.plan || []).join(" → ")) + "</span></div>" +
    '<div class="kv">confidence: <b>' + word + " (" + conf.toFixed(2) + ")</b>" +
      '<div class="bar"><i class="' + (conf >= 0.8 ? "ok" : conf >= 0.5 ? "" : "warn") +
      '" style="width:' + Math.round(conf * 100) + '%"></i></div></div>' +
    '<div class="kv dim">alternatives: ' +
      (ev.fallbacks && ev.fallbacks.length ? esc(ev.fallbacks.join(", ")) : "none above threshold in the entry") +
    "</div>";
  addMsg("router", "router → " + esc(ev.model) + " (" + esc(ev.task_class) +
    ", confidence " + word + ")", "routing");
}

function handle(ev, sample){
  switch (ev.type){
    case "router": renderRouter(ev); break;
    case "step": break;   /* progress tick; steps render via tool/observation cards */
    case "tool":
      addMsg("tool", "⚙ " + esc(ev.tool) + "(" + esc(JSON.stringify(ev.args)).slice(0, 300) + ")",
        "tool call", sample);
      break;
    case "observation":
      addMsg("obs", esc(ev.result), "observation · " + (ev.tool || ""), sample);
      { const a = (ev.result || "").match(/saved\s+(\S+)\s+in outputs/);
        if (a) artifactCard(a[1], sample); }
      break;
    case "blocked":
      addMsg("blocked",
        "⛔ ACTION BLOCKED by role policy — " + esc(ev.reason) +
        "\nThe agent must continue with allowed tools or finish with what it has. " +
        "The block is logged with role id + version.", "blocked · " + (ev.tool || ""), sample);
      break;
    case "signoff_required":
      addMsg("tool", "✍ human sign-off required before this output leaves the system",
        "policy", sample);
      break;
    case "final": {
      addMsg("final", esc(ev.answer), "assistant", sample);
      const m = (ev.answer || "").match(/saved\s+(\S+)\s+in outputs/);
      if (m) artifactCard(m[1], sample);
      break;
    }
    case "error":
      addMsg("error", esc(ev.error), "error", sample);
      break;
  }
}

function artifactCard(name, sample){
  if(!$("feed")) return;
  const d = document.createElement("div");
  d.className = "artifact";
  d.innerHTML =
    '<span class="fname">' + esc(name) + "</span><span style=\"flex:1\"></span>" +
    '<button class="sm" data-planned="GET /api/files?dir=outputs (open)">Open in Word</button>' +
    '<button class="sm" data-planned="GET /api/files?path=outputs/' + esc(name) + ' (download)">Download</button>' +
    '<button class="sm" data-planned="GET /api/sources?artifact=' + esc(name) + '">Show sources</button>' +
    (sample ? '<span class="pill prev">sample</span>' : "");
  d.querySelectorAll("[data-planned]").forEach(b =>
    b.addEventListener("click", () => toast("Not built yet — planned: " + b.dataset.planned)));
  $("feed").appendChild(d);
  $("feed").scrollTop = $("feed").scrollHeight;
}

if ($("composer")) {
  $("composer").addEventListener("submit", async ev => {
    ev.preventDefault();
    const text = $("text").value.trim();
    if (!text || S.busy) return;
    $("text").value = "";
    S.busy = true; $("sendBtn").disabled = true;
    addMsg("user", esc(text), "you");

    const attachments = [];
    try{
      for (const f of $("file").files){
        const fd = new FormData(); fd.append("file", f);
        await fetch("/api/upload", { method:"POST", body: fd });
        const ext = f.name.split(".").pop().toLowerCase();
        const kind = ["png","jpg","jpeg","tif","tiff","bmp","webp"].includes(ext) ? "image"
                   : ["xlsx","xls","csv"].includes(ext) ? "sheet"
                   : ext === "pdf" ? "pdf" : "doc";
        attachments.push({ name: f.name, kind });
      }
    }catch(e){ addMsg("error", "upload failed: " + esc(e.message), "error"); }
    $("file").value = "";

    try{
      const resp = await fetch("/api/chat", { method:"POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, attachments }) });
      if (!resp.ok || !resp.body) throw new Error("HTTP " + resp.status);
      const reader = resp.body.getReader(), dec = new TextDecoder();
      let buf = "";
      while (true){
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0){
          const line = buf.slice(0, nl); buf = buf.slice(nl + 1);
          if (!line.trim()) continue;
          try { handle(JSON.parse(line)); } catch(_){}
        }
      }
    }catch(e){
      addMsg("error", "backend unreachable — " + esc(e.message) +
        "\nStart it with:  uvicorn orchestrator.main:app --port 7000", "error");
      if (typeof refreshHealth === "function") refreshHealth();
    }
    S.busy = false; $("sendBtn").disabled = false;
    if (typeof refreshAudit === "function") refreshAudit();
  });
}

/* ============================================================
   JS-C2 · witness buttons, sample trace, drag-drop, init
   ============================================================ */
if($("egressBtn")) $("egressBtn").addEventListener("click", async () => {
  try{
    const r = await (await fetch("/api/demo/egress-attempt", { method:"POST" })).json();
    toast(r.blocked
      ? "BLOCKED — the outbound attempt failed and was written to the audit log."
      : "ALLOWED — this host does not enforce egress (dev host). Reported honestly; " +
        "enforcement is the compose/airlock deploy.");
  }catch(e){ toast("backend unreachable — cannot run the egress drill"); }
  if (typeof refreshAudit === "function") refreshAudit();
});

if($("verifyBtn")) $("verifyBtn").addEventListener("click",  () => auditEndpoint("/api/audit/verify", "chain verify"));
if($("certBtn")) $("certBtn").addEventListener("click",    () => auditEndpoint("/api/audit/certificate", "certificate"));
if($("auditVerify")) $("auditVerify").addEventListener("click",() => auditEndpoint("/api/audit/verify", "chain verify"));
if($("auditCert")) $("auditCert").addEventListener("click",  () => auditEndpoint("/api/audit/certificate", "certificate"));
if($("auditTamper")) $("auditTamper").addEventListener("click",() =>
  toast("Tamper drill needs the hash chain (Phase 2.1) — planned: POST /api/audit/tamper-drill"));

/* Scripted sample trace — layout review only, every card marked SAMPLE. */
function sampleTrace(){
  const R = o => handle(o, true);
  R({ type:"router", task_class:"vision_doc", model:"qwen3-vl:4b-instruct", confidence:0.91,
      reason:"PDF attachment → document pipeline; vision capability; 3.3 GB ≤ 6 GB budget",
      plan:["ocr_vision extract","structure findings","kb_search","gen_docs render template","final"],
      fallbacks:["qwen3-vl:8b"] });
  R({ type:"tool", tool:"ocr_vision", args:{ path:"uploads/inspection_P101_2026-09.pdf" } });
  R({ type:"observation", tool:"ocr_vision",
      result:"pages 1–3 rasterised · OCR extracts text, tables and stamps\n" +
             "6 findings extracted · 1 field flagged low-confidence (signature block, p3) → ILLEGIBLE" });
  R({ type:"tool", tool:"kb_search", args:{ query:"vibration alarm limit rotating equipment" } });
  R({ type:"observation", tool:"kb_search",
      result:"[SOP/MECH/042 p14] Tripping shall be initiated when casing vibration exceeds " +
             "7.1 mm/s RMS for more than 30 seconds.\n[SOP/MECH/058 p9] vibration trending frequency" });
  R({ type:"blocked", tool:"exec_sandbox",
      reason:"denied by role 'maintenance-approval-drafter v1.0.0' policy (tools_denied)" });
  R({ type:"observation", tool:"policy",
      result:"error: ACTION BLOCKED by role policy — denied by role " +
             "'maintenance-approval-drafter v1.0.0'. Continue with allowed tools, or finish with what you have." });
  R({ type:"tool", tool:"gen_approval_note",
      args:{ title:"P-101 vibration findings — approval note", unit:"Mechanical Maintenance",
             findings:["1. … (6 findings from the scan)"],
             recommendation:"Cite SOP/MECH/042 cl.2 for the trip limit" } });
  R({ type:"observation", tool:"gen_approval_note",
      result:"saved approval_note_20260920_1432.docx in outputs/" });
  R({ type:"signoff_required", tool:"gen_approval_note" });
  R({ type:"final",
      answer:"Approval note drafted, citing SOP/MECH/042 cl.2 and findings 1–6 from the scanned " +
             "report. Review before signing." });
}
if($("sampleBtn")) $("sampleBtn").addEventListener("click", sampleTrace);

/* ============================================================
   JS-D · workstations: role switcher, role-driven quick tasks,
   task-board view toggle. Mirrors roles/<id>/workstation.yaml.
   ============================================================ */
const WORKSTATIONS = {
  "maintenance-approval-drafter": {
    select: "Maintenance Approval Drafter", title: "Approval Notes", accent: "#58a6ff",
    uploadHint: "Scanned reports (PDF or photo), handwritten notes, spreadsheets",
    quick: [
      ["Draft P-101 approval note", "Draft the approval note for the P-101 findings. Cite the vibration alarm clause. Keep the standard note format."],
      ["Summarise a scanned report", "Summarise this scanned inspection report with per-page citations."],
      ["Pull the SOP clause", "Find the SOP clause about vibration alarm limits for rotating equipment, with source and page."]
    ]
  },
  "inspection-drawing-reviewer": {
    select: "Inspection & Drawing Reviewer", title: "Inspection & Drawings", accent: "#d29922",
    uploadHint: "Scanned reports, P&ID / drawing scans, handwriting photos, TIFFs",
    quick: [
      ["Review scan vs SOP/SAFE/011", "Review this scanned inspection report against SOP/SAFE/011. List every disagreement between stated findings and measured values with page refs."],
      ["Read this P&ID", "Read this drawing and list the tagged equipment, lines and any illegible areas. Do not guess tag numbers."],
      ["Handwritten notes", "Extract the handwritten notes from this image. Mark anything unreadable as ILLEGIBLE with the region and reason."]
    ]
  },
  "internal-tools-engineer": {
    select: "Internal Tools Engineer", title: "Internal Tools & Data", accent: "#3fb950",
    uploadHint: "CSV / Excel logs, standards (PDF), existing scripts",
    quick: [
      ["Pump-head script + test", "Write a python script that computes pump head from the uploaded pump log, then write a test for it and run both in the sandbox until the test passes."],
      ["Data analysis on logs", "Analyse the uploaded pump log CSV: trend, outliers and a summary table as an Excel file with live formulas."],
      ["Calculation with steps", "Compute the pressure drop for the given line data. Show every intermediate step and state your assumptions. Verify the arithmetic in the sandbox."]
    ]
  }
};

function applyRole(id){
  const ws = WORKSTATIONS[id] || WORKSTATIONS["maintenance-approval-drafter"];
  if ($("roleQuick")) {
    $("roleQuick").innerHTML = ws.quick.map(([label, prompt]) =>
      '<button data-q="' + esc(prompt) + '">' + esc(label) + "</button>").join("");
  }
  const dzSpan = document.querySelector("#dropzone span");
  if(dzSpan) dzSpan.textContent = "⤓ " + ws.uploadHint + " — drop them here";
  if($("tabsNote")) $("tabsNote").textContent = "workstation · " + ws.title + " · loopback only";
  if($("wsLabel")) $("wsLabel").style.borderColor = ws.accent;
  try { localStorage.setItem("swb.role", id); } catch(_){}
}

const roleSel = $("roleSel");
if (roleSel) {
  Object.entries(WORKSTATIONS).forEach(([id, ws]) => {
    const o = document.createElement("option");
    o.value = id; o.textContent = ws.select;
    roleSel.appendChild(o);
  });
  let savedRole = null;
  try { savedRole = localStorage.getItem("swb.role"); } catch(_){}
  if (savedRole && WORKSTATIONS[savedRole]) roleSel.value = savedRole;
  roleSel.addEventListener("change", () => applyRole(roleSel.value));
  applyRole(roleSel.value);
}

/* task-board view toggle (My tasks / Team board) */
if($("taskViewMy")) $("taskViewMy").addEventListener("click", () => {
  $("taskBoardMy").style.display = ""; $("taskBoardTeam").style.display = "none";
});
if($("taskViewTeam")) $("taskViewTeam").addEventListener("click", () => {
  $("taskBoardMy").style.display = "none"; $("taskBoardTeam").style.display = "";
});

/* Quick-fill task chips — delegation, so workstation buttons can be re-rendered */
if($("quick")) {
  $("quick").addEventListener("click", e => {
    const b = e.target.closest("[data-q]");
    if (!b) return;
    $("text").value = b.dataset.q;
    $("text").focus();
  });
}

/* Animated Diagram for Roles (GSAP Timeline) */
function playRoleDiagram() {
  if (typeof window.gsap === 'undefined' || !$("diaAuthor")) return;
  const tl = window.gsap.timeline();
  
  // Reset
  window.gsap.set(["#diaAuthor", "#diaBundle", "#diaEngine"], { opacity: 0, y: 20 });
  window.gsap.set(["#diaArrow1", "#diaArrow2"], { opacity: 0, x: -10 });
  
  // Sequence
  tl.to("#diaAuthor", { opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.5)" })
    .to("#diaArrow1", { opacity: 1, x: 0, duration: 0.3 }, "+=0.2")
    .to("#diaBundle", { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }, "+=0.1")
    .to("#diaArrow2", { opacity: 1, x: 0, duration: 0.3 }, "+=0.3")
    .to("#diaEngine", { opacity: 1, y: 0, duration: 0.5, ease: "back.out(1.2)" }, "+=0.1");
}

if ($("replayDiagramBtn")) {
  $("replayDiagramBtn").addEventListener("click", playRoleDiagram);
}

// Hook into tab switching to replay animation when ONBOARD tab is clicked
document.querySelectorAll("#tabs button[data-tab]").forEach(b => {
  b.addEventListener("click", () => {
    if (b.dataset.tab === "onboard") {
      setTimeout(playRoleDiagram, 50);
    }
  });
});
