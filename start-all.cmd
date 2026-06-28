@echo off
REM Launch the backend and frontend, each in its own window.
echo Launching MeterMaestro backend and frontend in separate windows...
start "MeterMaestro Backend"  cmd /k "%~dp0start-backend.cmd"
start "MeterMaestro Frontend" cmd /k "%~dp0start-frontend.cmd"
echo.
echo   Backend:  http://localhost:8080
echo   Frontend: http://localhost:9002
echo.
echo Close each window (or press Ctrl+C in it) to stop that service.
