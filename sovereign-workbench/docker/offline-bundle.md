# Offline bundle — install on a machine with zero internet

Build on a staging host with the same OS/arch as the venue box:

```bash
mkdir -p bundle
docker compose -f docker/docker-compose.yml build
docker tag sovereign-workbench-orchestrator swb-orchestrator:latest
docker save ollama/ollama:latest nginx:alpine qdrant/qdrant:latest \
  python:3.11-slim swb-sandbox:latest swb-orchestrator:latest \
  -o bundle/images.tar

# model weights (pick per VRAM profile; 16 GB profile shown, 2026-09-21 list)
# 8 GB profile:  qwen3:4b-instruct qwen3:8b qwen2.5-coder:7b
#                qwen3-vl:4b-instruct paddleocr-vl:0.9b qwen3-embedding:0.6b
# 16 GB profile: 8 GB set + qwen3:14b qwen3-vl:8b
ollama pull qwen3:4b-instruct qwen3:8b qwen3:14b qwen2.5-coder:7b \
  qwen3-vl:4b-instruct qwen3-vl:8b qwen3-embedding:0.6b

# PaddleOCR-VL-1.6 has NO official Ollama tag — build from the official GGUF
# (PaddlePaddle/PaddleOCR-VL-1.6-GGUF, Apache-2.0). The mmproj file is the
# vision encoder; both files must be staged on the SSD.
#   Modelfile:
#     FROM ./PaddleOCR-VL-1.6-GGUF.gguf
#     (attach mmproj per `ollama create` multimodal docs)
ollama create paddleocr-vl:0.9b -f Modelfile.paddleocr
# community alternative if create fails: ollama pull MedAIBase/PaddleOCR-VL:0.9b

tar -cf bundle/models-16g.tar -C ~/.ollama models

pip download -r orchestrator/requirements.txt -d bundle/wheels
# optional semantic-routing lane (pulls torch; only if the venue box has VRAM):
# pip download -r orchestrator/requirements-routing.txt -d bundle/wheels
cp -r . bundle/workbench-src
```

Restore air-gapped:

```bash
docker load -i bundle/images.tar
mkdir -p ~/.ollama && tar -xf bundle/models-16g.tar -C ~/.ollama
docker compose -f docker/docker-compose.yml up -d
sudo bash monitor/setup-firewall.sh
```

Verification on the target box (must all hold before the demo):

```bash
curl -m 5 https://api.openai.com && echo "FAIL: egress open" || echo "OK: egress denied"
docker exec <orchestrator-cid> python -c "import httpx; \
  httpx.get('https://pypi.org', timeout=3)" || echo "OK: orchestrator cannot egress"
python -m tests.test_router
```
