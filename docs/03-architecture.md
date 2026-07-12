# Production Architecture — LoadMatch

## High-Level Diagram

```mermaid
flowchart TB
  subgraph clients [Clients]
    Flutter[Flutter App - Riverpod]
    React[React Web / Capacitor]
  end

  subgraph hosting [Cloud Hosting - Docker / VPS]
    AppService[Node.js Express API]
    PG[(PostgreSQL Database)]
    Monitor[Winston / Morgan Logger]
    Redis[(Redis Cache - optional scale)]
  end

  subgraph external [External Services]
    FCM[Firebase Cloud Messaging]
    Cloudinary[Cloudinary CDN]
    Gemini[Google Gemini AI]
  end

  Flutter -->|HTTPS REST / WebSockets| AppService
  React -->|HTTPS REST / WebSockets| AppService
  AppService --> PG
  AppService --> FCM
  AppService --> Cloudinary
  AppService --> Gemini
  AppService --> Monitor
  AppService -.-> Redis
```

## Components

| Component | Technology | Responsibility |
|-----------|------------|----------------|
| Mobile app | Flutter 3.x, Riverpod | Role-based UI, GPS, push token registration |
| Web Dashboard | React 18, Vite, Tailwind | Management interface for lorry owners and admins |
| API | Express.js, JWT, RBAC | REST + WebSockets location tracking |
| Database | PostgreSQL 16 | Users, bookings, lorries, transaction logs |
| Media | Cloudinary / Local Directory | Profile photos, registration docs |
| Push | Firebase Admin SDK | Dispatch and booking alerts |
| Chatbot | Google Gemini AI | Dynamic customer support |
| CI/CD | GitHub Actions | Test validation and Flutter builds |
| Hosting | Docker / VPS | Stateless container deployment |

## HA & Scalability Notes

- **App Service**: Multiple container instances behind a standard load balancer.
- **PostgreSQL**: Managed PostgreSQL deployment with zone redundancy or regular automated backups.
- **Caching**: Redis can be integrated for fast role lookups, session management, and caching.

## Security Boundaries

- All client traffic encrypted over TLS (HTTPS/WSS).
- Secret variables read strictly from environment configuration or secure vaults (never hardcoded in source).
- Firewall rules configured to only allow application containers to communicate with PostgreSQL.
