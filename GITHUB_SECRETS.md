# GitHub Actions Deployment Secrets

To automatically deploy your backend and frontend to your newly provisioned Azure Free Tier infrastructure, you must add these exact two secrets to your GitHub repository.

**Navigate to:**  
`Your GitHub Repository -> Settings -> Secrets and variables -> Actions -> New repository secret`

---

## 1. Backend Publish Profile
**Name:**
```text
AZURE_WEBAPP_PUBLISH_PROFILE
```

**Secret Value:** *(Copy the entire block below)*
```xml
<publishData><publishProfile profileName="lorrybook-backend-bq35ysj3yr2by - Web Deploy" publishMethod="MSDeploy" publishUrl="lorrybook-backend-bq35ysj3yr2by.scm.azurewebsites.net:443" msdeploySite="lorrybook-backend-bq35ysj3yr2by" userName="$lorrybook-backend-bq35ysj3yr2by" userPWD="ttT8XayxQtkBEf8wNfq8p1tPWgtB270ETtkwACdsm4a5DFcrj2P7BNbvpu3v" destinationAppUrl="http://lorrybook-backend-bq35ysj3yr2by.azurewebsites.net" SQLServerDBConnectionString="" mySQLDBConnectionString="" hostingProviderForumLink="" controlPanelLink="https://portal.azure.com" webSystem="WebSites"><databases /></publishProfile><publishProfile profileName="lorrybook-backend-bq35ysj3yr2by - FTP" publishMethod="FTP" publishUrl="ftps://waws-prod-pn1-027.ftp.azurewebsites.windows.net/site/wwwroot" ftpPassiveMode="True" userName="lorrybook-backend-bq35ysj3yr2by\$lorrybook-backend-bq35ysj3yr2by" userPWD="ttT8XayxQtkBEf8wNfq8p1tPWgtB270ETtkwACdsm4a5DFcrj2P7BNbvpu3v" destinationAppUrl="http://lorrybook-backend-bq35ysj3yr2by.azurewebsites.net" SQLServerDBConnectionString="" mySQLDBConnectionString="" hostingProviderForumLink="" controlPanelLink="https://portal.azure.com" webSystem="WebSites"><databases /></publishProfile><publishProfile profileName="lorrybook-backend-bq35ysj3yr2by - Zip Deploy" publishMethod="ZipDeploy" publishUrl="lorrybook-backend-bq35ysj3yr2by.scm.azurewebsites.net:443" userName="$lorrybook-backend-bq35ysj3yr2by" userPWD="ttT8XayxQtkBEf8wNfq8p1tPWgtB270ETtkwACdsm4a5DFcrj2P7BNbvpu3v" destinationAppUrl="http://lorrybook-backend-bq35ysj3yr2by.azurewebsites.net" SQLServerDBConnectionString="" mySQLDBConnectionString="" hostingProviderForumLink="" controlPanelLink="https://portal.azure.com" webSystem="WebSites"><databases /></publishProfile></publishData>
```

---

## 2. Frontend Deployment Token
**Name:**
```text
AZURE_STATIC_WEB_APPS_API_TOKEN
```

**Secret Value:**
```text
4b0df924b16e1002d22d11d9a7e2dbd7b1f38e94c656103d32f6e3056e0e576f07-a9a6f94f-a861-4525-b6f5-1847a173d2df0003104084412500
```

---

## 3. Database Connection URL
**Name:**
```text
DATABASE_URL
```

**Secret Value:** *(Your Azure PostgreSQL connection string)*
```text
postgresql://<user>:<password>@<host>:5432/<database>?schema=public&sslmode=require
```
*(This is required for the `DB Storage Monitor` and `DB Archive` workflows to connect to the database and perform automated checks/maintenance).*

---
> [!NOTE]
> Once you save these secrets in GitHub, you just need to ensure you have pushed your latest local code (`git push origin main`). The GitHub Actions workflows we created earlier will automatically trigger and deploy your application!
