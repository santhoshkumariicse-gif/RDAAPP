# Azure Monitor & Application Health

## Application Insights

1. Create Application Insights resource in the same resource group as App Service.
2. Link to App Service → **Application Insights** → Enable.
3. Node.js SDK (optional enhancement):

```bash
npm install applicationinsights
```

```javascript
import appInsights from "applicationinsights";
appInsights.setup().setAutoCollectRequests(true).start();
```

## Dashboards

- **Request rate & failures** — Server requests chart
- **Dependency duration** — PostgreSQL calls
- **Exceptions** — 5xx stack traces

## Alerts

| Alert | Condition | Action |
|-------|-----------|--------|
| API down | Availability test fails 2/2 locations | Email + SMS |
| High 5xx | Failed requests > 5% for 5 min | PagerDuty |
| DB CPU | PostgreSQL CPU > 80% for 15 min | Email ops |

## Uptime monitoring

Create **Availability test** targeting `https://loadmatch-api.azurewebsites.net/api/health` every 5 minutes from 3 regions.

## Centralized logging

App Service log stream → Log Analytics workspace. Query example:

```kusto
AppServiceHTTPLogs
| where ScStatus >= 500
| summarize count() by bin(TimeGenerated, 5m)
```
