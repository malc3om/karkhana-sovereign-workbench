# 7-minute demo script — laptop + RunPod topology

Maps to the PS "Expected Solution". Every line here was executed on this
topology before being written down; where a beat from the previous version of
this script could not be produced, it is narrowed rather than promised.

```
your browser ──▶ 127.0.0.1:8000  orchestrator, agent loop, tools, KB, audit  (laptop)
                            └──▶ 127.0.0.1:11435 ══SSH tunnel══▶ pod 127.0.0.1:11434
                                                       RTX PRO 6000 Blackwell, 95 GB
```

| Time | Action | PS requirement proven |
|---|---|---|
| 0:00 | Radar pane green. State the topology in one line: *"the app, the agent loop and the audit trail run here; the weights are on a GPU pod I rented for this demo."* | sovereignty, stated honestly from t=0 |
| 0:30 | Type: `Write a python script that reads pump_logs.xlsx, flags days where vibration exceeds the SOP alarm, verify it with a test` → router card shows `code → qwen2.5-coder:7b` with the reason → the file is written | auto-selection #1, and the plan honestly shows `exec_sandbox` **greyed out** |
| 2:30 | Upload the scanned inspection page → router shows `vision_doc → qwen3-vl:4b-instruct` → the two-reader cross-check banner appears, then the findings table with `ILLEGIBLE` where the two reads disagree | auto-selection #2 + multimodal + a second reader that can contradict the first |
| 4:00 | Type: `Draft the approval note for the pump findings. Then state the cited rationale: which SOP clause sets the vibration alarm limit, and its document, page and owner.` → `kb_search` → `gen_approval_note` → `grounded: true` → open `outputs/approval_note_*.docx` in Word | end-to-end agentic task → real deliverable → answer grounded in a cited source |
| 5:30 | Click **"attempt external call"** → drill returns `egress_reachable` → narrate: *"this laptop has internet, so the drill correctly refuses to claim an air gap. On the air-gapped venue box the same drill returns blocked."* | the detector works, and the product will not claim a guarantee it cannot prove |
| 6:15 | Append an entry to `models/registry.yaml` → refresh → it appears, is immediately selectable, and the decision trace names it | "new models addable later without redesign" |
| 6:45 | Close on the scale slide: one rented GPU today, refinery server tomorrow | vision |

## Say these three things out loud

1. **The weights are on rented hardware.** This is a demo host, not the
   product. A pod in someone else's datacentre is not sovereignty, and
   `gpu-host/README.md` already says so.
2. **Routing to a pod is a third-party call.** The sovereign claim is not
   demonstrated by this run. It is demonstrated by Plan B — the whole app on
   an air-gapped host with egress blocked and the workbench still answering.
3. **The refusals are the feature.** Beat 4:00 originally ended in a citation
   refusal, and beat 2:30 returned `ILLEGIBLE` across the board because the
   specimen image was a photograph of posters, not a scan. Both were the gate
   working. A system that never refuses is a system nobody should trust with
   an approval note.

## The three narrowed beats, and what replaced them

| Beat | Promised before | Delivered now | Why |
|---|---|---|---|
| 0:30 | code written, **runs in sandbox, test passes on screen** | code written; `exec_sandbox` shown disabled | no Docker on the demo laptop. Say so. |
| 2:30 | findings table from a scanned report | two-reader cross-check + `ILLEGIBLE` on disagreement | the previous specimen was not a scan. Use a real one. |
| 5:30 | red `SWB_BLOCKED_EGRESS` | `egress_reachable` + "air-gap NOT enforced here" | the drill is server-owned and honest; a laptop with internet cannot produce a block. |

## Preparation checklist
- [ ] All seven checkpoints pre-warmed (`ollama ps` on the pod, 7 rows resident)
- [ ] Watchdog running on the pod (`/var/log/watchdog.log`, polls every 5 s,
      restarts Ollama; verified to recover in ~1 s from a `kill -9`)
- [ ] `python kb/ingest.py demo/seed`
- [ ] `python demo/make_sample_docs.py`
- [ ] A **real** scanned document staged for beat 2:30
- [ ] Recorded fallback on a second machine — the SSH tunnel is now a single
      point of failure, and it is the only thing standing between you and a
      dead demo
- [ ] `python -m pytest tests -q` — 161 passed

## Venue failure modes
| Failure | Fallback |
|---|---|
| Pod unreachable mid-demo | watchdog restarts Ollama; if the pod itself is gone, the recorded fallback |
| Tunnel drops | re-run the tunnel; the app holds no inference state |
| Model missing | registry `enabled: false` + reroute to whatever is pulled |
| Cold load on stage | impossible while all seven are resident; if one evicts, expect 30–90 s |
| Agent loops | `MAX_STEPS` caps it and the budget is shown in every step event |
| A beat refuses | narrate it. A refusal on stage is a better answer than a fabricated finding. |
