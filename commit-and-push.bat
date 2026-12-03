@echo off
cd /d "%~dp0"
git add .
git commit -m "Fix: Add deployment scripts and instructions"
git push origin main
echo.
echo ✅ Pushed to GitHub!
echo.
echo NOW RUN: fix-and-deploy.bat
echo.
pause
