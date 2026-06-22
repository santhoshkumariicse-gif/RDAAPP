param(
  [string]$ResourceGroup = "lorrybook-student-rg",
  [string]$FunctionApp = "lorrybook-func-16062",
  [string]$KeyVault = "lorrybook-kv-16062",
  [string]$CosmosAccount = "lorrybook-cosmos-16062",
  [string]$StorageAccount = "lorrybookst16062",
  [string]$AppInsights = "lorrybook-ai-16062"
)

$ErrorActionPreference = "Stop"

$tenantId = az account show --query tenantId -o tsv
$blobSasRaw = az storage account generate-sas --permissions acdlpruw --account-name $StorageAccount --services b --resource-types sco --expiry 2030-01-01T00:00Z -o tsv
$blobSasEncoded = [uri]::EscapeDataString($blobSasRaw)
$cosmosConn = az cosmosdb keys list -g $ResourceGroup -n $CosmosAccount --type connection-strings --query "connectionStrings[0].connectionString" -o tsv
$entraAppId = az ad app list --display-name "lorrybook-external-id" --query "[0].appId" -o tsv
$aiConn = az monitor app-insights component show --app $AppInsights --resource-group $ResourceGroup --query connectionString -o tsv

az keyvault secret set --vault-name $KeyVault --name cosmos-connection-string --value "$cosmosConn" | Out-Null
az keyvault secret set --vault-name $KeyVault --name blob-account-name --value "$StorageAccount" | Out-Null
az keyvault secret set --vault-name $KeyVault --name blob-account-sas-encoded --value "$blobSasEncoded" | Out-Null
az keyvault secret set --vault-name $KeyVault --name entra-client-id --value "$entraAppId" | Out-Null
az keyvault secret set --vault-name $KeyVault --name entra-tenant-id --value "$tenantId" | Out-Null
az keyvault secret set --vault-name $KeyVault --name appinsights-connection-string --value "$aiConn" | Out-Null

az functionapp identity assign --name $FunctionApp --resource-group $ResourceGroup | Out-Null
$principalId = az functionapp identity show --name $FunctionApp --resource-group $ResourceGroup --query principalId -o tsv
$kvId = az keyvault show --name $KeyVault --query id -o tsv
az role assignment create --assignee-object-id $principalId --assignee-principal-type ServicePrincipal --role "Key Vault Secrets User" --scope $kvId | Out-Null

az functionapp config appsettings set --name $FunctionApp --resource-group $ResourceGroup --settings `
  NODE_ENV=production `
  WEBSITE_RUN_FROM_PACKAGE=1 `
  SCM_DO_BUILD_DURING_DEPLOYMENT=true `
  DATABASE_URL="@Microsoft.KeyVault(SecretUri=https://$KeyVault.vault.azure.net/secrets/cosmos-connection-string)" `
  DIRECT_URL="@Microsoft.KeyVault(SecretUri=https://$KeyVault.vault.azure.net/secrets/cosmos-connection-string)" `
  ENTRA_CLIENT_ID="@Microsoft.KeyVault(SecretUri=https://$KeyVault.vault.azure.net/secrets/entra-client-id)" `
  ENTRA_TENANT_ID="@Microsoft.KeyVault(SecretUri=https://$KeyVault.vault.azure.net/secrets/entra-tenant-id)" `
  APPLICATIONINSIGHTS_CONNECTION_STRING="@Microsoft.KeyVault(SecretUri=https://$KeyVault.vault.azure.net/secrets/appinsights-connection-string)" | Out-Null

Write-Host "SECRETS_AND_SETTINGS_CONFIGURED"
