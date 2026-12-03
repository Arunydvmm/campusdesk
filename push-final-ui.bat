@echo off
git add app/page.tsx app/globals.css next.config.ts
git commit -m "Fix: Use inline styles instead of Tailwind - guaranteed to render correctly"
git push origin main
echo.
echo Done! Check Vercel in 2 minutes.
pause
