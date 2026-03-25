# Stop all AI-DevSecOps services
Write-Host "`n━━ Stopping AI-DevSecOps Platform" -ForegroundColor Cyan
docker compose down --remove-orphans
Write-Host "`n[✔] All services stopped.`n" -ForegroundColor Green
