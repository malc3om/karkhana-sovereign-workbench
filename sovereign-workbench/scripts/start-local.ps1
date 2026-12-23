# Start KARKHANA local orchestrator connected to the RunPod RTX PRO 6000 Blackwell pod
$env:OLLAMA_BASE = "http://127.0.0.1:11435"
$env:SWB_INFERENCE_SSH = if ($env:SWB_INFERENCE_SSH) { $env:SWB_INFERENCE_SSH } else { "user@203.0.113.10:2222" }
$env:SWB_SSH_KEY = if ($env:SWB_SSH_KEY) { $env:SWB_SSH_KEY } else { "$HOME\.ssh\id_ed25519" }
$env:SWB_PROFILE = "gpu"
$env:VRAM_BUDGET = "96"
$env:COOKIE_SECURE = "0"

Write-Host "KARKHANA Sovereign Workbench starting..." -ForegroundColor Cyan
Write-Host "  Ollama Tunnel: $env:OLLAMA_BASE" -ForegroundColor Gray
Write-Host "  Remote GPU Host: $env:SWB_INFERENCE_SSH" -ForegroundColor Gray
Write-Host "  VRAM Budget: $env:VRAM_BUDGET GB" -ForegroundColor Gray

python -m uvicorn orchestrator.main:app --port 8000
