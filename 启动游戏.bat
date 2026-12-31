@echo off
title BangBang Zombie EX Launcher
cd /d "%~dp0"

set "PATH=C:\Program Files\nodejs;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Please install Node.js from https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies for first run...
  call npm install
)

echo.
echo ============================================
echo   BangBang Zombie EX is starting...
echo   Browser will open automatically.
echo   Close this window to stop the server.
echo ============================================
echo.

call npm run dev -- --port 5173 --open
pause
