param(
  [string]$ResourceGroup = "lorrybook-student-rg",
  [string]$PlanName = "lorrybook-linux-f1-plan",
  [string]$WebApp = "lorrybook-api-linux-16062",
  [string]$Location = "centralindia"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$staging = & (Join-Path $root "scripts\prepare-azure-package.ps1")
$zip = Join-Path $root "artifacts\api-webapp.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path "$staging\*" -DestinationPath $zip -Force
Write-Host "Package MB: $([math]::Round((Get-Item $zip).Length / 1MB, 1))"

$planExists = az appservice plan show -g $ResourceGroup -n $PlanName --query name -o tsv 2>$null
if (-not $planExists) {
  az appservice plan create -g $ResourceGroup -n $PlanName --sku F1 --is-linux --location $Location | Out-Null
}

$appExists = az webapp show -g $ResourceGroup -n $WebApp --query name -o tsv 2>$null
if (-not $appExists) {
  az webapp create -g $ResourceGroup -p $PlanName -n $WebApp --runtime "NODE:22-lts" | Out-Null
}

az webapp config appsettings set -g $ResourceGroup -n $WebApp --settings `
  SCM_DO_BUILD_DURING_DEPLOYMENT=true `
  WEBSITE_NODE_DEFAULT_VERSION=~22 `
  JWT_SECRET=azstudents-jwt-secret-minimum-32-characters-long `
  ADMIN_EMAIL=admin@lorrybook.com `
  ADMIN_PASSWORD=ChangeMe123! `
  ALLOW_START_WITHOUT_DB=true `
  NODE_ENV=production `
  PORT=8080 `
  WEBSITES_PORT=8080 | Out-Null

az webapp config set -g $ResourceGroup -n $WebApp --startup-file "node src/server.js" | Out-Null

Write-Host "Deploying to $WebApp..."
az webapp deployment source config-zip -g $ResourceGroup -n $WebApp --src $zip --timeout 1200

az webapp restart -g $ResourceGroup -n $WebApp | Out-Null
Start-Sleep -Seconds 90

$url = "https://$WebApp.azurewebsites.net/api/health"
Write-Host "GET $url"
try {
  $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 120
  Write-Host "SUCCESS $($r.StatusCode): $($r.Content)"
} catch {
  Write-Warning $_.Exception.Message
}
