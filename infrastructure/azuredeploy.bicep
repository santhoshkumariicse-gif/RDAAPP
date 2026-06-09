@description('The location of the resources. Defaults to the resource group location.')
param location string = resourceGroup().location

@description('The name of the backend Azure App Service.')
param backendAppName string = 'lorrybook-backend-${uniqueString(resourceGroup().id)}'

@description('The name of the frontend Azure Static Web App.')
param frontendAppName string = 'lorrybook-frontend-${uniqueString(resourceGroup().id)}'

@description('The name of the Azure Storage Account.')
param storageAccountName string = 'lrybkstr${uniqueString(resourceGroup().id)}'

// Storage Account for Avatars
resource storageAccount 'Microsoft.Storage/storageAccounts@2023-01-01' = {
  name: storageAccountName
  location: location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    allowBlobPublicAccess: true
  }
}

// App Service Plan (Free Tier F1)
resource appServicePlan 'Microsoft.Web/serverfarms@2022-09-01' = {
  name: '${backendAppName}-plan'
  location: location
  sku: {
    name: 'F1'
    tier: 'Free'
  }
  properties: {
    reserved: false // F1 Windows is usually more available for Free tier, but Linux is also supported in some regions. Changing to false for maximum compatibility on Free tier.
  }
}

// Backend App Service
resource webApp 'Microsoft.Web/sites@2022-09-01' = {
  name: backendAppName
  location: location
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      appSettings: [
        {
          name: 'AZURE_STORAGE_CONNECTION_STRING'
          value: 'DefaultEndpointsProtocol=https;AccountName=${storageAccount.name};AccountKey=${storageAccount.listKeys().keys[0].value};EndpointSuffix=core.windows.net'
        }
        {
          name: 'NODE_ENV'
          value: 'production'
        }
        {
          name: 'DATABASE_URL'
          value: 'EXTERNAL_DB_URL_PLACEHOLDER' // You must provide an external DB URL (like Supabase/Neon)
        }
      ]
    }
  }
}

// Static Web App (Frontend - Free Tier)
resource staticWebApp 'Microsoft.Web/staticSites@2022-09-01' = {
  name: frontendAppName
  location: 'eastasia' // Static Web Apps only support specific regions like eastasia, not southeastasia directly for free tier
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {
    branch: 'main'
    repositoryUrl: 'https://github.com/placeholder/lorrybook'
  }
}
