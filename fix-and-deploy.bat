@echo off
echo.
echo ========================================
echo   Fixing Next.js 16 Build Errors
echo ========================================
echo.

REM Add dynamic export to all pages
powershell -ExecutionPolicy Bypass -File fix-dynamic.ps1

echo.
echo ========================================
echo   Done!
echo ========================================
echo.
echo Vercel will auto-rebuild in 1-2 minutes
echo.
pause
