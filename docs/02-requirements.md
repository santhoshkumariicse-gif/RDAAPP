# Functional & Non-Functional Requirements

## Functional Requirements

### Authentication & Authorization
- FR-1: Users register with email, password, phone, and role (`driver`, `owner`, `admin`).
- FR-2: JWT access + refresh tokens; RBAC on all protected routes.
- FR-3: Password reset via secure token (email hook ready).

### Load Management (Owners)
- FR-10: Create, list, update, cancel loads with cargo details, weight, rate, pickup/dropoff geo.
- FR-11: Loads transition: `DRAFT` → `PUBLISHED` → `MATCHED` → `IN_TRANSIT` → `DELIVERED` → `CLOSED`.
- FR-12: Auto-suggest nearby available drivers using PostGIS radius search.

### Dispatch & Matching (Drivers)
- FR-20: Drivers browse published loads within radius of current location.
- FR-21: Drivers submit offers; owners accept one offer → creates `Dispatch`.
- FR-22: Dispatch lifecycle: `PENDING` → `ACCEPTED` → `IN_TRANSIT` → `COMPLETED` / `CANCELLED`.

### Real-Time GPS Tracking
- FR-30: Drivers POST location updates (lat, lng, heading, speed) per active dispatch.
- FR-31: Owners and admins view latest position and breadcrumb history.
- FR-32: WebSocket channel for live tracking updates.

### Payments
- FR-40: Record payment intent per dispatch (amount, currency, status).
- FR-41: Webhook-ready endpoint for payment provider confirmation.

### Notifications
- FR-50: Register FCM device tokens per user.
- FR-51: Push on new load nearby, offer accepted, dispatch status changes.

### Admin
- FR-60: Dashboard stats: users, loads, dispatches, revenue.
- FR-61: Suspend/activate users; view audit logs.

## Non-Functional Requirements

| Category | Requirement |
|----------|-------------|
| **Performance** | API p95 &lt; 500ms for read; location ingest &lt; 200ms |
| **Scalability** | Horizontal scale on Azure App Service; Redis-ready caching layer |
| **Security** | HTTPS, bcrypt passwords, JWT expiry, rate limiting, SQL parameterization |
| **Availability** | Multi-instance App Service; PostgreSQL Flexible Server with HA option |
| **Observability** | Structured JSON logs, health checks, Azure Monitor integration |
| **Mobile** | Flutter iOS/Android; offline-tolerant UI with retry |
| **Geo** | PostGIS `geography` type; spatial indexes on pickup points |
| **Compliance** | Audit log for sensitive actions; PII minimization in logs |

## Integrations

- **PostgreSQL + PostGIS** — primary datastore and geo queries
- **Firebase Cloud Messaging** — push notifications
- **Cloudinary** — document/image uploads (POD, license scans)
- **Azure App Service** — API hosting
- **Azure Database for PostgreSQL** — managed Postgres

## User Stories (Sample)

1. As an **owner**, I publish a load so drivers within 50 km are notified.
2. As a **driver**, I update my live location so I appear in nearby load searches.
3. As an **owner**, I accept a driver offer and track the shipment until delivery.
4. As an **admin**, I view platform KPIs and suspend fraudulent accounts.
