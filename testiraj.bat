@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title Charter - Testovi
set "PYTHONUTF8=1"
set "BACKEND_RESULT=1"

echo.
echo ==================== BACKEND TESTOVI ====================
echo Svaki test prikazuje naziv i PASSED ili FAILED.
echo Ispis testova prikazuje se odmah, a greske s punim detaljima.
echo.

"backend\.venv\Scripts\python.exe" -m pytest -vv -s --tb=long -rA
set "BACKEND_RESULT=%ERRORLEVEL%"

echo.
echo ======================= REZULTAT =======================
echo Backend izlazni kod:  %BACKEND_RESULT%
echo Kod 0 znaci da su svi testovi te skupine prosli.
echo.

set "TEST_RESULT=1"
if "%BACKEND_RESULT%"=="0" set "TEST_RESULT=0"
if "%TEST_RESULT%"=="0" (
    echo Svi testovi su prosli.
) else (
    echo Neki testovi nisu prosli ili se nisu mogli pokrenuti. Detalji su iznad.
)
echo.

if /i not "%~1"=="--no-pause" (
    echo Pritisnite bilo koju tipku za zatvaranje prozora.
    pause >nul
)
exit /b %TEST_RESULT%

