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

REM Build the optimized production bundle so every page is compiled up front.
REM (Dev mode compiles each page on first visit, which is slow while browsing.)
echo Building optimized production bundle ^(compiles all pages once^)...
call npm run build
if errorlevel 1 (
    echo.
    echo Build failed. Fix the error above and re-run.
    pause
    exit /b 1
)

echo.
echo Starting production server on http://localhost:9002 ... (press Ctrl+C to stop)
echo (For active development with hot-reload instead, run:  npm run dev)
echo.
call npm run start

endlocal
