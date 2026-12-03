@echo off
git add next.config.ts
git commit -m "Fix: Remove partialPrefetching - keep config minimal"
git push origin main
echo.
echo ✅ Pushed! Build should succeed now.
echo.
echo Next: Add Supabase API keys to Vercel
pause
