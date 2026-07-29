@description('The location of the resources. Defaults to the resource group location.')
param location string = resourceGroup().location

@description('The name of the backend Azure App Service.')
param backendAppName string = 'lorrybook-backend-${uniqueString(resourceGroup().id)}'

@description('The name of the frontend Azure Static Web App.')
param frontendAppName string = 'lorrybook-frontend-${uniqueString(resourceGroup().id)}'

@description('The name of the Azure Storage Account.')
param storageAccountName string = 'lrybkstr${uniqueString(resourceGroup().id)}'

@description('The administrator login for PostgreSQL.')
param pgAdminLogin string = 'dbadmin'

@description('The administrator password for PostgreSQL.')
@secure()
param pgAdminPassword string

@description('The name of the PostgreSQL server.')
param pgServerName string = 'lorrybook-db-${uniqueString(resourceGroup().id)}'

@description('The name of the Log Analytics Workspace.')
param logAnalyticsName string = 'lorrybook-log-${uniqueString(resourceGroup().id)}'

@description('The name of the Application Insights resource.')
param appInsightsName string = 'lorrybook-insights-${uniqueString(resourceGroup().id)}'

// Storage Account for Avatars/Docs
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

// Log Analytics Workspace
resource logAnalyticsWorkspace 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: logAnalyticsName
  location: location
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
  }
}

// Application Insights (Free Tier logging)
resource applicationInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalyticsWorkspace.id
  }
}

// PostgreSQL Flexible Server (B1ms - Eligible for Azure Free Account 12 Months)
resource postgresServer 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: pgServerName
  location: location
  sku: {
    name: 'Standard_B1ms'
    tier: 'Burstable'
  }
  properties: {
    version: '15'
    administratorLogin: pgAdminLogin
    administratorLoginPassword: pgAdminPassword
    storage: {
      storageSizeGB: 32
    }
    highAvailability: {
      mode: 'Disabled'
    }
  }
}

// Allow App Service access to DB
resource postgresFirewall 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = {
  parent: postgresServer
  name: 'AllowAzureIPs'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

resource postgresDb 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: postgresServer
  name: 'lorrydb'
  properties: {
    charset: 'utf8'
    collation: 'en_US.utf8'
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
    reserved: false // F1 Windows is more available for Free tier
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
          value: 'postgresql://${pgAdminLogin}:${pgAdminPassword}@${postgresServer.properties.fullyQualifiedDomainName}/lorrydb?connection_limit=5&pool_timeout=10'
        }
        {
          name: 'DIRECT_URL'
          value: 'postgresql://${pgAdminLogin}:${pgAdminPassword}@${postgresServer.properties.fullyQualifiedDomainName}/lorrydb'
        }
        {
          name: 'REDIS_URL'
          value: 'redis://localhost:6379'
        }
        {
          name: 'APPINSIGHTS_INSTRUMENTATIONKEY'
          value: applicationInsights.properties.InstrumentationKey
        }
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: applicationInsights.properties.ConnectionString
        }
      ]
    }
  }
}

// Static Web App (Frontend - Free Tier)
resource staticWebApp 'Microsoft.Web/staticSites@2022-09-01' = {
  name: frontendAppName
  location: 'eastasia' // Static Web Apps only support specific regions like eastasia, centralus, etc.
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {
    branch: 'main'
    repositoryUrl: 'https://github.com/placeholder/lorrybook'
  }
}
