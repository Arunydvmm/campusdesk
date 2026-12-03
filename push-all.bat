@echo off
echo Pulling remote changes first...
git pull origin main --no-edit
echo.
echo Pushing all fixes...
git add -A
git commit -m "Fix: download no auth, missing resource pages, approval queue fallback" --allow-empty
git push origin main
echo.
echo Done!
pause
