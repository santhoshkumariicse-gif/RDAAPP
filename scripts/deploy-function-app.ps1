param(
  [string]$ResourceGroup = "lorrybook-student-rg",
  [string]$FunctionApp = "lorrybook-func-16062",
  [string]$NodeVersion = "~18"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$staging = Join-Path $root "artifacts\function-deploy-staging"
$zip = Join-Path $root "artifacts\function-deploy-$(Get-Date -Format 'yyyyMMddHHmmss').zip"

if (Test-Path $staging) { Remove-Item $staging -Recurse -Force }
New-Item -ItemType Directory -Path $staging | Out-Null

# Copy deployable backend payload
Copy-Item (Join-Path $backend "package.json") $staging
Copy-Item (Join-Path $backend "package-lock.json") $staging
Copy-Item (Join-Path $backend "host.json") $staging
Copy-Item (Join-Path $backend "prisma") (Join-Path $staging "prisma") -Recurse
Copy-Item (Join-Path $backend "src") (Join-Path $staging "src") -Recurse
Copy-Item (Join-Path $backend "azure-functions\shared") (Join-Path $staging "shared") -Recurse

Get-ChildItem (Join-Path $backend "azure-functions") -Directory |
  Where-Object { $_.Name -like "api-*" } |
  ForEach-Object { Copy-Item $_.FullName (Join-Path $staging $_.Name) -Recurse }

Write-Host "Installing production dependencies..."
Push-Location $staging
npm ci --omit=dev
npm run prisma:generate
Pop-Location

Compress-Archive -Path "$staging\*" -DestinationPath $zip -Force

Write-Host "Configuring runtime..."
az functionapp config appsettings set -g $ResourceGroup -n $FunctionApp --settings `
  FUNCTIONS_WORKER_RUNTIME=node `
  FUNCTIONS_EXTENSION_VERSION=~4 `
  WEBSITE_NODE_DEFAULT_VERSION=$NodeVersion `
  SCM_DO_BUILD_DURING_DEPLOYMENT=false `
  WEBSITE_RUN_FROM_PACKAGE=0 | Out-Null

Write-Host "Deploying zip package..."
az functionapp deployment source config-zip -g $ResourceGroup -n $FunctionApp --src $zip --timeout 600

Write-Host "Restarting function app..."
az functionapp restart -g $ResourceGroup -n $FunctionApp | Out-Null

Start-Sleep -Seconds 20
$healthUrl = "https://$FunctionApp.azurewebsites.net/api/health"
Write-Host "Health check: $healthUrl"
try {
  $resp = Invoke-WebRequest -Uri $healthUrl -UseBasicParsing -TimeoutSec 60
  Write-Host "Status: $($resp.StatusCode)"
  Write-Host $resp.Content
} catch {
  Write-Warning "Health check failed: $($_.Exception.Message)"
}

Write-Host "Deploy complete. Package: $zip"
