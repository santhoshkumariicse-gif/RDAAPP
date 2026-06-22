param(
  [string]$ResourceGroup = $env:RESOURCE_GROUP -or 'lorrybook-rg',
  [string]$Location = $env:LOCATION -or 'eastus',
  [string]$ServerName = $env:SERVER_NAME -or 'lorrybook-psql',
  [string]$AdminUser = $env:ADMIN_USER -or 'appuser',
  [string]$AdminPassword = $env:ADMIN_PASSWORD -or 'R!9fK2x7#sLq4Vb8zUe3Tn6Y',
  [string]$DbName = $env:DB_NAME -or 'lorrydb',
  [string]$AllowedIp = $env:ALLOWED_IP -or '0.0.0.0'
)

Set-StrictMode -Version Latest

Write-Host "Resource Group: $ResourceGroup"
Write-Host "Location: $Location"
Write-Host "Server: $ServerName"

try {
  Write-Host "Creating resource group..."
  az group create --name $ResourceGroup --location $Location | Out-Null

  Write-Host "Creating Azure Database for PostgreSQL (Flexible Server)..."
  az postgres flexible-server create `
    --resource-group $ResourceGroup `
    --name $ServerName `
    --admin-user $AdminUser `
    --admin-password $AdminPassword `
    --sku-name Standard_B1ms `
    --location $Location `
    --version 15 `
    --public-access all | Out-Null

  Write-Host "Creating database '$DbName'..."
  az postgres flexible-server db create `
    --resource-group $ResourceGroup `
    --server-name $ServerName `
    --database-name $DbName | Out-Null

  Write-Host "Creating firewall rule to allow IP: $AllowedIp"
  az postgres flexible-server firewall-rule create `
    --resource-group $ResourceGroup `
    --server-name $ServerName `
    --name allowClient `
    --start-ip-address $AllowedIp `
    --end-ip-address $AllowedIp | Out-Null

  $conn = "postgresql://${$AdminUser}:${$AdminPassword}@${$ServerName}.postgres.database.azure.com:5432/$DbName?schema=public&sslmode=require"

  Write-Host ""
  Write-Host "=== Done ==="
  Write-Host "Use this Prisma-ready connection string (set as DATABASE_URL):"
  Write-Host $conn
  Write-Host "Tip: set DIRECT_URL the same without ?schema query if needed."
} catch {
  Write-Error "Provisioning failed: $_"
  exit 1
}

