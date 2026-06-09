param(
  [string]$ResourceGroup = 'lorrybook-rg',
  [string]$Location = 'eastus',
  [string]$PostgresServer = 'lorrybook-psql',
  [string]$PostgresAdmin = 'appuser',
  [string]$PostgresPassword = 'ChangeMe!ReplaceThis#2026',
  [string]$PostgresDb = 'lorrydb',
  [string]$AppServicePlan = 'lorrybook-plan',
  [string]$WebAppName = 'lorrybook-backend',
  [string]$StorageAccount = 'lorrybookstatic$(Get-Random -Maximum 9999)',
  [string]$StaticWebsiteContainer = '$web',
  [string]$KeyVaultName = 'lorrybook-kv',
  [string]$AppInsightsName = 'lorrybook-ai'
)

Set-StrictMode -Version Latest

function Ensure-AzCli() {
  if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    Write-Error "Azure CLI not found. Install from https://docs.microsoft.com/cli/azure/install-azure-cli"
    exit 1
  }
}

Ensure-AzCli

Write-Host "Creating resource group ($ResourceGroup) in $Location..."
az group create --name $ResourceGroup --location $Location | Out-Null

Write-Host "Creating Key Vault ($KeyVaultName)..."
az keyvault create --name $KeyVaultName --resource-group $ResourceGroup --location $Location  | Out-Null

Write-Host "Creating Application Insights ($AppInsightsName)..."
az monitor app-insights component create --app $AppInsightsName --location $Location --resource-group $ResourceGroup --application-type web | Out-Null

Write-Host "Creating PostgreSQL flexible server ($PostgresServer)..."
Write-Host "Note: some subscriptions/regions restrict server creation. If this fails, pick another region or check subscription policies."

az postgres flexible-server create `
  --name $PostgresServer `
  --resource-group $ResourceGroup `
  --location $Location `
  --admin-user $PostgresAdmin `
  --admin-password $PostgresPassword `
  --sku-name Standard_B1ms `
  --version 15 `
  --storage-size 32 `
  --public-access all; if ($LASTEXITCODE -ne 0) {
    Write-Warning "Postgres server creation failed. Check region/subscription restrictions and retry with -Location <region>"
    exit 1
}

Write-Host "Creating database $PostgresDb..."
az postgres flexible-server db create --resource-group $ResourceGroup --server-name $PostgresServer --database-name $PostgresDb | Out-Null

$databaseUrl = "postgresql://${PostgresAdmin}:$PostgresPassword@$PostgresServer.postgres.database.azure.com:5432/$PostgresDb?schema=public&sslmode=require"

Write-Host "Saving DATABASE_URL to Key Vault as 'DATABASE_URL'"
az keyvault secret set --vault-name $KeyVaultName --name DATABASE_URL --value "$databaseUrl" | Out-Null

Write-Host "Creating App Service plan ($AppServicePlan) and Web App ($WebAppName)..."
az appservice plan create --name $AppServicePlan --resource-group $ResourceGroup --is-linux --sku S1 | Out-Null
az webapp create --resource-group $ResourceGroup --plan $AppServicePlan --name $WebAppName --runtime "NODE:18-lts" --deployment-local-git | Out-Null

# Enable managed identity on Web App
Write-Host "Enabling system-assigned managed identity for Web App"
az webapp identity assign --resource-group $ResourceGroup --name $WebAppName | Out-Null

# Grant Key Vault access to the Web App principal
$webPrincipal=$(az webapp identity show --resource-group $ResourceGroup --name $WebAppName --query principalId -o tsv)
if ($webPrincipal) {
  Write-Host "Granting Key Vault GET/SET permissions to Web App principal"
  az keyvault set-policy --name $KeyVaultName --object-id $webPrincipal --secret-permissions get list | Out-Null
}

# Set app settings to reference Key Vault secret values (we will retrieve at deploy time)
Write-Host "Setting Web App app settings (references pulled from Key Vault)..."
$databaseSecretValue = az keyvault secret show --vault-name $KeyVaultName --name DATABASE_URL --query value -o tsv
az webapp config appsettings set --resource-group $ResourceGroup --name $WebAppName --settings DATABASE_URL="$databaseSecretValue" JWT_SECRET="$(New-Guid)" NODE_ENV=production PORT=5000 APPINSIGHTS_INSTRUMENTATIONKEY=$(az monitor app-insights component show --app $AppInsightsName --resource-group $ResourceGroup --query instrumentationKey -o tsv) | Out-Null

Write-Host "Creating Storage account for static frontend: $StorageAccount"
az storage account create --name $StorageAccount --resource-group $ResourceGroup --location $Location --sku Standard_LRS --kind StorageV2 | Out-Null

$storageKey = az storage account keys list --resource-group $ResourceGroup --account-name $StorageAccount --query [0].value -o tsv

Write-Host "Enabling static website on storage account"
az storage blob service-properties update --account-name $StorageAccount --static-website --index-document index.html --error-document index.html | Out-Null

$staticUrl = "https://$StorageAccount.z13.web.core.windows.net/"
Write-Host "Static website endpoint: $staticUrl"

Write-Host "Deployment complete. Summary:"
Write-Host "- Resource group: $ResourceGroup"
Write-Host "- Postgres server: $PostgresServer"
Write-Host "- Database URL stored in Key Vault: $KeyVaultName (secret name: DATABASE_URL)"
Write-Host "- Web App: https://$WebAppName.azurewebsites.net"
Write-Host "- Static website: $staticUrl"

Write-Host "Next steps:"
Write-Host "1) Deploy backend code to the Web App (use 'az webapp deployment' or configure GitHub Actions)."
Write-Host "2) Build frontend and upload files to the Storage static website container:"
Write-Host "   az storage blob upload-batch -s ./frontend/dist -d '\$web' --account-name $StorageAccount --account-key $storageKey"
Write-Host "3) Run Prisma migrations pointing to the DATABASE_URL stored in Key Vault (or retrieved above)."

Write-Host "If you want, I can now: run migrations (requires DATABASE_URL), deploy backend zip, or upload frontend build. Paste 'yes' to proceed with migrations and deployments, or run steps manually."

