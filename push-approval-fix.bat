@echo off
git add -A
git commit -m "Fix: approvals queue shows pending resources, review page finds by resource ID fallback"
git push origin main
echo Done!
pause
