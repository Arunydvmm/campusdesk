@echo off
git add app/page.tsx app/globals.css
git commit -m "Complete redesign: Modern UI with gradients, animations, navbar and footer"
git push origin main
echo.
echo Pushed! Vercel will rebuild in 1-2 mins.
pause
