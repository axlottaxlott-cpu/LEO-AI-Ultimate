@echo off
setlocal
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python 3.11+ first.& pause& exit /b 1)
if not exist .venv python -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install -r requirements.txt
if errorlevel 1 goto failed
if not exist .env copy .env.example .env
findstr /R /C:"^LEO_API_KEY=." .env >nul
if errorlevel 1 (
  echo Set a long random LEO_API_KEY in backend\.env before starting the gateway.
  echo Then run this file again.
  pause
  exit /b 1
)
echo.
echo Leo gateway listens only on this laptop at http://127.0.0.1:8000.
echo To use it from a phone, expose it through a trusted HTTPS tunnel.
echo Keep the gateway key private.
python -m uvicorn app:app --host 127.0.0.1 --port 8000
:failed
pause
