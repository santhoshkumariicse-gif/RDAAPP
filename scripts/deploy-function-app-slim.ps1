param(
  [string]$ResourceGroup = "lorrybook-student-rg",
  [string]$FunctionApp = "lorrybook-func-linux-16062"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$staging = Join-Path $root "artifacts\function-deploy-slim"
$zip = Join-Path $root "artifacts\function-deploy-slim.zip"

if (Test-Path $staging) { Remove-Item $staging -Recurse -Force }
if (Test-Path $zip) { Remove-Item $zip -Force }
New-Item -ItemType Directory -Path $staging | Out-Null

Copy-Item (Join-Path $backend "package.json") $staging
Copy-Item (Join-Path $backend "package-lock.json") $staging
Copy-Item (Join-Path $backend "host.json") $staging
Copy-Item (Join-Path $backend "prisma") (Join-Path $staging "prisma") -Recurse
Copy-Item (Join-Path $backend "src") (Join-Path $staging "src") -Recurse
Copy-Item (Join-Path $backend "azure-functions\shared") (Join-Path $staging "shared") -Recurse
Get-ChildItem (Join-Path $backend "azure-functions") -Directory |
  Where-Object { $_.Name -like "api-*" } |
  ForEach-Object { Copy-Item $_.FullName (Join-Path $staging $_.Name) -Recurse }

Compress-Archive -Path "$staging\*" -DestinationPath $zip -Force
Write-Host "Slim package size MB: $([math]::Round((Get-Item $zip).Length / 1MB, 1))"

az functionapp config appsettings set -g $ResourceGroup -n $FunctionApp --settings `
  FUNCTIONS_WORKER_RUNTIME=node `
  FUNCTIONS_EXTENSION_VERSION=~4 `
  WEBSITE_NODE_DEFAULT_VERSION=~18 `
  SCM_DO_BUILD_DURING_DEPLOYMENT=true `
  WEBSITE_RUN_FROM_PACKAGE=0 `
  ENABLE_ORYX_BUILD=true | Out-Null

Write-Host "Deploying (remote npm build on Azure)..."
az functionapp deployment source config-zip -g $ResourceGroup -n $FunctionApp --src $zip --timeout 1200

az functionapp restart -g $ResourceGroup -n $FunctionApp | Out-Null
Start-Sleep -Seconds 45

$url = "https://$FunctionApp.azurewebsites.net/api/health"
Write-Host "GET $url"
try {
  $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 90
  Write-Host "Status $($r.StatusCode): $($r.Content)"
} catch {
  Write-Warning $_.Exception.Message
  if ($_.Exception.Response) {
    $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
    Write-Warning $reader.ReadToEnd()
  }
}
