# Full local lifecycle: DB setup, migrate, seed, test, start API
$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent

if (-not (Get-Service postgresql-x64-17 -ErrorAction SilentlyContinue)) {
  Write-Warning "PostgreSQL 17 service not found. Use Docker: docker compose up -d"
}

& "$root\scripts\setup-local-db.ps1"
Set-Location "$root\backend"
npm install
npm run migrate
npm run seed
npm test
Write-Host "Starting API on http://localhost:3000 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; npm start"
Start-Sleep -Seconds 4
& "$root\scripts\integration-test.ps1"
