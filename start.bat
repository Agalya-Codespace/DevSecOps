@echo off
setlocal EnableDelayedExpansion

echo.
echo  ╔══════════════════════════════════════════════════╗
echo  ║      AI-Driven DevSecOps Security Platform       ║
echo  ╚══════════════════════════════════════════════════╝
echo.

:: ── Check Docker ────────────────────────────────────────────────────────────
echo [1/5] Checking Docker...
docker --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker is not installed or not running.
    echo         Download from: https://docs.docker.com/get-docker/
    pause
    exit /b 1
)
for /f "tokens=3 delims= " %%v in ('docker --version') do echo        Docker %%v found.

docker compose version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Compose v2 not found. Please update Docker Desktop.
    pause
    exit /b 1
)
echo        Docker Compose found.

:: ── Setup .env ───────────────────────────────────────────────────────────────
echo.
echo [2/5] Setting up environment...
if not exist .env (
    echo        .env not found - creating from template...
    copy .env.example .env >nul

    :: Generate a random-ish secret key using PowerShell
    for /f %%i in ('powershell -Command "[System.BitConverter]::ToString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)).Replace('-','').ToLower()"') do set SECRET_KEY=%%i

    :: Replace placeholder in .env using PowerShell
    powershell -Command "(Get-Content .env) -replace 'change-me-generate-a-real-256-bit-secret-key', '%SECRET_KEY%' | Set-Content .env"
    echo        .env created with auto-generated SECRET_KEY.
) else (
    echo        .env already exists.
)

:: ── Build and start ──────────────────────────────────────────────────────────
echo.
echo [3/5] Building Docker images (this may take a few minutes on first run)...
docker compose down --remove-orphans >nul 2>&1
docker compose build --parallel
if errorlevel 1 (
    echo [ERROR] Docker build failed. Check the output above.
    pause
    exit /b 1
)

echo.
echo [4/5] Starting all services...
echo        Services: PostgreSQL, Redis, Backend API, Celery Worker, Frontend
docker compose up -d
if errorlevel 1 (
    echo [ERROR] Failed to start services.
    pause
    exit /b 1
)

:: ── Wait for backend ─────────────────────────────────────────────────────────
echo.
echo [5/5] Waiting for services to be ready...
set /a attempts=0
:WAIT_LOOP
set /a attempts+=1
if %attempts% gtr 45 (
    echo.
    echo [WARNING] Backend is taking longer than expected.
    echo           Check logs with: docker compose logs backend
    goto SHOW_URLS
)
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8000/health' -UseBasicParsing -TimeoutSec 2; exit 0 } catch { exit 1 }" >nul 2>&1
if errorlevel 1 (
    <nul set /p =.
    timeout /t 2 >nul
    goto WAIT_LOOP
)
echo.
echo        Backend is healthy!

:SHOW_URLS
echo.
echo  ╔══════════════════════════════════════════════════╗
echo  ║           Platform is running!                   ║
echo  ╚══════════════════════════════════════════════════╝
echo.
echo   Dashboard:      http://localhost:3000
echo   Backend API:    http://localhost:8000
echo   API Docs:       http://localhost:8000/api/docs
echo.
echo   Quick start:
echo     1. Open http://localhost:3000/register
echo     2. Create an account
echo     3. Projects -^> create a project
echo     4. Pipelines -^> create a pipeline -^> Trigger Run
echo     5. View the AI Security Report
echo.
echo   Useful commands:
echo     docker compose logs -f backend    (backend logs)
echo     docker compose logs -f frontend   (frontend logs)
echo     docker compose ps                 (service status)
echo     stop.bat                          (stop everything)
echo.

:: Open browser automatically
timeout /t 3 >nul
start http://localhost:3000

pause
