# Sovereign On-Prem Agentic AI Workbench

SIH PS 26117 (MRPL) — a self-hosted AI workbench designed for an air-gapped
# workstation. The application has no cloud fallback; host-level egress
# enforcement and the local audit head still require deployment validation.

> Full design dossier: [`../PS26117-sovereign-agentic-ai-workbench-dossier.md`](../PS26117-sovereign-agentic-ai-workbench-dossier.md)

## Architecture (one screen)

```
UI (browser) ── edge proxy ── orchestrator ── ollama (N models, registry-driven)
                                   │
                        agent loop (ReAct, JSON tools)
                                   │
     fs / exec_sandbox(no-net docker) / kb_search / ocr_vision / gen_docs
                                   │
              airlock network (internal:true) + iptables default-deny + witness log
```

| PS requirement | Where it lives |
|---|---|
| Auto model selection (≥2 task types) | `orchestrator/router/` — L0 rules → L1 classifier → L2 judge → `models/registry.yaml` |
| New models addable without redesign | `models/registry.yaml` (add entry, done — tested in `tests/test_router.py`) |
| Agentic multi-step + tools | `orchestrator/agent/loop.py` + `orchestrator/tools/` |
| Code execution | `orchestrator/tools/exec_sandbox.py`; fail-closed unless the explicit Docker override is used |
| Multimodal scans/drawings | `orchestrator/tools/ocr_vision.py` → local VLM lane; PaddleOCR integration is pending |
| Real deliverables | `orchestrator/tools/gen_docs.py` (Word/Excel/PowerPoint) |
| Grounded in org manuals | `kb/ingest.py` + `orchestrator/tools/kb_search.py` (lexical retrieval now; page-exact server verification) |
| Egress posture | `docker/docker-compose.yml` airlock topology + host firewall/witness; the UI reports enforcement as unverified until the target host drill passes |

## Quickstart (dev laptop, Windows or Linux)

```bash
# 1. local inference (install Ollama from ollama.com, then):
ollama pull qwen3:4b-instruct && ollama pull qwen3:8b && ollama pull qwen2.5-coder:7b \
  && ollama pull qwen3-vl:4b-instruct && ollama pull qwen3:14b

# 2. build the Bun/TypeScript UI and start the FastAPI boundary
bun install
bun run build
pip install -r orchestrator/requirements.txt
python -m uvicorn orchestrator.main:app --port 8000

# 3. seed + verify
python demo/make_sample_docs.py
python kb/ingest.py demo/seed
python -m pytest tests -q          # the full backend suite, one command
bun run check && bun test          # types + UI domain tests

# open http://127.0.0.1:8000
```

Without Docker, generated-code execution stays disabled; document-only and
non-code roles remain usable. VRAM profiles: `VRAM_BUDGET=8|16|24`.

## Routing lanes

The cascade is L0 rules → L1 semantic classifier → L2 judge → registry, and only
the last two steps can choose a checkpoint. L0 is deterministic, so a clear
signal never reaches a model.

