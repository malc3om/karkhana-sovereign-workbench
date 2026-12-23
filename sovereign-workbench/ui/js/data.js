/* data.js — role/workstation data + honest mock fallback.
   Live data wins; this only fills in when the backend is unreachable
   or a feature is genuinely not built yet (marked preview/SAMPLE). */
"use strict";

const ROLES = [
  { id:"maintenance-approval-drafter", idx:"R1", title:"Approval Notes",
    desc:"Scanned findings in — a signable Word note out, SOP-cited.",
    persona:"Technical Executive · Mechanical Maintenance", accent:"#c8f31d",
    meta:{owner:"Section Officer, Mech. Maint.", autonomy:"L1 · report-only", eval:"96% · citation 12/12"},
    allow:["kb_search","ocr_vision","extract_findings","gen_approval_note","read_file"],
    deny:["exec_sandbox","any_outbound"],
    quick:[
      ["Draft P-101 approval note","Draft the approval note for the P-101 findings. Cite the vibration alarm clause. Keep the standard note format."],
      ["Summarise a scanned report","Summarise this scanned inspection report with per-page citations."],
      ["Pull the SOP clause","Find the SOP clause about vibration alarm limits for rotating equipment, with source and page."]
    ]},
  { id:"inspection-drawing-reviewer", idx:"R2", title:"Inspection & Drawings",
    desc:"P&IDs, handwriting and photos — checked, flagged, never guessed.",
    persona:"Inspector · Inspection", accent:"#f0a500",
    meta:{owner:"Section Officer, Inspection", autonomy:"L1 · report-only", eval:"91% · 2 disagreements caught"},
    allow:["ocr_vision","extract_findings","kb_search","gen_excel","read_file"],
    deny:["exec_sandbox","gen_approval_note"],
    quick:[
      ["Review scan vs SOP/SAFE/011","Review this scanned inspection report against SOP/SAFE/011. List every disagreement with page refs."],
      ["Read this P&ID","Read this drawing and list tagged equipment, lines and any illegible areas. Do not guess tag numbers."],
      ["Handwritten notes","Extract the handwritten notes from this image. Mark anything unreadable as ILLEGIBLE with the region and reason."]
    ]},
  { id:"internal-tools-engineer", idx:"R3", title:"Internal Tools & Data",
    desc:"Code that runs, tests that pass, numbers with steps.",
    persona:"Engineer · IT / Automation", accent:"#4ade6a",
    meta:{owner:"Engineer, IT / Automation", autonomy:"L1 · report-only", eval:"94% · tests 12/12"},
    allow:["write_file","exec_sandbox","run_tests","gen_excel","kb_search"],
    deny:["gen_approval_note","any_outbound"],
    quick:[
      ["Pump-head script + test","Write a python script that computes pump head from the uploaded pump log, then write a test for it and run both in the sandbox until the test passes."],
      ["Data analysis on logs","Analyse the uploaded pump log CSV: trend, outliers and a summary table as an Excel file with live formulas."],
      ["Calculation with steps","Compute the pressure drop for the given line data. Show every step and state your assumptions. Verify in the sandbox."]
    ]}
];

/* honest fallback: used ONLY when the backend is unreachable. Everything here is
   clearly framed as preview. Never shown as live. */
const FALLBACK = {
  api:false,
  health:{ inference:{ ok:false, error:"orchestrator unreachable" }, registry_models:[], vram_budget_gb:6, sandbox_mode:"—" },
  registry:[
    {id:"qwen3:4b-instruct",capabilities:["fast"],rank:1,vram_gb:3,quant:"Q4_K_M",enabled:true,notes:"fast lane"},
    {id:"qwen3-vl:4b-instruct",capabilities:["vision"],rank:1,vram_gb:4,quant:"Q4_K_M",enabled:true,notes:"vision lane"},
    {id:"qwen2.5-coder:7b",capabilities:["code"],rank:1,vram_gb:6,quant:"Q4_K_M",enabled:true,notes:"coding lane"}
  ],
  audit:[
    {ts:"—",event:"preview",note:"audit unavailable — orchestrator not reachable"}
  ]
};
