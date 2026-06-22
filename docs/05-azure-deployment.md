# Azure Deployment — LoadMatch API

## Prerequisites

- Azure subscription
- Azure CLI (`az login`)
- GitHub repo with secrets configured for CI/CD

## 1. PostgreSQL Flexible Server + PostGIS

```bash
az postgres flexible-server create \
  --resource-group loadmatch-rg \
  --name loadmatch-pg \
  --location eastus \
  --admin-user loadmatch \
  --admin-password "<strong-password>" \
  --sku-name Standard_B1ms \
  --version 16

az postgres flexible-server parameter set \
  --resource-group loadmatch-rg \
  --server-name loadmatch-pg \
  --name azure.extensions \
  --value postgis
```

Run migrations from CI or locally with `DATABASE_URL` pointing to Azure.

## 2. App Service (Node.js 20)

```bash
az appservice plan create -g loadmatch-rg -n loadmatch-plan --sku B1 --is-linux
az webapp create -g loadmatch-rg -p loadmatch-plan -n loadmatch-api --runtime "NODE:20-lts"
```

### Application settings

| Setting | Value |
|---------|--------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Key Vault reference |
| `JWT_REFRESH_SECRET` | Key Vault reference |
| `NODE_ENV` | `production` |
| `FORCE_HTTPS` | `true` |
| `FIREBASE_*` | FCM credentials |
| `CLOUDINARY_*` | Media upload |

SSL is enabled by default on `*.azurewebsites.net`.

## 3. GitHub Actions secrets

- `AZURE_WEBAPP_NAME`
- `AZURE_WEBAPP_PUBLISH_PROFILE`

## 4. Monitoring

See `docs/06-azure-monitoring.md`.
