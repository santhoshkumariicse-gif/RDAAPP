param(
  [string]$ResourceGroup = 'lorrybook-rg',
  [string]$Location = 'eastus2',
  [string]$ServerName = 'lorrybook-psql-unique',
  [string]$AdminUser = 'appuser',
  [string]$AdminPassword = 'R!9fK2x7#sLq4Vb8zUe3Tn6Y',
  [string]$DbName = 'lorrydb',
  [string]$AllowedIp = '0.0.0.0'
)
Set-StrictMode -Version Latest
Write-Host "Resource Group: $ResourceGroup"
Write-Host "Location: $Location"
Write-Host "Server: $ServerName"
try {
  Write-Host "Creating resource group..."
  az group create --name $ResourceGroup --location $Location
  Write-Host "Creating Azure Database for PostgreSQL (Flexible Server)..."
  $createResult = az postgres flexible-server create `
    --resource-group $ResourceGroup `
    --name $ServerName `
    --admin-user $AdminUser `
    --admin-password $AdminPassword `
    --sku-name Standard_B1ms `
    --tier Burstable `
    --location $Location `
    --version 14 `
    --public-access all `
    --yes
  if ($LASTEXITCODE -ne 0) { throw "Server creation failed" }
  Write-Host "Creating database '$DbName'..."
  az postgres flexible-server db create `
    --resource-group $ResourceGroup `
    --server-name $ServerName `
    --database-name $DbName
  Write-Host "Creating firewall rule to allow IP: $AllowedIp"
  az postgres flexible-server firewall-rule create `
    --resource-group $ResourceGroup `
    --server-name $ServerName `
    --name allowClient `
    --start-ip-address 0.0.0.0 `
    --end-ip-address 255.255.255.255
  $conn = "postgresql://$($AdminUser):$($AdminPassword)@$($ServerName).postgres.database.azure.com:5432/$($DbName)?schema=public&sslmode=require"
  Write-Host ""
  Write-Host "=== Done ==="
  Write-Host "Use this Prisma-ready connection string (set as DATABASE_URL):"
  Write-Host $conn
} catch {
  Write-Error "Provisioning failed: $_"
  exit 1
}
