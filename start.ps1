$ErrorActionPreference = "Stop"

function Write-Header {
    Write-Host ""
    Write-Host "  +==================================================+" -ForegroundColor Cyan
    Write-Host "  |      AI-Driven DevSecOps Security Platform       |" -ForegroundColor Cyan
    Write-Host "  |         RMD Engineering College, Chennai         |" -ForegroundColor Cyan
    Write-Host "  +==================================================+" -ForegroundColor Cyan
    Write-Host ""
}

function Write-Step($msg) { Write-Host "`n-- $msg" -ForegroundColor Cyan }
function Write-OK($msg)   { Write-Host "[OK] $msg" -ForegroundColor Green }
function Write-Warn($msg) { Write-Host "[!] $msg" -ForegroundColor Yellow }
function Write-Err($msg)  { Write-Host "[ERR] $msg" -ForegroundColor Red }

Write-Header

Write-Step "Checking requirements"

try {
    $dv = docker --version 2>&1
    Write-OK "Docker found: $dv"
} catch {
    Write-Err "Docker is not installed or not running."
    Write-Host "    Download from: https://docs.docker.com/get-docker/"
    exit 1
}

try {
    docker compose version | Out-Null
    Write-OK "Docker Compose v2 found"
} catch {
    Write-Err "Docker Compose v2 not found. Please update Docker Desktop."
    exit 1
}

Write-Step "Environment configuration"

if (-not (Test-Path ".env")) {
    Write-Warn ".env not found - generating from template..."
    Copy-Item ".env.example" ".env"
    $bytes = [System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
    $secretKey = [System.BitConverter]::ToString($bytes).Replace("-","").ToLower()
    $content = Get-Content ".env" -Raw
    $content = $content -replace "change-me-generate-a-real-256-bit-secret-key", $secretKey
    Set-Content ".env" $content -NoNewline
    Write-OK ".env created with auto-generated SECRET_KEY"
} else {
    Write-OK ".env already exists"
}

Write-Step "Building Docker images (first run takes a few minutes)"
Write-Host "  Services: PostgreSQL, Redis, Backend API, Celery Worker, Frontend"

docker compose down --remove-orphans 2>$null
docker compose build --parallel
if ($LASTEXITCODE -ne 0) { Write-Err "Build failed. Check output above."; exit 1 }

Write-Step "Starting all services"
docker compose up -d
if ($LASTEXITCODE -ne 0) { Write-Err "Failed to start services."; exit 1 }

Write-Step "Waiting for services to be ready"
Write-Host "  Waiting for backend" -NoNewline

$maxWait = 90
$waited  = 0
$healthy = $false

while ($waited -lt $maxWait) {
    Start-Sleep -Seconds 2
    $waited += 2
    Write-Host "." -NoNewline
    try {
        $resp = Invoke-WebRequest -Uri "http://localhost:8000/health" -UseBasicParsing -TimeoutSec 3
        if ($resp.StatusCode -eq 200) { $healthy = $true; break }
    } catch {}
}

Write-Host ""

if ($healthy) {
    Write-OK "Backend is healthy! ($waited s)"
} else {
    Write-Warn "Backend is taking longer than expected."
    Write-Host "    Check with: docker compose logs backend"
}

Write-Host ""
Write-Host "  Platform is running!" -ForegroundColor Green
Write-Host ""
Write-Host "  Dashboard : http://localhost:3000" -ForegroundColor Cyan
Write-Host "  API       : http://localhost:8000" -ForegroundColor Cyan
Write-Host "  API Docs  : http://localhost:8000/api/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "  docker compose logs -f backend" -ForegroundColor Yellow
Write-Host "  docker compose ps" -ForegroundColor Yellow
Write-Host "  .\stop.ps1" -ForegroundColor Yellow
Write-Host ""

Start-Process "http://localhost:3000"