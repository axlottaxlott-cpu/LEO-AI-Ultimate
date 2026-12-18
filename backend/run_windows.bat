@echo off
setlocal
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python 3.11+ first.& pause& exit /b 1)
if not exist .venv python -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install -r requirements.txt
if errorlevel 1 goto failed
if not exist .env copy .env.example .env
echo Edit backend\.env and set LEO_API_KEY before exposing this service.
python -m uvicorn app:app --host 127.0.0.1 --port 8000
:failed
pause