**L1 is Laya** ([NandhaKishorM/laya](https://github.com/NandhaKishorM/laya),
Apache-2.0) — a single typed-choice forward pass, ~33 ms on CPU, which is the
right shape for the classification slot. It is an *optional* dependency because
it pulls torch:

```bash
pip install -r orchestrator/requirements-routing.txt
```

`LAYA_ENABLED` is tri-state:

| value | behaviour |
|---|---|
| `auto` (default) | use Laya if it imports; otherwise the keyword classifier, and `/api/registry` reports `laya: "not-installed"` |
| `1` | require Laya. A missing package reports `laya: "required-but-missing"` and the lane does not run |
| `0` | never use Laya, even if installed |

The workbench is fully functional without it — the keyword classifier is the
fallback, and the decision trace always names the engine that actually ran, so
the UI can never claim Laya drove a decision it did not. An uncalibrated Laya
answer (no confidence) is escalated to the L2 judge rather than allowed to
decide alone.

**Why `1` refuses rather than falls back.** Setting `1` is the operator naming
the engine they approved. Quietly degrading to a different classifier would run
something other than what was signed off on while the UI kept working — a
correct-looking result from the wrong engine. Failing loudly with the install
command is the honest outcome.

**On an air-gapped host**, pre-stage the checkpoint before the first classified
prompt, or the first fetch fails and the engine stands down to the keyword
classifier for the life of the process:

```bash
export HF_HOME=/opt/hf-cache && export HF_HUB_OFFLINE=1
```

**Needle** ([cactus-compute/needle](https://github.com/cactus-compute/needle))
was evaluated as a second L1 opinion and **rejected**: the L1 slot is a single
typed-choice call, and Needle's retrieval-augmented answering duplicates what
`kb_search` plus the L2 judge already do while adding a second runtime to
justify. It remains a flag (`NEEDLE_ENABLED`) and `/api/registry` reports
`needle: "not-integrated"`, so the deck and the product cannot drift apart.


## Sovereign deploy (the real thing, Linux + Docker)

Docker Compose keeps generated-code execution disabled and does not mount the
Docker socket. On a dedicated/disposable workstation, opt in only after reviewing
the daemon-control risk:

```bash
docker build -t swb-sandbox:latest sandbox/
docker compose -f docker/docker-compose.yml -f docker/docker-compose.sandbox.yml up -d --build
sudo bash monitor/setup-firewall.sh          # layer 2: default-deny + LOG
watch -n1 'dmesg | grep SWB_BLOCKED_EGRESS | tail'   # layer 3 witness
# UI on http://127.0.0.1:8080
# pull models INSIDE the airlock once (staging host), or restore from tar:
#   docker exec -it <ollama-cid> ollama pull qwen3:8b
```

With the explicit sandbox override, task containers use `--network none`, a
read-only root, dropped capabilities, and scoped `outputs/`/`uploads/` mounts.
The default deployment does not start them. See `monitor/README.md` for the
Zeek/Falco witness design.

## Offline bundle (venue insurance)

```bash
docker save ollama/ollama nginx:alpine qdrant/qdrant python:3.11-slim \
  swb-sandbox:latest swb-orchestrator:latest -o bundle/images.tar
tar -cf bundle/models.tar ~/.ollama/models          # or per-model GGUFs
pip download -r orchestrator/requirements.txt -d bundle/wheels
```
Restore on the air-gapped box; see `docker/offline-bundle.md`.

## Repository layout

```
models/registry.yaml      model registry (add-a-model-in-60-seconds)
orchestrator/             FastAPI app: router, agent loop, tools, audit
frontend/src/               Bun/TypeScript source for the workbench UI
ui/                         built, self-hosted browser assets
sandbox/                  sandbox image for exec_sandbox
kb/                       ingest pipeline + store
monitor/                  firewall script + witness docs
docker/                   compose (airlock topology), nginx, Dockerfiles
demo/                     sample docs generator, demo script, seed SOPs
tests/                    router and isolated FastAPI security-boundary tests
```

## Status / roadmap

- [x] Cascade router with explainable decisions + registry-driven selection
- [x] Laya semantic classifier as the L1 routing lane (optional; ships off on a
      host without it and says so — see "Routing lanes" above)
- [x] Governed NDJSON streaming loop with public decision trace and hash-chained local audit
- [x] Airlock compose topology + firewall/witness scripts + honest fixed-target egress probe
- [x] Word/Excel/PowerPoint generators and fail-closed sandbox command policy
- [x] OKF curated-concept lane alongside raw-evidence KB retrieval
- [ ] Qdrant + bge-m3 hybrid retrieval (interface fixed, see `kb/ingest.py` TODO)
- [ ] PaddleOCR-VL (official GGUF) ingest for scanned PDFs, kept as a second
      reader cross-checked against the VL lane; ColPali lane for P&ID search
- [ ] EmbeddingClassifier (bge-m3 prototypes) replacing keyword scorer
- [ ] Zeek/Falco → radar websocket; LDAP/SSO; Kannada lane (Navarasa)

Licenses: code written for this repo — keep it permissive; dependencies are
MIT/Apache (check `python-pptx` etc. before productizing). Models: Qwen and
gpt-oss are Apache-2.0; verify each model's license for internal PSU use.
