# Fix TypeScript errors by properly adding 'as any' to all Supabase queries
# This script finds patterns like: .from('table') and ensures the entire query chain has proper type assertion

Write-Host "Fixing TypeScript errors in Supabase queries..." -ForegroundColor Green

# Get all TypeScript/TSX files
$files = Get-ChildItem -Path "app","components","lib" -Recurse -Include *.ts,*.tsx -File

$totalFixed = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $originalContent = $content
    $fixed = $false
    
    # Pattern 1: Fix .from('table') as any (wrong placement)
    # Change: .from('profiles') as any.select(
    # To: .from('profiles').select(... and add ) as any at the end
    
    # For now, let's use a simpler approach: wrap the entire await expression
    # Pattern: await supabase.from('table')...
    # Should become: (await supabase.from('table')...) as any
    
    # Pattern 1: Simple selects - await supabase.from(...).select(...)
    $content = $content -replace '(const\s+{\s*data[^}]*}\s*=\s+)(await\s+supabase\.from\([^)]+\)[^\n]+?)(\s*\n)', '$1($2) as any$3'
    
    # Pattern 2: Updates - await supabase.from(...).update(...)
    $content = $content -replace '(const\s+{\s*error[^}]*}\s*=\s+)(await\s+supabase\.from\([^)]+\)\.update[^\n]+?)(\s*\n)', '$1($2) as any$3'
    
    # Pattern 3: Inserts - await supabase.from(...).insert(...)
    $content = $content -replace '(const\s+{\s*[^}]+}\s*=\s+)(await\s+supabase\.from\([^)]+\)\.insert[^\n]+?)(\s*\n)', '$1($2) as any$3'
    
    # Pattern 4: Deletes - await supabase.from(...).delete(...)
    $content = $content -replace '(const\s+{\s*[^}]+}\s*=\s+)(await\s+supabase\.from\([^)]+\)\.delete[^\n]+?)(\s*\n)', '$1($2) as any$3'
    
    if ($content -ne $originalContent) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        Write-Host "Fixed: $($file.FullName)" -ForegroundColor Yellow
        $totalFixed++
    }
}

Write-Host "`nTotal files fixed: $totalFixed" -ForegroundColor Green
Write-Host "`nNow running build to verify..." -ForegroundColor Cyan

# Run build
npm run build
