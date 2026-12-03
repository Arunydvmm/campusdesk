@echo off
echo Committing RBAC implementation...
git add .
git commit -m "RBAC: permissions system, activity logs, admin management, secure layouts, login pages, safe DB calls"
git push origin main
echo.
echo Done! Vercel will rebuild.
echo.
echo IMPORTANT - Run this SQL in Supabase SQL Editor:
echo   supabase/migrations/004_rbac_permissions.sql
echo.
pause
