@echo off
setlocal
cd /d "%~dp0" || exit /b 1
py -3 -c "import sys; sys.exit(0 if sys.version_info >= (3,11) else 'Python 3.11+ required')" || goto fail
node -e "if(Number(process.versions.node.split('.')[0])<22)throw Error('Node.js 22+ required')" || goto fail
curl.exe --version >nul || goto fail
py -3 -m venv .venv || goto fail
.venv\Scripts\python.exe -m pip install -r requirements.txt || goto fail
call npm.cmd install --ignore-scripts || goto fail
call open.cmd
exit /b %errorlevel%
:fail
echo Setup failed. Check the error above and docs\Quick-Start.md.
pause
exit /b 1
