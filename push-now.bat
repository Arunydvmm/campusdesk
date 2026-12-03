@echo off
git add .
git commit -m "Fix: Move dynamic export after all imports"
git push origin main
echo.
echo ✅ Done! Build should work now.
pause
