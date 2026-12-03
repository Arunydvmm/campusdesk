@echo off
git pull origin main --no-edit
git add -A
git commit -m "Fix: course slug lookup by matching all courses, not hardcoded map - supports any new course"
git push origin main
echo Done!
pause
