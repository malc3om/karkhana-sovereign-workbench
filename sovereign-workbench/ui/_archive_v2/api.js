"use strict";

function chip(id, text, cls){
  const el = $(id); el.textContent = text; el.className = "chip" + (cls ? " " + cls : "");
}

async function refreshHealth(){
  try{
    const h = await (await fetch("/api/health")).json();
    S.api = true;
    const inf = h.inference || {};
    S.pulled = new Set(inf.models_pulled || []);
    banner(false);
    chip("cApi", "api ok", "ok");
    chip("cEngine", inf.ok ? ("engine ok · " + S.pulled.size + " pulled") : "engine unreachable", inf.ok ? "ok" : "err");
    chip("cTier", "tier T1 · " + h.vram_budget_gb + " GB", "");
    chip("cSandbox", "sandbox " + h.sandbox_mode, h.sandbox_mode === "local" ? "warn" : "ok");
    if($("budgetVal")) $("budgetVal").textContent = h.vram_budget_gb + " GB";
    if($("sandboxVal")) $("sandboxVal").textContent = h.sandbox_mode;
    if($("enginePill")) {
      $("enginePill").textContent = inf.ok ? "engine ok" : "engine down";
      $("enginePill").className = "pill " + (inf.ok ? "ok" : "err");
    }
    if($("pulledCount")) $("pulledCount").textContent = inf.ok ? S.pulled.size : "—";
    if($("pulledList")) $("pulledList").textContent = inf.ok
      ? (S.pulled.size ? [...S.pulled].join(" · ") : "none yet — ollama pull <model>")
      : (inf.error || "cannot reach /api/tags");
    if($("hdDot")) $("hdDot").className = "dot up";
    if (typeof renderModels === "function") renderModels();
  }catch(e){
    S.api = false;
    banner(true, "LAYOUT PREVIEW",
      " — orchestrator not reachable at /api/health. Live panels stay empty rather than fake; "
      + "start it with: uvicorn orchestrator.main:app --port 7000. Buttons for unbuilt endpoints "
      + "answer 'not built yet' when clicked.");
    chip("cApi", "api unreachable", "err");
    chip("cEngine", "engine unknown", "");
    if($("hdDot")) $("hdDot").className = "dot";
    if (typeof renderModels === "function") renderModels();
  }
}

async function refreshRegistry(){
  try{
    const r = await (await fetch("/api/registry")).json();
    S.registry = r.models || [];
  }catch(e){ S.registry = null; }
  if (typeof renderModels === "function") renderModels();
}

async function refreshAudit(){
  try{
    const rows = await (await fetch("/api/audit?n=200")).json();
    S.audit = rows || [];
  }catch(e){ S.audit = S.audit || []; }
  if (typeof renderAuditRows === "function") renderAuditRows();
  if (typeof renderAuditDerived === "function") renderAuditDerived();
}

async function auditEndpoint(path, label){
  try{
    const r = await fetch(path);
    if (r.ok){ toast(label + ": " + JSON.stringify(await r.json()).slice(0, 220)); }
    else toast(label + " not built yet — planned: " + path + " (Phase 2.1)");
  }catch(e){ toast("backend unreachable — start the orchestrator first (uvicorn orchestrator.main:app)"); }
  refreshAudit();
}

// Initial API calls
refreshHealth();
refreshRegistry();
refreshAudit();
setInterval(refreshAudit, 5000);
setInterval(refreshHealth, 30000);
