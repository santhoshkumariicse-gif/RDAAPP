# System Architecture

```mermaid
graph TD
    subgraph Client Tier
        Mobile[Flutter Android App]
        Web[React Static Dashboard]
    end

    subgraph Azure Cloud - Free Tier
        SWA[Azure Static Web Apps\nFrontend Hosting]
        AppSvc[Azure App Service F1\nNode.js API]
        DB[(Azure DB for PostgreSQL\nBurstable B1ms)]
        Blob[Azure Blob Storage\nAvatars/Docs]
        AppIns[Application Insights\nLogging]
    end

    Mobile -->|HTTPS API Requests| AppSvc
    Web -->|HTTPS| SWA
    SWA -->|Proxy / API Requests| AppSvc
    AppSvc -->|Prisma connection pool| DB
    AppSvc -->|Asset URLs| Blob
    AppSvc -->|Metrics| AppIns
```

## Performance & Testing Reports
- **Backend Tests**: Configured using Native Node Test runner and Supertest. Validated offline degradation paths.
- **Frontend Tests**: Configured using Vitest + React Testing Library.
- **Mobile Tests**: Offline CacheInterceptor tests configured.
- **Load Testing**: k6 script created (`k6/load_test.js`) pointing to `/api/health` and `/api/drivers` endpoints ensuring 95th percentile requests are < 500ms under 20 concurrent VUs.
