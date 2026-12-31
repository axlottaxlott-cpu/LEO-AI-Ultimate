@echo off
setlocal
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python from python.org first.& pause& exit /b 1)

echo Starting Leo AI gateway for phone and laptop...
start "Leo AI Gateway" cmd /k call "%~dp0backend\run_windows.bat"

echo Leo web app is at http://localhost:8080
start "" http://localhost:8080
python -m http.server 8080 --bind 127.0.0.1 -d www
pause
