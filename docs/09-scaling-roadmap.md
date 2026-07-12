# Feature Scaling Roadmap

## Phase A — Current (MVP)

- Monolithic Express API inside Docker containers
- PostgreSQL + PostGIS for geo queries
- Flutter client with Riverpod
- WebSocket live tracking (Socket.io)
- FCM push notifications

## Phase B — Performance (0–50k users)

- **Redis caching**: Session store, nearby-load query cache (TTL 30s), rate limit counters
- **Connection pooling**: PgBouncer in front of Postgres
- **CDN**: Cloudinary for media; Cloudflare for API edge caching of public assets

## Phase C — Real-time scale (50k–200k users)

- **Socket.io Redis Adapter**: Scale WebSocket connections horizontally across multiple node instances
- **Read replicas** for analytics and driver search
- **Background workers**: Dedicated queue-based workers (e.g. BullMQ / Redis) for FCM batch sends and notification dispatching

## Phase D — Microservices (enterprise)

| Service | Responsibility |
|---------|----------------|
| auth-service | JWT, users, RBAC |
| load-service | Loads, offers, PostGIS |
| dispatch-service | Dispatch lifecycle |
| tracking-service | GPS ingest, WebSocket |
| payment-service | Payments, webhooks |
| notification-service | FCM, email |

- **Kubernetes (K8s)** with HPA (Horizontal Pod Autoscaler) per service
- **Event bus**: RabbitMQ or Apache Kafka for `LoadPublished`, `DispatchStarted` events
- **API Gateway**: Kong or Nginx Gateway with OpenAPI import from `openapi/openapi.yaml`

## Migration path

1. Extract tracking $\rightarrow$ standalone service with Redis Adapter
2. Extract notifications $\rightarrow$ queue-based worker
3. Strangle load/dispatch behind API Gateway
4. Decompose monolith DB with schema-per-service (eventual consistency)
