@echo off
chcp 65001 > nul
setlocal enabledelayedexpansion

echo.
echo ============================================
echo   Knowlens - IT Knowledge Management System
echo ============================================
echo.
echo [1] Local Mode    - Ollama (offline)
echo [2] Cloud Mode    - Groq + HuggingFace (recommended)
echo [3] Frontend Only - Connect to cloud backend
echo [Q] Quit
echo.
set /p choice="Select mode: "

if /i "%choice%"=="1" goto LOCAL_MODE
if /i "%choice%"=="2" goto CLOUD_MODE
if /i "%choice%"=="3" goto FRONTEND_ONLY
if /i "%choice%"=="Q" goto END
goto END

:LOCAL_MODE
echo.
echo Starting in LOCAL mode (Ollama required)...
echo.

REM Check Ollama is running
curl -s http://localhost:11434/api/tags > nul 2>&1
if errorlevel 1 (
    echo [ERROR] Ollama is not running!
    echo Please start Ollama first and ensure qwen2.5:7b model is installed.
    echo   ollama pull qwen2.5:7b
    echo   ollama pull nomic-embed-text
    pause
    goto END
)
echo Ollama: OK

REM Update .env to use Ollama
cd /d "%~dp0backend"
if exist .env (
    powershell -Command "(Get-Content .env) -replace 'LLM_PROVIDER=groq', 'LLM_PROVIDER=ollama' | Set-Content .env"
)
cd /d "%~dp0"
goto START_SERVERS

:CLOUD_MODE
echo.
echo Starting in CLOUD mode (Groq + HuggingFace)...
echo.

REM Update .env to use Groq
cd /d "%~dp0backend"
if exist .env (
    powershell -Command "(Get-Content .env) -replace 'LLM_PROVIDER=ollama', 'LLM_PROVIDER=groq' | Set-Content .env"
)
cd /d "%~dp0"
goto START_SERVERS

:START_SERVERS
echo.
echo ============================================
echo   Starting Backend Server...
echo ============================================
cd /d "%~dp0backend"

if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
)

call venv\Scripts\activate
pip show fastapi > nul 2>&1
if errorlevel 1 (
    echo Installing dependencies...
    pip install -r requirements.txt -q
)

if not exist documents mkdir documents
if not exist data mkdir data

start "Knowlens Backend" cmd /k "call venv\Scripts\activate && python main.py"
cd /d "%~dp0"

echo Backend starting on http://localhost:8000
echo Waiting for backend to be ready...
timeout /t 5 /nobreak > nul

echo.
echo ============================================
echo   Starting Frontend Server...
echo ============================================
cd /d "%~dp0knowlens"

if not exist node_modules (
    echo Installing dependencies...
    call npm install
)

REM Update .env.local to use local backend
if exist .env.local (
    powershell -Command "(Get-Content .env.local) -replace 'NEXT_PUBLIC_API_URL=https://knowlens.onrender.com', 'NEXT_PUBLIC_API_URL=http://localhost:8000' | Set-Content .env.local"
)

start "Knowlens Frontend" cmd /k "npm run dev"
cd /d "%~dp0"

echo.
echo ============================================
echo   Knowlens is starting!
echo ============================================
echo.
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:8000
echo   API Docs: http://localhost:8000/docs
echo.
echo   Press any key to open the app in browser...
pause > nul
start http://localhost:3000
goto END

:FRONTEND_ONLY
echo.
echo Starting Frontend Only (connecting to cloud backend)...
echo.
cd /d "%~dp0knowlens"

if not exist node_modules (
    echo Installing dependencies...
    call npm install
)

REM Update .env.local to use cloud backend
if exist .env.local (
    powershell -Command "(Get-Content .env.local) -replace 'NEXT_PUBLIC_API_URL=http://localhost:8000', 'NEXT_PUBLIC_API_URL=https://knowlens.onrender.com' | Set-Content .env.local"
)

echo.
echo ============================================
echo   Starting Frontend (Cloud Backend)
echo ============================================
echo.
echo   Frontend: http://localhost:3000
echo   Backend:  https://knowlens.onrender.com
echo.
start "Knowlens Frontend" cmd /k "npm run dev"
timeout /t 3 /nobreak > nul
start http://localhost:3000
cd /d "%~dp0"
goto END

:END
echo.
endlocal
