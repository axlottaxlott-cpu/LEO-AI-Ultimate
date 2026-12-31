@echo off
setlocal
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python 3.11+ first.& pause& exit /b 1)
if not exist .venv python -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install -r requirements.txt
if errorlevel 1 goto failed
if not exist .env copy .env.example .env
echo.
echo Leo gateway is available on this laptop's private network.
echo Set LEO_API_KEY in backend\.env before connecting a phone.
echo Keep Windows Firewall restricted to your Private network.
python -m uvicorn app:app --host 0.0.0.0 --port 8000
:failed
pause
