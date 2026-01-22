@echo off
chcp 65001 > nul
echo ============================================
echo   Knowledge Assistant - Frontend
echo   (API-connected version)
echo ============================================
echo.

REM Check node_modules
if not exist node_modules (
    echo Installing dependencies...
    npm install
)

echo.
echo Starting development server on http://localhost:3000
echo.

npm run dev
