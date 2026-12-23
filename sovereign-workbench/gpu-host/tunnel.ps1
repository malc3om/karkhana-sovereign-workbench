<#
.SYNOPSIS
  Plan B, step 3: open the tunnel from the Windows laptop to the GPU pod.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\gpu-host\tunnel.ps1 -Host 213.1.2.3 -Port 22000

.DESCRIPTION
  The pod serves the workbench on its own loopback (127.0.0.1:8000) and
  nothing is published. This forwards your laptop's 8000 to it over SSH, so the
  workbench opens in your normal browser at native speed.

  This is deliberately NOT Remote Desktop. RDP would put the whole Linux
  desktop inside a second hop and you would end up driving Chrome over RDP to
  test a browser app, which is miserable and tells you nothing about how the UI
  actually feels to a user. The tunnel keeps the browser local.

  ExitOnForwardFailure is set so a busy local port fails immediately and loudly
  instead of appearing to connect and then silently dropping frames mid-demo.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Host,
  [int]$Port = 22,
  [string]$User = "root",
  [int]$LocalPort = 8000,
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command ssh -ErrorAction SilentlyContinue)) {
  Write-Error "ssh not found. Install the Windows OpenSSH client, or use the one bundled with Git for Windows."
}

$localHealth = "http://127.0.0.1:$LocalPort/api/health"
$sshArgs = @(
  "-N",
  "-L", "${LocalPort}:127.0.0.1:8000",
  "-p", "$Port",
  "-o", "ExitOnForwardFailure=yes",
  "-o", "ServerAliveInterval=30",
  "-o", "ServerAliveCountMax=3",
  "${User}@${Host}"
)

# Refuse to start on top of a port that is already answering. Almost always
# means a previous tunnel is still open, and the new one would fail confusingly.
$busy = $false
try {
  Invoke-WebRequest -Uri $localHealth -TimeoutSec 2 -UseBasicParsing | Out-Null
  $busy = $true
} catch { }

if ($busy) {
  Write-Host "Port $LocalPort is already serving the workbench." -ForegroundColor Yellow
  if (-not $NoBrowser) { Start-Process "http://127.0.0.1:$LocalPort" }
  Write-Host "Open: http://127.0.0.1:$LocalPort"
  exit 0
}

Write-Host "Tunnel: 127.0.0.1:$LocalPort  ->  ${User}@${Host}:$Port -> pod 127.0.0.1:8000" -ForegroundColor Cyan
$proc = Start-Process -FilePath "ssh" -ArgumentList $sshArgs -PassThru -WindowStyle Hidden
Write-Host "ssh pid $($proc.Id). Keep this window open; closing it drops the demo." -ForegroundColor DarkGray

$ok = $false
for ($i = 0; $i -lt 40; $i++) {
  Start-Sleep -Milliseconds 500
  if ($proc.HasExited) {
    Write-Error "ssh exited immediately (code $($proc.ExitCode)). Check the host, port, user and key, and that nothing else holds local port $LocalPort."
  }
  try {
    $r = Invoke-WebRequest -Uri $localHealth -TimeoutSec 2 -UseBasicParsing
    if ($r.StatusCode -eq 200) { $ok = $true; break }
  } catch { }
}

if (-not $ok) {
  Write-Warning "Tunnel opened but /api/health did not answer in 20s."
  Write-Warning "If the pod is up, start it there first:  bash gpu-host/start-pod.sh"
  Write-Warning "Ctrl-C to stop forwarding."
  while ($true) { Start-Sleep 5 }
}

Write-Host ""
Write-Host "Connected. Workbench health: OK" -ForegroundColor Green
try {
  $auth = Invoke-RestMethod -Uri "http://127.0.0.1:$LocalPort/api/auth/status" -TimeoutSec 5
  Write-Host ("auth: " + ($auth | ConvertTo-Json -Compress))
} catch { }

if (-not $NoBrowser) { Start-Process "http://127.0.0.1:$LocalPort" }
Write-Host "Open: http://127.0.0.1:$LocalPort" -ForegroundColor Green
Write-Host ""
Write-Host "Before you present, confirm the box can actually answer:"
Write-Host "  1. /api/auth/status shows setup_required -> create the admin once"
Write-Host "  2. send one real chat, read the decision trace, confirm it names the engine that ran"
Write-Host "  3. pre-warm the models you will use; a cold load is 30-90s and will not fit a 7-minute slot"
Write-Host ""
Write-Host "Ctrl-C to close the tunnel."

try {
  while (-not $proc.HasExited) { Start-Sleep 5 }
} finally {
  if (-not $proc.HasExited) { Stop-Process -Id $proc.Id -Force }
  Write-Host "Tunnel closed."
}
