@echo off
echo.
echo ========================================
echo   Final Deployment - CampusDesk
echo ========================================
echo.

echo Removing old super-admin folder...
if exist "app\super-admin" (
    rmdir /s /q "app\super-admin"
    echo   ✓ Removed app\super-admin
)

echo.
echo Committing changes...
git add .
git commit -m "Major: Change routes to /admin and /superadmin, add env-based super admin creation"
git push origin main

echo.
echo ========================================
echo   ✅ Deployment Complete!
echo ========================================
echo.
echo Changes made:
echo   • Changed /super-admin to /superadmin
echo   • Super admin can be auto-created from env variables
echo   • Added /setup page for easy initialization
echo.
echo Next steps:
echo   1. Add environment variables to Vercel (see ENV_VARIABLES_GUIDE.md)
echo   2. Required:
echo      - NEXT_PUBLIC_SUPABASE_URL
echo      - NEXT_PUBLIC_SUPABASE_ANON_KEY
echo      - SUPABASE_SERVICE_ROLE_KEY
echo      - NEXTAUTH_SECRET
echo      - NODE_ENV=production
echo   3. Optional (for auto super admin):
echo      - SUPER_ADMIN_EMAIL
echo      - SUPER_ADMIN_PASSWORD
echo      - SUPER_ADMIN_NAME
echo   4. After deployment, visit: https://your-site.vercel.app/setup
echo   5. Click "Create Super Admin" button
echo   6. Login at /superadmin
echo.
pause
