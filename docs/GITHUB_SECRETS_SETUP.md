# GitHub Actions Secrets Setup

Configure these in **GitHub → Settings → Secrets and variables → Actions** for repository `santhoshkumariicse-gif/rda` (or `lorry-driver-booking`).

## Required secrets

| Secret | Example / source |
|--------|------------------|
| `AZURE_CREDENTIALS` | Service principal JSON from `az ad sp create-for-rbac --sdk-auth` |
| `AZURE_SUBSCRIPTION_ID` | `828f365f-4893-4c5d-8b50-64a59ea0b945` |
| `AZURE_RESOURCE_GROUP` | `lorrybook-student-rg` |
| `AZURE_FUNCTIONAPP_NAME` | `lorrybook-func-linux-16062` (Linux Node — recommended) |
| `AZURE_KEYVAULT_NAME` | `lorrybook-kv-16062` |
| `JWT_SECRET` | Min 32 chars; also set in Key Vault if using KV-only config |
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | `az staticwebapp secrets list -n lorrybook-swa-16062 -g lorrybook-student-rg` |
| `VITE_API_BASE_URL` | `https://lorrybook-func-linux-16062.azurewebsites.net/api` |
| `AZURE_APPINSIGHTS_NAME` | `lorrybook-ai-16062` |

## Create service principal

```bash
az login
az ad sp create-for-rbac --name "github-lorrybook-deploy" \
  --role contributor \
  --scopes /subscriptions/<SUBSCRIPTION_ID>/resourceGroups/lorrybook-student-rg \
  --sdk-auth
```

Paste the full JSON output into `AZURE_CREDENTIALS`.

## Workflows to run

1. `.github/workflows/tests.yml` — on every PR/push
2. `.github/workflows/backend.yml` — deploy Functions
3. `.github/workflows/frontend.yml` — deploy Static Web App

## Live Azure endpoints (student rollout)

| Resource | URL |
|----------|-----|
| Linux API (App Service F1) | `https://lorrybook-api-linux-16062.azurewebsites.net` |
| Linux Functions | `https://lorrybook-func-linux-16062.azurewebsites.net` |
| Static Web App | `https://blue-desert-01df1c800.7.azurestaticapps.net` |
| Windows Functions (legacy) | `https://lorrybook-func-16062.azurewebsites.net` — avoid; Windows host issues |
