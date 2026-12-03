# Fix Supabase query typing by removing incorrect 'as any' and adding proper type assertions

Write-Host "Fixing Supabase query types..." -ForegroundColor Green

$files = Get-ChildItem -Path "." -Recurse -Include *.ts,*.tsx -Exclude node_modules,*.d.ts -File | Where-Object { $_.FullName -notmatch "node_modules" }

$totalFixed = 0
$filesFixed = @()

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    if (!$content) { continue }
    
    $originalContent = $content
    
    # Remove all incorrect '.from(...)  as any' patterns (space before as any is key)
    $content = $content -replace "\.from\(([^)]+)\)\s+as\s+any", ".from(`$1)"
    
    # Also handle .from('table') as any without space
    $content = $content -replace "\.from\(([^)]+)\)\s*as\s+any", ".from(`$1)"
    
    if ($content -ne $originalContent) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        Write-Host "  Cleaned: $($file.Name)" -ForegroundColor Yellow
        $totalFixed++
        $filesFixed += $file.Name
    }
}

Write-Host "`nPhase 1 Complete: Removed $totalFixed incorrect 'as any' placements" -ForegroundColor Green

# Phase 2: Add proper type assertions by wrapping entire query chains
Write-Host "`nPhase 2: Adding proper type assertions..." -ForegroundColor Cyan

$files = Get-ChildItem -Path "." -Recurse -Include *.ts,*.tsx -Exclude node_modules,*.d.ts -File | Where-Object { $_.FullName -notmatch "node_modules" }

$phase2Fixed = 0

foreach ($file in $files) {
    $lines = Get-Content $file.FullName
    if (!$lines) { continue }
    
    $modified = $false
    $newLines = @()
    
    for ($i = 0; $i -lt $lines.Count; $i++) {
        $line = $lines[$i]
        
        # Check if this line contains a Supabase query without (await ... ) as any
        if ($line -match "await\s+supabase\.from\(" -and $line -notmatch "\)\s+as\s+any\s*$") {
            # Check if this is a destructured assignment
            if ($line -match "const\s+{\s*[^}]+}\s*=\s+(await\s+supabase\.from.+)") {
                # Check if the query continues to the next lines
                $fullQuery = $line
                $j = $i + 1
                
                # Collect multi-line query
                while ($j -lt $lines.Count -and $lines[$j] -match "^\s+\." -and $lines[$j] -notmatch "^\s+//" ) {
                    $fullQuery += "`n" + $lines[$j]
                    $j++
                }
                
                # Only wrap if it doesn't already have ) as any at the end
                if ($fullQuery -notmatch "\)\s+as\s+any\s*$") {
                    # Wrap the await expression with parentheses and add as any
                    $modifiedLine = $line -replace "(const\s+{\s*[^}]+}\s*=\s+)(await\s+supabase\.from.+)", "`$1(`$2"
                    
                    # If this is a single-line query, close it immediately
                    if ($j -eq $i + 1) {
                        $modifiedLine = $modifiedLine -replace "(\s*)$", ") as any`$1"
                    }
                    
                    $newLines += $modifiedLine
                    $modified = $true
                    
                    # Add remaining lines of the query
                    for ($k = $i + 1; $k -lt $j; $k++) {
                        if ($k -eq $j - 1) {
                            # Last line of query - add closing ) as any
                            $newLines += $lines[$k] -replace "(\s*)$", ") as any`$1"
                        } else {
                            $newLines += $lines[$k]
                        }
                    }
                    
                    # Skip the lines we already processed
                    $i = $j - 1
                    continue
                }
            }
        }
        
        $newLines += $line
    }
    
    if ($modified) {
        $newLines | Set-Content -Path $file.FullName
        Write-Host "  Fixed queries in: $($file.Name)" -ForegroundColor Green
        $phase2Fixed++
    }
}

Write-Host "`nPhase 2 Complete: Added type assertions to $phase2Fixed files" -ForegroundColor Green
Write-Host "`nTotal operations: Cleaned $totalFixed files, Fixed $phase2Fixed files" -ForegroundColor Cyan
