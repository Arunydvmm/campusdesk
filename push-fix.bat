@echo off
git pull origin main --no-edit
git add -A
git commit -m "Fix: admin isolation - each admin only sees own resources"
git push origin main
echo Done!
pause
