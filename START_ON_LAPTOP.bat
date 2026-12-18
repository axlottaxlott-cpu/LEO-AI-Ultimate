@echo off
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python from python.org first.& pause& exit /b 1)
echo Leo is at http://localhost:8080  - keep this window open while you use it.
start "" http://localhost:8080
python -m http.server 8080 --bind 127.0.0.1 -d www
pause
