@echo off
echo Pushing all fixes...
git add -A
git commit -m "Fix: download no auth required, missing pages (solved-papers/lab-manuals/study-material), approval queue fallback"
git push origin main
echo.
echo Done! Check Vercel in 2 minutes.
pause
