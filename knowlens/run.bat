@echo off
echo Starting Knowlens Frontend (New UI)...
echo.

REM Check node_modules
if not exist node_modules (
    echo Installing dependencies...
    npm install
)

echo.
echo Starting development server on http://localhost:3000
echo.

npm run dev -- -H 0.0.0.0
