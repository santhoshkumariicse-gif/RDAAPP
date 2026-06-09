# LoadMatch — Azure provisioning and backend deploy
param(
  [string]$ResourceGroup = "loadmatch-rg",
  [string]$Location = "centralindia",
  [string]$PostgresServer = "loadmatchpg$(Get-Random -Maximum 9999)",
  [string]$PostgresAdmin = "loadmatch",
  [string]$PostgresDb = "loadmatch",
  [string]$AppServicePlan = "loadmatch-plan",
  [string]$WebAppName = "loadmatch-api-$(Get-Random -Maximum 99999)"
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$secretsFile = Join-Path $root "backend\.azure-secrets.json"

if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
  throw "Azure CLI required"
}

# Generate secrets
$pgPass = -join ((48..57 + 65..90 + 97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ })
$jwtAccess = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
$jwtRefresh = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")

Write-Host "=== LoadMatch Azure Deploy ===" -ForegroundColor Cyan
Write-Host "Resource group: $ResourceGroup"
Write-Host "Location: $Location"
Write-Host "Postgres server: $PostgresServer"
Write-Host "Web app: $WebAppName"

az group create --name $ResourceGroup --location $Location --output none

Write-Host "Creating PostgreSQL Flexible Server (5-10 min)..."
az postgres flexible-server create `
  --resource-group $ResourceGroup `
  --name $PostgresServer `
  --location $Location `
  --admin-user $PostgresAdmin `
  --admin-password $pgPass `
  --sku-name Standard_B1ms `
  --tier Burstable `
  --version 16 `
  --storage-size 32 `
  --public-access All `
  --yes

Write-Host "Allowing Azure services to access PostgreSQL..."
az postgres flexible-server firewall-rule create `
  --resource-group $ResourceGroup `
  --name $PostgresServer `
  --rule-name AllowAzureServices `
  --start-ip-address 0.0.0.0 `
  --end-ip-address 0.0.0.0

Write-Host "Enabling PostGIS extension..."
az postgres flexible-server parameter set `
  --resource-group $ResourceGroup `
  --server-name $PostgresServer `
  --name azure.extensions `
  --value postgis 2>&1 | Out-Null

az postgres flexible-server db create `
  --resource-group $ResourceGroup `
  --server-name $PostgresServer `
  --database-name $PostgresDb

$pgHost = "$PostgresServer.postgres.database.azure.com"
$databaseUrl = "postgresql://${PostgresAdmin}:${pgPass}@${pgHost}:5432/${PostgresDb}?sslmode=require"

Write-Host "Creating App Service plan and Web App..."
az appservice plan create `
  --name $AppServicePlan `
  --resource-group $ResourceGroup `
  --is-linux `
  --sku B1 `
  --output none

az webapp create `
  --resource-group $ResourceGroup `
  --plan $AppServicePlan `
  --name $WebAppName `
  --runtime "NODE:22-lts" `
  --output none

$appUrl = "https://${WebAppName}.azurewebsites.net"

az webapp config appsettings set `
  --resource-group $ResourceGroup `
  --name $WebAppName `
  --settings `
    NODE_ENV=production `
    PORT=3000 `
    DATABASE_URL="$databaseUrl" `
    JWT_ACCESS_SECRET="$jwtAccess" `
    JWT_REFRESH_SECRET="$jwtRefresh" `
    CORS_ORIGINS="*" `
    FORCE_HTTPS=true `
    USE_POSTGIS=true `
    SCM_DO_BUILD_DURING_DEPLOYMENT=true `
    WEBSITE_NODE_DEFAULT_VERSION=~22 `
    SCM_DO_BUILD_DURING_DEPLOYMENT=false `
  --output none

az webapp config set `
  --resource-group $ResourceGroup `
  --name $WebAppName `
  --startup-file "node src/server.js" `
  --output none

Write-Host "Building deployment package (with node_modules)..."
Set-Location "$root\backend"
npm ci --omit=dev
if (Test-Path deploy-full.zip) { Remove-Item deploy-full.zip -Force }
tar -caf deploy-full.zip package.json package-lock.json src node_modules

Write-Host "Deploying to App Service..."
az webapp deploy `
  --resource-group $ResourceGroup `
  --name $WebAppName `
  --src-path deploy-full.zip `
  --type zip `
  --timeout 600000

Write-Host "Running migrations against Azure Postgres from local machine..."
$env:DATABASE_URL = $databaseUrl
$env:JWT_ACCESS_SECRET = $jwtAccess
$env:JWT_REFRESH_SECRET = $jwtRefresh
$env:USE_POSTGIS = "true"
$env:NODE_ENV = "production"
npm run migrate
npm run seed

$config = @{
  resourceGroup = $ResourceGroup
  location = $Location
  postgresServer = $PostgresServer
  postgresHost = $pgHost
  webAppName = $WebAppName
  apiUrl = "$appUrl/api"
  healthUrl = "$appUrl/api/health"
  deployedAt = (Get-Date).ToString("o")
}
$config | ConvertTo-Json | Set-Content $secretsFile

Write-Host ""
Write-Host "=== DEPLOYMENT COMPLETE ===" -ForegroundColor Green
Write-Host "API URL: $appUrl"
Write-Host "Health:  $appUrl/api/health"
Write-Host "Config saved to: $secretsFile"
Write-Host "Web App name (for CI): $WebAppName"
