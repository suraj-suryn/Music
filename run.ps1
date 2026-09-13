#!/usr/bin/env pwsh
<#
  SyncTunes launcher (Windows / PowerShell) — always exposes the app over the network.
  - Installs dependencies + .env files on first run
  - Starts backend + frontend dev servers in a new window (reachable on your LAN automatically)
  - Starts a free Cloudflare Quick Tunnel for each, so the app also gets a public HTTPS URL
  - Points the client/server at each other's tunnel URL and opens the public URL in a browser
    (Microsoft Edge preferred if installed, otherwise the system default browser)

  Note: re-running this while a previous instance is still up will start duplicate dev servers/
  tunnels — close the old PowerShell window and stop old tunnels first if needed.
#>

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$localUrl = "http://localhost:5173"

function Ensure-Deps($dir) {
  if (-not (Test-Path (Join-Path $dir 'node_modules'))) {
    Write-Host "Installing dependencies in $dir ..." -ForegroundColor Cyan
    npm install --prefix $dir
  }
}

function Ensure-EnvFile($dir) {
  $envFile = Join-Path $dir '.env'
  $example = Join-Path $dir '.env.example'
  if (-not (Test-Path $envFile) -and (Test-Path $example)) {
    Copy-Item $example $envFile
  }
}

function Set-EnvVar($envFile, $key, $value) {
  $lines = @()
  if (Test-Path $envFile) { $lines = @(Get-Content $envFile) }
  $found = $false
  $newLines = $lines | ForEach-Object {
    if ($_ -match "^\s*$key\s*=") { $found = $true; "$key=$value" } else { $_ }
  }
  if (-not $found) { $newLines += "$key=$value" }
  Set-Content -Path $envFile -Value $newLines
}

function Get-TunnelUrl($files, $timeoutSec = 30) {
  for ($i = 0; $i -lt $timeoutSec; $i++) {
    foreach ($f in $files) {
      if (Test-Path $f) {
        $content = Get-Content $f -Raw -ErrorAction SilentlyContinue
        if ($content -match 'https://[a-zA-Z0-9\-]+\.trycloudflare\.com') { return $Matches[0] }
      }
    }
    Start-Sleep -Seconds 1
  }
  return $null
}

# ---------- 1. Dependencies & .env files ----------
Ensure-Deps $root
Ensure-Deps (Join-Path $root 'server')
Ensure-Deps (Join-Path $root 'client')
Ensure-EnvFile (Join-Path $root 'server')
Ensure-EnvFile (Join-Path $root 'client')

# ---------- 2. cloudflared binary ----------
$toolsDir = Join-Path $root 'tools'
$cloudflared = Join-Path $toolsDir 'cloudflared.exe'
if (-not (Test-Path $cloudflared)) {
  New-Item -ItemType Directory -Force -Path $toolsDir | Out-Null
  Write-Host "Downloading cloudflared..." -ForegroundColor Cyan
  Invoke-WebRequest -Uri "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" -OutFile $cloudflared
}

# ---------- 3. Start backend + frontend dev servers ----------
Write-Host "Starting SyncTunes (backend :4000, frontend :5173) in a new window..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd `"$root`"; npm run dev"

Write-Host "Waiting for the local app to come up..." -ForegroundColor Cyan
$ready = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    $resp = Invoke-WebRequest -Uri $localUrl -UseBasicParsing -TimeoutSec 2
    if ($resp.StatusCode -eq 200) { $ready = $true; break }
  } catch { Start-Sleep -Seconds 1 }
}
if (-not $ready) {
  Write-Host "App didn't respond in time — it may still be starting; continuing anyway." -ForegroundColor Yellow
}

# ---------- 4. Public tunnels (always expose over the network) ----------
Write-Host "Opening Cloudflare Quick Tunnels for public internet access..." -ForegroundColor Cyan
$backendOut = New-TemporaryFile; $backendErr = New-TemporaryFile
$frontendOut = New-TemporaryFile; $frontendErr = New-TemporaryFile

Start-Process -FilePath $cloudflared -ArgumentList 'tunnel', '--url', 'http://localhost:4000' `
  -RedirectStandardOutput $backendOut -RedirectStandardError $backendErr -WindowStyle Hidden | Out-Null
Start-Process -FilePath $cloudflared -ArgumentList 'tunnel', '--url', 'http://localhost:5173' `
  -RedirectStandardOutput $frontendOut -RedirectStandardError $frontendErr -WindowStyle Hidden | Out-Null

$backendUrl = Get-TunnelUrl @($backendOut, $backendErr)
$frontendUrl = Get-TunnelUrl @($frontendOut, $frontendErr)

# ---------- 5. Wire the tunnel URLs into client/server config ----------
if ($backendUrl) {
  Set-EnvVar (Join-Path $root 'client\.env') 'VITE_SERVER_URL' $backendUrl
  Write-Host "Backend public URL:  $backendUrl" -ForegroundColor Green
} else {
  Write-Host "Could not get a backend tunnel URL — falling back to LAN/localhost only." -ForegroundColor Yellow
}

if ($frontendUrl) {
  Set-EnvVar (Join-Path $root 'server\.env') 'CLIENT_ORIGIN' "http://localhost:5173,$frontendUrl"
  # nodemon doesn't watch .env — nudge server.js's mtime so it auto-restarts and re-reads it
  (Get-Item (Join-Path $root 'server\server.js')).LastWriteTime = Get-Date
  Write-Host "Frontend public URL: $frontendUrl" -ForegroundColor Green
  Start-Sleep -Seconds 3   # give vite (.env watch) and nodemon (restart) a moment to pick up changes
} else {
  Write-Host "Could not get a frontend tunnel URL — falling back to LAN/localhost only." -ForegroundColor Yellow
}

# ---------- 6. Open the browser (prefer the public URL; Edge preferred, not required) ----------
$openUrl = if ($frontendUrl) { $frontendUrl } else { $localUrl }

$edgeCandidates = @(
  "$Env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "${Env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$Env:LocalAppData\Microsoft\Edge\Application\msedge.exe"
)
$edge = $edgeCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) {
  $cmd = Get-Command msedge -ErrorAction SilentlyContinue
  if ($cmd) { $edge = $cmd.Source }
}

if ($edge) {
  Write-Host "Opening $openUrl in Microsoft Edge..." -ForegroundColor Green
  Start-Process -FilePath $edge -ArgumentList $openUrl
} else {
  Write-Host "Edge not found — opening $openUrl in your default browser..." -ForegroundColor Green
  Start-Process $openUrl
}

Write-Host ""
Write-Host "SyncTunes is up:" -ForegroundColor Cyan
Write-Host "  Local:  $localUrl"
if ($frontendUrl) { Write-Host "  Public: $frontendUrl  (share this link/QR with anyone, anywhere)" }
Write-Host "Close the dev-server PowerShell window to stop the app; the tunnels stop when this session ends."
