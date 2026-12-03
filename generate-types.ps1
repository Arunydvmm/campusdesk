# Generate Supabase TypeScript types
# This script generates types from your Supabase database schema

Write-Host "Generating Supabase TypeScript types..." -ForegroundColor Green

# Install Supabase CLI if not already installed
Write-Host "Checking for Supabase CLI..." -ForegroundColor Yellow
if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
    Write-Host "Installing Supabase CLI via npm..." -ForegroundColor Yellow
    npm install -g supabase
}

# Generate types using the Supabase CLI
Write-Host "Generating types from project: dgqjupwvmpjcwmhwuvvk" -ForegroundColor Yellow

supabase gen types typescript --project-id dgqjupwvmpjcwmhwuvvk > lib/database.types.ts

Write-Host "Types generated successfully at lib/database.types.ts" -ForegroundColor Green
Write-Host "You may need to authenticate with: supabase login" -ForegroundColor Cyan
