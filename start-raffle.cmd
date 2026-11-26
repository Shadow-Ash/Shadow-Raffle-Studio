@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-raffle.ps1"
if errorlevel 1 (
  echo.
  echo Could not start Tangem India Raffle Studio.
  pause
)
