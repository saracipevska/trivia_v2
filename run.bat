@echo off
title Trivia Game
cd /d "%~dp0"

rem Find a working Python (skips the Microsoft Store "python" stub)
set "PY="
python --version >nul 2>&1 && set "PY=python"
if not defined PY (
    py --version >nul 2>&1 && set "PY=py"
)
if not defined PY (
    if exist "%LOCALAPPDATA%\Python\bin\python.exe" set "PY=%LOCALAPPDATA%\Python\bin\python.exe"
)
if not defined PY (
    echo.
    echo  Python was not found. Install it from https://www.python.org/downloads/
    echo  ^(tick "Add python.exe to PATH"^) and run this file again.
    echo.
    pause
    exit /b 1
)

echo.
echo  Installing / checking dependencies...
"%PY%" -m pip install -r requirements.txt --quiet

echo.
echo  Starting Trivia Game server...
echo  Open your browser and go to: http://localhost:5000
echo.

"%PY%" app.py
pause
