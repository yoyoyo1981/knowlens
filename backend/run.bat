@echo off
chcp 65001 > nul
echo ============================================
echo   Knowledge Assistant - Backend
echo   Using Local LLM (Ollama + qwen2.5:7b)
echo ============================================
echo.

REM Check Ollama is running
echo Checking Ollama...
curl -s http://localhost:11434/api/tags > nul 2>&1
if errorlevel 1 (
    echo [ERROR] Ollama is not running!
    echo Please start Ollama first.
    echo.
    pause
    exit /b 1
)
echo Ollama: OK
echo.

REM Create venv if not exists
if not exist venv (
    echo Creating virtual environment with Python 3.12...
    "C:\Users\%USERNAME%\AppData\Local\Programs\Python\Python312\python.exe" -m venv venv
    if errorlevel 1 (
        echo [ERROR] Failed to create venv. Please check Python 3.12 installation.
        pause
        exit /b 1
    )
)

call venv\Scripts\activate

REM Install dependencies if needed
pip show ollama > nul 2>&1
if errorlevel 1 (
    echo Installing dependencies...
    pip install -r requirements.txt -q
)

REM Check .env file
if not exist .env (
    echo.
    echo [WARNING] .env file not found!
    copy .env.example .env
    echo .env file created.
)

if not exist documents mkdir documents
if not exist data mkdir data

echo.
echo ============================================
echo   Starting server on http://localhost:8000
echo   API docs: http://localhost:8000/docs
echo ============================================
echo.

python main.py
