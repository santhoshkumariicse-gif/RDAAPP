# Set required GitHub Actions secrets for Azure deployment

Run these commands locally (requires `gh` and you to have repo admin access).

Replace `<VALUE>` with your real values.

```bash
gh secret set AZURE_CREDENTIALS --body '<SERVICE_PRINCIPAL_JSON>'
gh secret set FUNCTION_APP_NAME --body 'lorrybook-func-16062'
gh secret set KEYVAULT_NAME --body '<KEY_VAULT_NAME>'
gh secret set SWA_DEPLOYMENT_TOKEN --body '<SWA_DEPLOYMENT_TOKEN>'
gh secret set AZURE_RESOURCE_GROUP --body '<RESOURCE_GROUP>'
gh secret set AZURE_SUBSCRIPTION_ID --body '<SUBSCRIPTION_ID>'
gh secret set AZURE_APPINSIGHTS_NAME --body '<APP_INSIGHTS_NAME>'

# Optional: values referenced by Key Vault resolver step should exist in the Key Vault
# e.g. DATABASE_URL, DIRECT_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, CLIENT_URLS, ENTRA_CLIENT_ID, ENTRA_TENANT_ID
```
