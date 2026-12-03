@echo off
echo.
echo ========================================
echo   Pushing Modern UI Design
echo ========================================
echo.

git add app/globals.css app/page.tsx
git commit -m "UI: Add modern design with animations, gradients, and hover effects"
git push origin main

echo.
echo ✅ Modern UI pushed successfully!
echo.
echo New features added:
echo - Floating animations on hero
echo - Gradient icon backgrounds
echo - Card hover effects with shadows
echo - Button glow effects
echo - Smooth transitions
echo - Colorful gradients everywhere
echo - Larger icons and better spacing
echo.
pause
