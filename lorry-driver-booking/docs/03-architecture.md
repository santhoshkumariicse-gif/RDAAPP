# Production Architecture — LoadMatch

## High-Level Diagram

```mermaid
flowchart TB
  subgraph clients [Clients]
    Flutter[Flutter App - Riverpod]
  end

  subgraph azure [Azure Cloud]
    AppService[App Service - Node.js API]
    PG[(PostgreSQL Flexible + PostGIS)]
    Monitor[Azure Monitor / App Insights]
    Redis[(Redis Cache - optional scale)]
  end

  subgraph external [External Services]
    FCM[Firebase Cloud Messaging]
    Cloudinary[Cloudinary CDN]
  end

  Flutter -->|HTTPS REST + WSS| AppService
  AppService --> PG
  AppService --> FCM
  AppService --> Cloudinary
  AppService --> Monitor
  AppService -.-> Redis
```

## Components

| Component | Technology | Responsibility |
|-----------|------------|----------------|
| Mobile app | Flutter 3.x, Riverpod | Role-based UI, GPS, push token registration |
| API | Express.js, JWT, RBAC | REST + WebSocket tracking |
| Database | PostgreSQL 16 + PostGIS | Users, loads, dispatches, geo indexes |
| Media | Cloudinary | Proof-of-delivery, profile images |
| Push | Firebase Admin SDK | Dispatch alerts |
| CI/CD | GitHub Actions | Test, build Flutter, deploy API, migrate DB |
| Hosting | Azure App Service | Auto-scale, SSL, env config |

## HA & Scalability Notes

- **App Service**: 2+ instances behind load balancer; sticky sessions optional for WebSocket (or Azure SignalR later).
- **PostgreSQL**: Zone-redundant flexible server in Phase 1. Phase 2 introduces Read Replicas to offload heavy reporting/analytical queries from the primary DB.
- **Future Caching (Phase 2)**: Redis will be integrated for session management, fast role lookups, and geospatial caching for driver locations to reduce database load.
- **Future orchestration**: Kubernetes for microservice split per scaling roadmap.

## Security Boundaries

- All client traffic over TLS 1.2+
- Secrets in Azure Key Vault / App Service configuration (never in repo)
- Network: App Service → Postgres via private link in production
