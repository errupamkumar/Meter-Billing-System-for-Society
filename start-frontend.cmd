@echo off
setlocal
echo ==================================================
echo   MeterMaestro - Frontend (Next.js, port 9002)
echo ==================================================
echo.

cd /d "%~dp0"

REM Install dependencies on first run.
if not exist "node_modules" (
    echo Installing dependencies ^(first run, this may take a few minutes^)...
    call npm install
    echo.
)

echo Starting frontend on http://localhost:9002 ... (press Ctrl+C to stop)
echo.
call npm run dev

endlocal
