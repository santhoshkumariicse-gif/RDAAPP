# Feature Scaling Roadmap

## Phase A — Current (MVP)

- Monolithic Express API on Azure App Service
- PostgreSQL + PostGIS for geo queries
- Flutter client with Riverpod
- WebSocket live tracking (Socket.io)
- FCM push notifications

## Phase B — Performance (0–50k users)

- **Redis caching**: Session store, nearby-load query cache (TTL 30s), rate limit counters
- **Connection pooling**: PgBouncer in front of Postgres
- **CDN**: Cloudinary for media; Azure Front Door for API edge caching of public assets

## Phase C — Real-time scale (50k–200k users)

- **Azure SignalR Service** replace self-hosted Socket.io for tracking fan-out
- **Read replicas** for analytics and driver search
- **Background workers** (Azure Functions) for FCM batch sends and load matching jobs

## Phase D — Microservices (enterprise)

| Service | Responsibility |
|---------|----------------|
| auth-service | JWT, users, RBAC |
| load-service | Loads, offers, PostGIS |
| dispatch-service | Dispatch lifecycle |
| tracking-service | GPS ingest, WebSocket |
| payment-service | Payments, webhooks |
| notification-service | FCM, email |

- **Kubernetes (AKS)** with HPA per service
- **Event bus** (Azure Service Bus) for `LoadPublished`, `DispatchStarted` events
- **API Gateway** (Azure API Management) with OpenAPI import from `openapi/openapi.yaml`

## Migration path

1. Extract tracking → standalone service + SignalR
2. Extract notifications → queue-based worker
3. Strangle load/dispatch behind API Management
4. Decompose monolith DB with schema-per-service (eventual consistency)
