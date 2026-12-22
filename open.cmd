@echo off
setlocal
cd /d "%~dp0" || exit /b 1
.venv\Scripts\python.exe scripts\windows_service.py open
if errorlevel 1 (
    echo Check setup.cmd and local\errors.log.
    pause
    exit /b 1
)
