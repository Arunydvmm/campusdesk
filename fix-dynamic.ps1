# Add dynamic export to all page.tsx files

$pages = @(
    "app\page.tsx",
    "app\notes\page.tsx",
    "app\pyqs\page.tsx",
    "app\resources\[id]\page.tsx",
    "app\student\page.tsx",
    "app\student\queries\page.tsx",
    "app\student\queries\new\page.tsx",
    "app\super-admin\page.tsx",
    "app\super-admin\analytics\page.tsx",
    "app\super-admin\approvals\page.tsx",
    "app\super-admin\approvals\[id]\page.tsx",
    "app\super-admin\cms\page.tsx",
    "app\super-admin\cms\[id]\page.tsx",
    "app\super-admin\subjects\page.tsx",
    "app\super-admin\universities\page.tsx",
    "app\syllabus\page.tsx",
    "app\admin\resources\upload\page.tsx"
)

$dynamicExport = @"

// Force dynamic rendering
export const dynamic = 'force-dynamic'
"@

foreach ($page in $pages) {
    if (Test-Path $page) {
        $content = Get-Content $page -Raw
        
        # Skip if already has dynamic export
        if ($content -match "export const dynamic") {
            Write-Host "⏭️  $page (already has)" -ForegroundColor Yellow
            continue
        }
        
        # Find the position after the last import
        $lines = $content -split "`n"
        $insertIndex = 0
        
        for ($i = 0; $i -lt $lines.Count; $i++) {
            if ($lines[$i] -match "^import " -or ($lines[$i].Trim() -eq "" -and $i -gt 0 -and $lines[$i-1] -match "import ")) {
                $insertIndex = $i + 1
            }
            elseif ($lines[$i].Trim() -ne "" -and $lines[$i] -notmatch "^import ") {
                break
            }
        }
        
        # Insert the dynamic export
        $lines = @($lines[0..($insertIndex-1)]) + @("", "// Force dynamic rendering", "export const dynamic = 'force-dynamic'", "") + @($lines[$insertIndex..($lines.Count-1)])
        
        $newContent = $lines -join "`n"
        Set-Content -Path $page -Value $newContent -NoNewline
        
        Write-Host "✅ $page" -ForegroundColor Green
    }
}

Write-Host "`nDone! Now committing..." -ForegroundColor Cyan

git add .
git commit -m "Fix: Add dynamic export to all pages for Next.js 16"
git push

Write-Host "`n✅ Pushed to GitHub. Vercel will rebuild automatically." -ForegroundColor Green
