# System Architecture

```mermaid
graph TD
    subgraph Client Tier
        Mobile[Flutter Android App]
        Web[React Static Dashboard]
    end

    subgraph Cloud Container Tier
        WebHosting[Nginx Web server\nFrontend Hosting]
        AppSvc[Node.js Express API\ninside Docker Container]
        DB[(PostgreSQL Database\nwith PostGIS)]
        Storage[Cloudinary Storage\nAvatars/Docs]
        Logger[Winston/Morgan\nLogging]
    end

    Mobile -->|HTTPS API Requests| AppSvc
    Web -->|HTTPS| WebHosting
    WebHosting -->|Proxy / API Requests| AppSvc
    AppSvc -->|Prisma connection pool| DB
    AppSvc -->|Asset Uploads| Storage
    AppSvc -->|Log Events| Logger
```

## Performance & Testing Reports
- **Backend Tests**: Configured using Native Node Test runner and Supertest. Validated offline degradation paths.
- **Frontend Tests**: Configured using Vitest + React Testing Library.
- **Mobile Tests**: Offline CacheInterceptor tests configured.
- **Load Testing**: k6 script created (`k6/load_test.js`) pointing to `/api/health` and `/api/drivers` endpoints ensuring 95th percentile requests are < 500ms under 20 concurrent VUs.
