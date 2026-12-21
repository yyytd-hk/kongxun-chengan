@echo off
setlocal
cd /d "%~dp0"

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-kxza.ps1"
set "KXZA_EXIT_CODE=%ERRORLEVEL%"

if not "%KXZA_EXIT_CODE%"=="0" (
  echo.
  echo 启动失败，请查看上方错误信息。
  pause
)

endlocal & exit /b %KXZA_EXIT_CODE%
