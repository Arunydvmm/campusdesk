@echo off
git add app/globals.css
git commit -m "Fix: Replace @apply with plain CSS for Tailwind v4 compatibility"
git push origin main
echo.
echo Done! Vercel will rebuild now.
pause
