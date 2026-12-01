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

REM Serve the optimized production bundle. It is rebuilt only when source files or NEXT_PUBLIC_*
REM settings changed since the last build, so a normal start takes seconds.
REM (Dev mode, "npm run dev", compiles each page on first visit and runs unminified React with extra
REM checks: several times slower while browsing. Use it only while editing code.)
echo Starting the production server on http://localhost:9002 ... (press Ctrl+C to stop)
echo (Builds first only if something changed. Force a rebuild with:  node scripts\build-if-stale.mjs --force)
echo.
call npm run serve
if errorlevel 1 (
    echo.
    echo Build or start failed. Fix the error above and re-run.
    pause
    exit /b 1
)

endlocal
