# Phase: 01-demo-blockers
# Objective: Resolve priority 1 demo blockers identified in gap analysis

## Steps

### 1. Fix KB Pagination / Citations
- **Goal:** Fix the issue where all KB concepts ingest as `p1` (page 1), causing hallucinated citations like `[SOP/MECH/042 p14]`.
- **Implementation:** 
  1. Inspect `orchestrator/kb/okf.py` and `orchestrator/kb/ingest.py` to identify where page numbers are assigned.
  2. Implement rudimentary chunk-based or line-based pagination if actual page numbers aren't present in the source, OR enforce that the agent stops emitting hallucinated page numbers for OKF concepts by updating the system prompt.
  3. Ensure citations reflect reality.

### 2. Live test of Vision Model (Qwen3-VL-4B)
- **Goal:** Verify that the `ocr_vision.py` tool functions correctly against the actual GPU pod running `qwen3-vl:4b-instruct`.
- **Implementation:** 
  1. Write a standalone test script `scripts/test_vision_live.py`.
  2. The script should instantiate the tool and test it with a sample image (e.g. from the UI or docs).
  3. Ensure the SSH tunnel connection correctly forwards the inference request.

### 3. Deploy Laya semantic routing
- **Goal:** Upgrade the routing engine from keyword-based to semantic by installing and activating Laya.
- **Implementation:**
  1. Create a script or document the SSH commands required to run `pip install laya` on the RunPod instance.
  2. Update `orchestrator/router/laya_engine.py` (if needed) to ensure it correctly falls back or connects.
  3. Verify via `/api/registry` that Laya is reported as active.
