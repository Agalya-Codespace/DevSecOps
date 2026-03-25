@echo off
echo.
echo  Stopping AI-DevSecOps Platform...
echo.
docker compose down --remove-orphans
echo.
echo  All services stopped.
echo.
pause
