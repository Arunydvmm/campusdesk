@echo off
git add next.config.ts
git commit -m "Fix: Remove cacheComponents that conflicts with dynamic export"
git push origin main
echo.
echo Pushed! Vercel will rebuild automatically.
pause
