# Builds flat Azure Functions package (functions at zip root)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root "artifacts\function-package"

if (Test-Path $out) { Remove-Item $out -Recurse -Force }
$staging = & (Join-Path $root "scripts\prepare-azure-package.ps1") -OutputDir $out

Push-Location $staging
npm ci --omit=dev
if ($LASTEXITCODE -ne 0) { throw "npm ci failed" }
Pop-Location

Write-Host "Function package ready: $staging"
Write-Host "Functions: $((Get-ChildItem $staging -Directory | Where-Object { $_.Name -like 'api-*' }).Name -join ', ')"
