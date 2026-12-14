@echo off
setlocal
where node >nul 2>nul
if not errorlevel 1 (
  node "%~dp0setup.mjs"
) else (
  echo Install Node.js 24 LTS from https://nodejs.org/en/download and reopen this starter.
  echo No model, sign-in or purchase has been started.
)
pause
