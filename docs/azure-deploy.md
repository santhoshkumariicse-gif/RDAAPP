# Azure Full Deployment Guide

This guide and provided script (`scripts/azure-deploy-all.ps1`) provision the following Azure components:
- Resource Group
- Azure Database for PostgreSQL (Flexible Server)
- Key Vault (stores `DATABASE_URL`)
- App Service Plan + Web App (backend)
- Application Insights
- Storage Account with Static Website (frontend)

Prerequisites
- Azure CLI installed and authenticated: `az login`
- PowerShell 7+ (`pwsh`) recommended

Quick run
1. Edit defaults in `scripts/azure-deploy-all.ps1` or pass parameters.
2. Run:

```powershell
pwsh .\scripts\azure-deploy-all.ps1 -ResourceGroup my-rg -Location eastus -PostgresPassword 'Your$tr0ngP@ss'
```

The script will print resource endpoints and store the Prisma-style `DATABASE_URL` in Key Vault under the secret name `DATABASE_URL`.

Deploy backend code
- Build or zip the `backend` folder and deploy to the Web App:

```powershell
cd backend
npm install --production
Compress-Archive -Path * -DestinationPath ..\backend-deploy.zip -Force
az webapp deploy -g <rg> -n <webapp-name> --src-path ..\backend-deploy.zip --type zip
```

Run Prisma migrations
- Retrieve `DATABASE_URL` from Key Vault and run migrations locally:

```powershell
$db = az keyvault secret show --vault-name <kv-name> --name DATABASE_URL --query value -o tsv
$env:DATABASE_URL = $db
cd backend
npx prisma migrate deploy
npm run seed
```

Deploy frontend (static website)
- Build frontend then upload to the storage static website container:

```powershell
cd frontend
npm install
npm run build
az storage blob upload-batch -s dist -d '$web' --account-name <storageAccount> --account-key <key>
```

DNS and TLS
- For custom domain, map App Service and Storage endpoint in Azure and add TLS certificates via Azure Portal.

Security notes
- Replace temporary passwords and rotate secrets.
- Use Key Vault-managed identities where possible.
- Lock down Postgres firewall to App Service outbound IPs or use VNet integration.

If you want, I can now: run migrations and deploy backend + frontend for you — paste `yes` to proceed and ensure `az login` is active here. Otherwise run the script locally and paste the `DATABASE_URL` output back here and I'll continue with migrations/deploy steps.
