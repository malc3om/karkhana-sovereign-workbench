# Verification for 01-demo-blockers

## 1. KB Pagination / Citations
- [ ] Run a query that fetches OKF concepts.
- [ ] Ensure that the citations in the generated answer do NOT contain hallucinated page numbers for OKF concepts, OR they contain accurate line/chunk references.

## 2. Live test of Vision Model
- [ ] `scripts/test_vision_live.py` executes successfully without errors.
- [ ] The script connects to the remote Ollama instance (`127.0.0.1:11435` tunnel).
- [ ] The model successfully processes the image and returns text/JSON.

## 3. Deploy Laya semantic routing
- [ ] The `laya` package is documented/installed.
- [ ] The orchestrator's `/api/registry` or `/api/system` endpoint reports `laya` as active (not "not-installed").
