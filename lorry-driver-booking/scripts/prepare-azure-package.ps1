param(
  [string]$OutputDir = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
if (-not $OutputDir) {
  $OutputDir = Join-Path $root "artifacts\azure-package"
}

if (Test-Path $OutputDir) { Remove-Item $OutputDir -Recurse -Force }
New-Item -ItemType Directory -Path $OutputDir | Out-Null

Copy-Item (Join-Path $backend "package.json") $OutputDir
Copy-Item (Join-Path $backend "package-lock.json") $OutputDir
Copy-Item (Join-Path $backend "host.json") $OutputDir -ErrorAction SilentlyContinue
Copy-Item (Join-Path $backend "prisma") (Join-Path $OutputDir "prisma") -Recurse
Copy-Item (Join-Path $backend "src") (Join-Path $OutputDir "src") -Recurse
if (Test-Path (Join-Path $backend "azure-functions")) {
  Copy-Item (Join-Path $backend "azure-functions\shared") (Join-Path $OutputDir "shared") -Recurse
  Get-ChildItem (Join-Path $backend "azure-functions") -Directory |
    Where-Object { $_.Name -like "api-*" } |
    ForEach-Object { Copy-Item $_.FullName (Join-Path $OutputDir $_.Name) -Recurse }
}

# Trim heavy optional dependency for Azure Oryx builds
$pkgPath = Join-Path $OutputDir "package.json"
$pkg = Get-Content $pkgPath -Raw | ConvertFrom-Json
$pkg.dependencies.PSObject.Properties.Remove('openclaw')
$json = $pkg | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($pkgPath, $json)

Write-Output $OutputDir
