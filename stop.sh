#!/usr/bin/env bash
# Stop all AI-DevSecOps services
set -e

BOLD="\033[1m"; GREEN="\033[0;32m"; CYAN="\033[0;36m"; RESET="\033[0m"

echo -e "\n${BOLD}${CYAN}━━ Stopping AI-DevSecOps Platform ${RESET}\n"
docker compose down --remove-orphans
echo -e "\n${GREEN}[✔]${RESET} All services stopped.\n"
