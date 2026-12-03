@echo off
git pull origin main --no-edit
git add -A
git commit -m "feat: CMS with add/edit/seed, missing resource pages, download fix"
git push origin main
echo Done!
pause
