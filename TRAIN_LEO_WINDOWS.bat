@echo off
setlocal
cd /d "%~dp0training"
echo ==========================================
echo        LEO AI - TRAIN YOUR OWN LEO (LoRA)
echo ==========================================
echo Needs: Python 3.10+, an NVIDIA GPU with 8 GB+ VRAM, and CUDA drivers.
where python >nul 2>nul || (echo ERROR: Install Python first.& pause& exit /b 1)
if not exist .venv (python -m venv .venv)
call .venv\Scripts\activate.bat
pip install -r requirements.txt || goto failed
python build_dataset.py || goto failed
REM 1.5B fits 8 GB GPUs. Use Qwen/Qwen2.5-3B-Instruct if you have 12 GB+.
python train_lora.py --base-model Qwen/Qwen2.5-1.5B-Instruct --data data/leo_train.jsonl --output outputs/leo-lora --epochs 3 || goto failed
python merge_export.py --base-model Qwen/Qwen2.5-1.5B-Instruct --adapter outputs/leo-lora --output outputs/leo-merged || goto failed
echo.
echo DONE. Merged model: training\outputs\leo-merged
echo Next: see training\README.md "Use it in Leo".
pause
exit /b 0
:failed
echo FAILED. Read the error above.
pause
exit /b 1
