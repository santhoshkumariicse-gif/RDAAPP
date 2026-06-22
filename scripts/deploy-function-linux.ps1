param(
  [string]$ResourceGroup = "lorrybook-student-rg",
  [string]$FunctionApp = "lorrybook-func-linux-16062",
  [string]$KeyVault = "lorrybook-kv-16062",
  [string]$StorageAccount = "lorrybookst16062",
  [switch]$Prebuilt,
  [switch]$SlimOryx
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$zip = Join-Path $root "artifacts\function-package.zip"

if ($SlimOryx) {
  Write-Host "Building slim package (Oryx build on Azure)..."
  $staging = & (Join-Path $root "scripts\prepare-azure-package.ps1")
  if (Test-Path $zip) { Remove-Item $zip -Force }
  Compress-Archive -Path "$staging\*" -DestinationPath $zip -Force
} else {
  Write-Host "Building prebuilt function package..."
  & (Join-Path $root "scripts\build-function-artifact.ps1")
  $pkgDir = Join-Path $root "artifacts\function-package"
  if (Test-Path $zip) { Remove-Item $zip -Force }
  Compress-Archive -Path "$pkgDir\*" -DestinationPath $zip -Force
}

$zipMb = [math]::Round((Get-Item $zip).Length / 1MB, 2)
Write-Host "Zip size: $zipMb MB"

# App settings via JSON (avoids cmd.exe '&' / '!' parsing issues on Windows)
$settingsPath = Join-Path $root "artifacts\function-appsettings.json"
$settings = @{
  FUNCTIONS_WORKER_RUNTIME = "node"
  FUNCTIONS_EXTENSION_VERSION = "~4"
  WEBSITE_NODE_DEFAULT_VERSION = "~22"
  NODE_ENV = "production"
  ALLOW_START_WITHOUT_DB = "true"
  JWT_SECRET = "azstudents-jwt-secret-minimum-32-characters-long"
  ADMIN_EMAIL = "admin@lorrybook.com"
  ADMIN_PASSWORD = "ChangeMe123!"
  CLIENT_URLS = "https://blue-desert-01df1c800.7.azurestaticapps.net"
  DATABASE_URL = "@Microsoft.KeyVault(SecretUri=https://${KeyVault}.vault.azure.net/secrets/cosmos-connection-string/)"
  DIRECT_URL = "@Microsoft.KeyVault(SecretUri=https://${KeyVault}.vault.azure.net/secrets/cosmos-connection-string/)"
  ENTRA_CLIENT_ID = "@Microsoft.KeyVault(SecretUri=https://${KeyVault}.vault.azure.net/secrets/entra-client-id/)"
  ENTRA_TENANT_ID = "@Microsoft.KeyVault(SecretUri=https://${KeyVault}.vault.azure.net/secrets/entra-tenant-id/)"
  APPLICATIONINSIGHTS_CONNECTION_STRING = "@Microsoft.KeyVault(SecretUri=https://${KeyVault}.vault.azure.net/secrets/appinsights-connection-string/)"
}

if ($SlimOryx) {
  $settings.SCM_DO_BUILD_DURING_DEPLOYMENT = "true"
  $settings.WEBSITE_RUN_FROM_PACKAGE = "0"
  $settings.ENABLE_ORYX_BUILD = "true"
} else {
  $settings.SCM_DO_BUILD_DURING_DEPLOYMENT = "false"
  $settings.WEBSITE_RUN_FROM_PACKAGE = "0"
}

$settings | ConvertTo-Json | Set-Content -Path $settingsPath -Encoding UTF8
Write-Host "Applying app settings..."
az functionapp config appsettings set -g $ResourceGroup -n $FunctionApp --settings "@$settingsPath" | Out-Null

$principalId = az functionapp identity show -g $ResourceGroup -n $FunctionApp --query principalId -o tsv 2>$null
if (-not $principalId) {
  az functionapp identity assign -g $ResourceGroup -n $FunctionApp | Out-Null
  $principalId = az functionapp identity show -g $ResourceGroup -n $FunctionApp --query principalId -o tsv
}
$kvId = az keyvault show --name $KeyVault --query id -o tsv
az role assignment create --assignee-object-id $principalId --assignee-principal-type ServicePrincipal --role "Key Vault Secrets User" --scope $kvId 2>$null | Out-Null

if ($zipMb -gt 50 -and -not $SlimOryx) {
  Write-Host "Large package - uploading to blob and using Run From Package..."
  $container = "deployments"
  az storage container create --account-name $StorageAccount --name $container --auth-mode login 2>$null | Out-Null
  $blobName = "function-package-$(Get-Date -Format 'yyyyMMddHHmmss').zip"
  az storage blob upload --account-name $StorageAccount --container-name $container --name $blobName --file $zip --auth-mode login --overwrite true
  $expiry = (Get-Date).AddYears(2).ToString("yyyy-MM-dd")
  $sas = az storage blob generate-sas --account-name $StorageAccount --container-name $container --name $blobName --permissions r --expiry $expiry --auth-mode login -o tsv
  $packageUrl = "https://${StorageAccount}.blob.core.windows.net/${container}/${blobName}?$sas"
  az functionapp config appsettings set -g $ResourceGroup -n $FunctionApp --settings "WEBSITE_RUN_FROM_PACKAGE=$packageUrl" | Out-Null
  az functionapp restart -g $ResourceGroup -n $FunctionApp | Out-Null
} else {
  Write-Host "Deploying zip (timeout 60m)..."
  az functionapp deployment source config-zip -g $ResourceGroup -n $FunctionApp --src $zip --timeout 3600
  az functionapp restart -g $ResourceGroup -n $FunctionApp | Out-Null
}

Write-Host "Waiting for cold start..."
Start-Sleep -Seconds 90

Write-Host "Listing functions..."
az functionapp function list -g $ResourceGroup -n $FunctionApp -o table 2>&1

$base = "https://$FunctionApp.azurewebsites.net"
Write-Host "Health check: $base/api/health"
try {
  $r = Invoke-WebRequest -Uri "$base/api/health" -UseBasicParsing -TimeoutSec 120
  Write-Host "SUCCESS $($r.StatusCode): $($r.Content)"
} catch {
  Write-Warning $_.Exception.Message
}
