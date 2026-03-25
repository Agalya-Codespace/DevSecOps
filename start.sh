#!/usr/bin/env bash
# ============================================================
#  AI-DevSecOps Platform — One-Command Startup
#  Usage: ./start.sh
# ============================================================
set -e

BOLD="\033[1m"
GREEN="\033[0;32m"
YELLOW="\033[1;33m"
CYAN="\033[0;36m"
RED="\033[0;31m"
RESET="\033[0m"

banner() {
  echo -e "${BOLD}${CYAN}"
  echo "  ╔══════════════════════════════════════════════════╗"
  echo "  ║      AI-Driven DevSecOps Security Platform       ║"
  echo "  ║         RMD Engineering College, Chennai         ║"
  echo "  ╚══════════════════════════════════════════════════╝"
  echo -e "${RESET}"
}

log()  { echo -e "${GREEN}[✔]${RESET} $1"; }
warn() { echo -e "${YELLOW}[!]${RESET} $1"; }
err()  { echo -e "${RED}[✘]${RESET} $1"; }
step() { echo -e "\n${BOLD}${CYAN}━━ $1 ${RESET}"; }

banner

# ── Pre-flight checks ────────────────────────────────────────────────────────
step "Checking requirements"

if ! command -v docker &>/dev/null; then
  err "Docker is not installed. Install from https://docs.docker.com/get-docker/"
  exit 1
fi
log "Docker found: $(docker --version | cut -d' ' -f3 | tr -d ',')"

if ! docker compose version &>/dev/null 2>&1; then
  err "Docker Compose v2 not found. Update Docker Desktop or install the plugin."
  exit 1
fi
log "Docker Compose found: $(docker compose version --short)"

# ── .env setup ───────────────────────────────────────────────────────────────
step "Environment configuration"

if [ ! -f .env ]; then
  warn ".env not found — generating from .env.example with a random SECRET_KEY"
  cp .env.example .env

  # Generate a secure random SECRET_KEY
  if command -v python3 &>/dev/null; then
    SECRET=$(python3 -c "import secrets; print(secrets.token_hex(32))")
  elif command -v openssl &>/dev/null; then
    SECRET=$(openssl rand -hex 32)
  else
    SECRET="please-change-this-secret-key-$(date +%s)"
    warn "Could not auto-generate secret key. Please update SECRET_KEY in .env manually."
  fi

  # Replace the placeholder
  sed -i.bak "s/change-me-generate-a-real-256-bit-secret-key/${SECRET}/" .env
  rm -f .env.bak
  log ".env created with auto-generated SECRET_KEY"
else
  log ".env already exists"
fi

# ── ML model ─────────────────────────────────────────────────────────────────
step "ML Model"

MODEL_PATH="ml/models/threat_model.joblib"
if [ -f "$MODEL_PATH" ]; then
  log "Pre-trained model found at $MODEL_PATH"
else
  warn "Model not found — will train on first backend startup (auto-trains inside container)"
  mkdir -p ml/models
fi

# ── Docker build & start ──────────────────────────────────────────────────────
step "Building and starting all services"
echo -e "  Services: ${BOLD}PostgreSQL · Redis · Backend API · Frontend · Celery Worker${RESET}\n"

docker compose down --remove-orphans 2>/dev/null || true
docker compose build --parallel
docker compose up -d

# ── Wait for healthy backend ──────────────────────────────────────────────────
step "Waiting for services to be ready"

BACKEND_URL="http://localhost:8000/health"
MAX_WAIT=90
WAITED=0
printf "  Waiting for backend"

until curl -sf "$BACKEND_URL" &>/dev/null; do
  sleep 2
  WAITED=$((WAITED + 2))
  printf "."
  if [ $WAITED -ge $MAX_WAIT ]; then
    echo ""
    err "Backend did not become healthy after ${MAX_WAIT}s"
    echo ""
    warn "Showing backend logs for diagnosis:"
    docker compose logs backend --tail=40
    exit 1
  fi
done
echo ""
log "Backend is healthy (${WAITED}s)"

FRONTEND_URL="http://localhost:3000"
printf "  Waiting for frontend"
WAITED=0
until curl -sf "$FRONTEND_URL" &>/dev/null; do
  sleep 2
  WAITED=$((WAITED + 2))
  printf "."
  if [ $WAITED -ge 60 ]; then
    echo ""
    warn "Frontend took too long — check: docker compose logs frontend"
    break
  fi
done
echo ""
log "Frontend is ready"

# ── Summary ───────────────────────────────────────────────────────────────────
echo ""
echo -e "${BOLD}${GREEN}╔══════════════════════════════════════════════════╗"
echo -e "║            🚀 Platform is running!               ║"
echo -e "╚══════════════════════════════════════════════════╝${RESET}"
echo ""
echo -e "  ${BOLD}Frontend (Dashboard):${RESET}  ${CYAN}http://localhost:3000${RESET}"
echo -e "  ${BOLD}Backend API:${RESET}           ${CYAN}http://localhost:8000${RESET}"
echo -e "  ${BOLD}API Documentation:${RESET}     ${CYAN}http://localhost:8000/api/docs${RESET}"
echo ""
echo -e "  ${BOLD}Quick start:${RESET}"
echo -e "    1. Open ${CYAN}http://localhost:3000/register${RESET}"
echo -e "    2. Create an account"
echo -e "    3. Go to Projects → create a project"
echo -e "    4. Go to Pipelines → create a pipeline → Trigger Run"
echo -e "    5. View the full AI security report with all 9 modules"
echo ""
echo -e "  ${BOLD}Useful commands:${RESET}"
echo -e "    ${YELLOW}docker compose logs -f backend${RESET}    # backend logs"
echo -e "    ${YELLOW}docker compose logs -f frontend${RESET}   # frontend logs"
echo -e "    ${YELLOW}docker compose ps${RESET}                 # service status"
echo -e "    ${YELLOW}./stop.sh${RESET}                         # stop everything"
echo ""
