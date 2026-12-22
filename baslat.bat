@echo off
setlocal
title Kirilir Nakliyat 3D
cd /d "%~dp0"

set "PY="
py -3 --version >nul 2>&1 && set "PY=py -3"
if not defined PY ( python --version >nul 2>&1 && set "PY=python" )
if not defined PY (
  echo.
  echo   HATA: Python bulunamadi.
  echo   https://www.python.org/downloads/ adresinden kur, kurulumda "Add python.exe to PATH" kutusunu isaretle.
  echo.
  pause
  exit /b 1
)

%PY% "%~dp0sunucu.py" %*
if errorlevel 1 pause
endlocal
