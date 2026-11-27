@echo off
setlocal
echo ==================================================
echo   MeterMaestro - Backend (Spring Boot, port 8080)
echo ==================================================
echo.
echo Requires: Java 21, Maven, and SQL Server running on localhost:1433
echo           with a database named MeterMaestroDB (see RUN.md for a Docker command).
echo Profile:  demo (creates super@platform.com so  npm run seed:demo  can load demo data).
echo          Set MM_PROFILE to override, e.g.  set MM_PROFILE=default
echo.
if "%MM_PROFILE%"=="" set MM_PROFILE=demo

REM Free port 8080 if a previous instance is still holding it.
for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":8080" ^| findstr "LISTENING"') do (
    echo Stopping existing process on port 8080 ^(PID %%p^)...
    taskkill /F /PID %%p >nul 2>&1
)

cd /d "%~dp0backend"
echo Starting backend... (press Ctrl+C to stop)
echo.
call mvn spring-boot:run -Dmaven.test.skip=true -Dspring-boot.run.profiles=%MM_PROFILE%

endlocal
