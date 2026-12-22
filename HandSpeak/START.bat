@echo off
setlocal
cd /d "%~dp0"
set PYTHONDONTWRITEBYTECODE=1
set "PY=python"
python -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if errorlevel 1 set "PY=py -3"
%PY% -c "import sys; assert sys.version_info >= (3,10)" >nul 2>&1
if errorlevel 1 (
 echo Install Python 3.10 or newer from python.org with Add Python to PATH, then retry.
 pause
 exit /b 1
)
set "PYTHONPATH=%CD%\.packages"
%PY% -c "import flask; from importlib.metadata import version; assert version('flask').startswith('3.1.')" >nul 2>&1
if errorlevel 1 (
 echo Installing Flask into this folder only...
 %PY% -m pip install --disable-pip-version-check --target ".packages" -r requirements.txt
 if errorlevel 1 (
  echo Could not install Flask. Check your connection and try again.
  pause
  exit /b 1
 )
)
%PY% run.py
if errorlevel 1 pause

