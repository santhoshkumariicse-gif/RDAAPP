# RDA – Request Driver Application
## Phase 1 — Enterprise System Architecture
### Document ID: RDA-ARCH-2026-001 | Version: 1.0.0 | August 2026

---

## Table of Contents

1. [High Level Architecture (HLD)](#task-1-high-level-architecture)
2. [Low Level Architecture (LLD)](#task-2-low-level-architecture)
3. [Backend Layer Architecture](#task-3-backend-layer-architecture)
4. [Project Folder Structure](#task-4-project-folder-structure)
5. [Coding Standards](#task-5-coding-standards)
6. [API Architecture](#task-6-api-architecture)
7. [PRDE Architecture](#task-7-prde-architecture)
8. [GPS Architecture](#task-8-gps-architecture)
9. [Security Architecture](#task-9-security-architecture)
10. [Sequence Diagrams](#task-10-sequence-diagrams)
11. [Scalability Strategy](#task-11-scalability-strategy)
12. [Architecture Decision Records](#architecture-decision-records)
13. [Deployment Readiness Checklist](#deployment-readiness-checklist)

---

## Task 1: High Level Architecture

### 1.1 Architecture Overview

The RDA platform is a **distributed, event-driven, microservice-ready modular monolith** designed to scale horizontally. At MVP it operates as a well-structured modular monolith; the service boundaries are drawn such that extraction into independent microservices requires zero architectural redesign.

### 1.2 HLD Component Map

```
CLIENT LAYER
  ├── 📱 Driver App (Flutter)
  ├── 📱 Owner App (Flutter)
  └── 🖥  Admin Dashboard (React + Vite)
         │
         ▼
API GATEWAY LAYER
  └── NGINX Reverse Proxy (SSL Termination, Rate Limiting, Load Balancing)
         │
         ▼
APPLICATION LAYER
  ├── Node.js API Server Instance 1
  ├── Node.js API Server Instance 2
  └── Node.js API Server Instance N
         │
         ▼
CORE SERVICES
  ├── 🔐 Auth Service (JWT + Refresh Tokens)
  ├── ⚙️  PRDE Engine (Dispatch Scheduler)
  ├── 📍 GPS Service (Location Updates)
  ├── 🔔 Notification Service (FCM Dispatcher)
  ├── 📸 POD Service (Upload Manager)
  └── 📊 Analytics Service
         │
         ▼
MESSAGE QUEUE LAYER
  └── BullMQ / Redis Queue
      ├── Dispatch Jobs
      ├── Notification Jobs
      └── GPS Persist Jobs
         │
         ▼
CACHE LAYER
  └── Redis Cluster
      ├── Driver Location Cache
      ├── Dispatch Locks
      ├── Session Store
      └── Rate Limit Counters
         │
         ▼
DATA LAYER
  ├── PostgreSQL Primary + PostGIS (Read/Write)
  ├── PostgreSQL Replica 1 (Analytics)
  └── PostgreSQL Replica 2 (API Reads)

OBJECT STORAGE
  ├── AWS S3 / GCS (KYC Docs, POD Photos)
  └── CDN (Static Assets, Image Delivery)

NOTIFICATION LAYER
  ├── Firebase Cloud Messaging (Push)
  └── SMS Gateway / Twilio (OTP + Fallback)

MAP SERVICES
  ├── OpenStreetMap Tiles
  ├── Nominatim (Geocoding)
  └── OSRM (Routing Engine)

OBSERVABILITY
  ├── Winston Logs → CloudWatch / Loki
  ├── Prometheus + Grafana (Metrics)
  ├── PagerDuty (Incident Alerts)
  └── OpenTelemetry (Distributed Tracing)
```

### 1.3 Component Responsibilities

| Component | Technology | Responsibility |
|-----------|-----------|----------------|
| Driver App | Flutter | GPS updates, load acceptance, POD upload, trip tracking |
| Owner App | Flutter | Load posting, driver tracking, delivery confirmation |
| Admin Dashboard | React + Vite | User management, dispatch monitoring, analytics |
| API Gateway | NGINX | SSL termination, rate limiting, load balancing |
| API Server | Node.js + Express | Business logic, request handling, service orchestration |
| Auth Service | JWT RS256 | Token issuance, validation, refresh, revocation |
| PRDE Engine | BullMQ + Node.js | Progressive radius dispatch scheduling |
| GPS Service | PostGIS + Redis | Real-time location ingestion, storage, nearest-driver query |
| Notification Service | FCM + BullMQ | Push notification delivery, receipt tracking, retry |
| PostgreSQL Primary | PostgreSQL + PostGIS | All write operations, transactional consistency |
| PostgreSQL Replicas | PostgreSQL | Read-heavy operations, analytics queries |
| Redis Cluster | Redis | Cache, session, dispatch locks, rate limits, job queue |
| Object Storage | AWS S3 / GCS | KYC docs, POD photos, profile images |

---

## Task 2: Low Level Architecture

### 2.1 Request Flow

```
Mobile App
  │ HTTPS Request
  ▼
NGINX Gateway
  ├── Rate limit check (Redis)
  └── Forward request
         │
         ▼
Middleware Stack (in order)
  1. requestLogger      → Log method, path, IP with correlationId
  2. authenticate       → Validate JWT, extract user payload
  3. authorise(roles)   → RBAC check
  4. validateBody(schema) → Zod schema validation (422 on failure)
  5. rateLimiter        → Per-user Redis counter
         │
         ▼
Controller
  └── Extract params/body → Call service → Format JSON response
         │
         ▼
Service Layer
  ├── Check Redis cache (if applicable)
  ├── On cache miss: call Repository
  └── Write-through cache update
         │
         ▼
Repository Layer
  └── Parameterised SQL via Prisma ORM
         │
         ├── PostgreSQL Primary (writes)
         └── PostgreSQL Replica (reads)
```

### 2.2 Authentication Flow

```
LOGIN:
  User submits phone + OTP
    → Validate OTP (Redis TTL check)
    → Lookup user in DB
    → Check account ACTIVE status
    → Issue JWT Access Token (RS256, 15 min)
    → Issue Refresh Token (64-byte random, 7 days)
    → Store hashed refresh token in PostgreSQL
    → Return both tokens to client

REFRESH:
  Client sends refresh_token
    → Hash token (SHA-256)
    → Lookup hash in DB (check expiry + revoked flag)
    → Issue new access token + rotate refresh token
    → Return new token pair

LOGOUT:
  Mark specific refresh token as revoked in DB
  (or mark all tokens for logout-all)
```

### 2.3 Database Communication Strategy

| Query Type | Routing | Pattern |
|------------|---------|---------|
| All writes | PostgreSQL Primary | Direct Prisma write |
| Real-time API reads | PostgreSQL Replica 2 | Prisma read replica |
| Analytics queries | PostgreSQL Replica 1 | Long-running, isolated |
| Driver location (hot) | Redis first | Write-through → async PostgreSQL |
| Geospatial radius | PostgreSQL + PostGIS | ST_DWithin with GIST index |

### 2.4 Dispatch Workflow (LLD)

```
Owner posts load → POSTED status
  │
  ▼
PRDE Trigger → Enqueue DispatchJob (radius=10, cycle=1)
  │
  ▼
PostGIS query: AVAILABLE drivers within 10 KM
  │
  ├── Drivers found? → FCM batch push to all simultaneously
  │
  ▼
Start 10-minute BullMQ timer
  │
  ├── Driver accepts before timer?
  │     → DB transaction + Redis SETNX lock
  │     → Assign load, cancel notifications, notify owner, stop timer
  │
  └── Timer fires, no acceptance?
        ├── radius < MAX? → Expand +10 KM, enqueue new cycle
        └── radius >= MAX? → Set EXPIRED, notify owner
```

### 2.5 GPS Update Workflow

```
Driver App GPS reading
  → Client filter: accuracy < 50m, movement > 20m, batch max 60s
  → POST /gps/update {lat, lng, accuracy, timestamp}
  → Server: validate accuracy + timestamp freshness
  → Write to Redis: driver:{id}:location (TTL 5 min)
  → Enqueue async persist job (BullMQ)
  → If load ASSIGNED: SSE/WebSocket push to owner app
  → Async worker: INSERT into driver_locations (PostGIS point, date-partitioned)
```

### 2.6 Notification Workflow

```
Notification trigger (PRDE / status change)
  → Build FCM payload
  → Enqueue in BullMQ notification queue
  → Worker: Firebase Admin SDK batchSend()
  → Receipt check:
      SUCCESS → Log DELIVERED in DB
      FAILURE → Exponential backoff retry (3 attempts: 30s → 60s → 120s)
      Max retries exhausted → Log FAILED, trigger SMS fallback (critical only)
```

---

## Task 3: Backend Layer Architecture

### 3.1 Layer Stack

```
┌─────────────────────────────────────────────────────────────┐
│                   EXPRESS HTTP SERVER                        │
├─────────────────────────────────────────────────────────────┤
│                     ROUTES LAYER                             │
│  URL paths, HTTP methods, route-level middleware chains     │
├─────────────────────────────────────────────────────────────┤
│                   MIDDLEWARE LAYER                           │
│  Auth • RBAC • Validation • Rate Limit • Logging • Error    │
├─────────────────────────────────────────────────────────────┤
│                  CONTROLLER LAYER                            │
│  Parse request → Call service → Format response             │
├─────────────────────────────────────────────────────────────┤
│                   SERVICE LAYER                              │
│  Business logic • Orchestration • Transaction management    │
├─────────────────────────────────────────────────────────────┤
│                  REPOSITORY LAYER                            │
│  All database access • Prisma queries • Data mapping        │
├─────────────────────────────────────────────────────────────┤
│                   DATABASE LAYER                             │
│  PostgreSQL + PostGIS (via Prisma ORM)                      │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Layer Responsibilities

#### Routes Layer
- Declare HTTP verb + path bindings
- Mount controllers on paths, apply middleware chains
- Does NOT: business logic, data access, validation

#### Middleware Layer

| Middleware | Purpose |
|------------|---------|
| `requestLogger` | Log method, path, IP, user-agent with correlation ID |
| `authenticate` | Validate JWT signature and expiry, extract user payload |
| `authorise(roles)` | RBAC check — 403 if user role not allowed |
| `validateBody(schema)` | Zod schema validation — 422 on failure |
| `rateLimiter` | Per-IP/per-user rate limiting via Redis |
| `errorHandler` | Global error handler — standardised error envelope |

#### Controller Layer
- HTTP adapter: translate HTTP concerns to/from service calls
- Extract params/body/query, call service, set HTTP status, return JSON
- Does NOT: business logic, DB queries, validation
- Rule: Every controller method ≤ 20 lines

#### Service Layer
- Business logic, rules enforcement, orchestration
- Enforce business rules, coordinate repositories, manage transactions
- Does NOT: Prisma calls directly, HTTP concerns, response formatting
- Principle: Unit-testable without a database (dependencies injected)

#### Repository Layer
- Sole point of database access
- All Prisma queries, result mapping to domain objects
- Naming: `findById`, `findMany`, `create`, `update`, `delete`, `findWithinRadius`
- Does NOT: business logic, HTTP concerns, caching

---

## Task 4: Project Folder Structure

### 4.1 Root Monorepo

```
rda/
├── backend/                    # Node.js + Express API
├── mobile/
│   ├── driver_app/             # Flutter — Driver Application
│   └── owner_app/              # Flutter — Owner Application
├── frontend/                   # React + Vite — Admin Dashboard
├── database/
│   ├── migrations/             # Prisma migration files
│   └── seeds/                  # Seed data scripts
├── docs/
│   ├── phase0-srs.md
│   ├── phase1-architecture.md
│   ├── openapi/                # OpenAPI 3.0 spec files
│   └── adr/                    # Architecture Decision Records
├── scripts/
├── tests/
│   ├── integration/
│   ├── load/                   # k6 load tests
│   └── e2e/
├── infrastructure/
│   ├── docker/
│   ├── nginx/
│   └── k8s/
├── docker-compose.yml
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
├── .env.example
└── README.md
```

### 4.2 Backend Structure

```
backend/src/
├── config/          # Database, Redis, Firebase, Logger singletons
├── routes/          # Express routers per module
├── controllers/     # HTTP adapters per module
├── services/        # Business logic per module
├── repositories/    # Prisma data access per entity
├── middleware/      # Auth, RBAC, validation, rate limit, error handler
├── workers/         # BullMQ job processors
├── queues/          # BullMQ queue definitions
├── validators/      # Zod schema definitions
└── utils/           # Response helpers, errors, geo, JWT, OTP, pagination
```

### 4.3 Flutter App Structure (Driver & Owner)

```
lib/
├── core/            # Constants, errors, network (Dio), router (GoRouter), secure storage
├── features/        # Feature modules (Clean Architecture per feature)
│   ├── auth/        # data/ + domain/ + presentation/
│   ├── loads/
│   ├── tracking/
│   ├── notifications/
│   └── pod/         # Driver app only
└── shared/          # Shared widgets, theme, text styles
```

### 4.4 Admin Dashboard Structure

```
frontend/src/
├── api/             # Axios client + per-module API functions
├── store/           # Zustand state stores
├── features/        # dashboard, users, loads, dispatch, analytics, settings
└── components/      # layout, map, tables, charts
```

---

## Task 5: Coding Standards

### 5.1 Naming Conventions

| Context | Convention | Example |
|---------|-----------|---------|
| JS variables/functions | camelCase | `getUserById`, `driverLocation` |
| JS classes | PascalCase | `DispatchService`, `LoadRepository` |
| JS constants | SCREAMING_SNAKE_CASE | `MAX_RADIUS_KM`, `TOKEN_EXPIRY` |
| JS files | kebab-case | `auth.service.js`, `load.routes.js` |
| Dart variables/functions | camelCase | `fetchDriverLoads()` |
| Dart classes | PascalCase | `AuthRepository`, `LoadModel` |
| Dart files | snake_case | `auth_repository.dart` |
| DB tables | snake_case plural | `drivers`, `load_posts` |
| DB columns | snake_case | `created_at`, `driver_id` |
| Environment variables | SCREAMING_SNAKE_CASE | `DATABASE_URL` |
| API routes | kebab-case | `/api/v1/load-posts` |

### 5.2 API Conventions

- Base path: `/api/v1/`
- HTTP Methods: GET (read), POST (create), PUT (replace), PATCH (update), DELETE (remove)
- Resource naming: Plural nouns (`/loads`, `/drivers`)

**Standard Success Response:**
```json
{
  "success": true,
  "data": {},
  "message": "Load created successfully",
  "meta": { "page": 1, "limit": 20, "total": 150, "correlationId": "uuid" }
}
```

**Standard Error Response:**
```json
{
  "success": false,
  "error": { "code": "LOAD_NOT_FOUND", "message": "...", "details": [], "correlationId": "uuid" }
}
```

### 5.3 HTTP Status Codes

| Status | Meaning |
|--------|---------|
| 200 | Success |
| 201 | Created |
| 204 | No content |
| 400 | Bad request |
| 401 | Unauthenticated |
| 403 | Forbidden |
| 404 | Not found |
| 409 | Conflict |
| 422 | Validation error |
| 429 | Rate limited |
| 500 | Server error |

### 5.4 Logging Standards

**Log Levels**: `error` → `warn` → `info` → `debug`

**Structured JSON log format:**
```json
{
  "level": "info",
  "timestamp": "2026-08-05T09:18:00.000Z",
  "correlationId": "uuid",
  "service": "dispatch-service",
  "event": "PRDE_CYCLE_STARTED",
  "context": { "loadId": "uuid", "radius": 10, "driversNotified": 5 }
}
```

Rules:
- Never log PII (phone numbers, names, raw coordinates)
- Always include: `correlationId`, `service`, `event`, `timestamp`

### 5.5 Git Conventions

**Branch naming:**
```
feat/[ticket]-description
fix/[ticket]-description
chore/[ticket]-description
docs/[ticket]-description
hotfix/[ticket]-description
```

**Commit messages (Conventional Commits):**
```
feat(prde): implement progressive radius expansion with BullMQ
fix(gps): correct Haversine calculation for edge coordinates
docs(arch): add Phase 1 HLD and LLD diagrams
test(dispatch): add integration tests for simultaneous acceptance lock
```

**Branch strategy:**
```
main ← Production (protected, 2 approvals required)
  └── staging ← Staging (auto-deploy)
        └── develop ← Integration branch
              └── feat/*, fix/*, chore/* ← Feature branches
```

---

## Task 6: API Architecture

### Module 1: Authentication (`/api/v1/auth`)
`POST /send-otp` • `POST /verify-otp` • `POST /refresh` • `POST /logout` • `POST /logout-all` • `GET /me`

### Module 2: Drivers (`/api/v1/drivers`)
`POST /register` • `POST /kyc` • `GET /profile` • `PATCH /profile` • `PATCH /availability`
`GET /loads/active` • `GET /loads/history` • `GET /earnings`
Admin: `GET /` • `GET /:id` • `PATCH /:id/kyc/approve` • `PATCH /:id/kyc/reject` • `PATCH /:id/suspend`

### Module 3: Owners (`/api/v1/owners`)
`POST /register` • `GET /profile` • `PATCH /profile` • `GET /dashboard`
Admin: `GET /` • `GET /:id` • `PATCH /:id/verify`

### Module 4: Loads (`/api/v1/loads`)
`POST /` • `GET /` • `GET /:id` • `PATCH /:id` • `DELETE /:id` • `PATCH /:id/confirm-delivery`
Admin: `GET /all` • `PATCH /:id/admin-cancel`

### Module 5: Dispatch (`/api/v1/dispatch`)
`POST /:loadId/accept` • `POST /:loadId/reject` • `GET /:loadId/status`
Admin: `POST /:loadId/manual-assign` • `POST /:loadId/override-radius` • `GET /active`

### Module 6: GPS (`/api/v1/gps`)
`POST /update` • `GET /drivers/live` (Admin) • `GET /loads/:loadId/driver-location` (Owner)
`GET /drivers/:driverId/history` (Admin)

### Module 7: Trips (`/api/v1/trips`)
`PATCH /:loadId/pickup` • `POST /:loadId/pod` • `PATCH /:loadId/deliver` • `GET /:loadId`

### Module 8: Notifications (`/api/v1/notifications`)
`GET /` • `PATCH /:id/read` • `PATCH /read-all` • `DELETE /:id` • `PATCH /preferences`

### Module 9: Vehicles (`/api/v1/vehicles`)
`POST /` • `GET /` • `PATCH /:id` • `GET /all` (Admin)

### Module 10: Admin (`/api/v1/admin`)
`GET /dashboard/stats` • `GET /audit-logs` • `GET /disputes` • `POST /disputes/:id/resolve`
`GET /config` • `PATCH /config` • `GET /users`

### Module 11: Analytics (`/api/v1/analytics`)
`GET /loads` • `GET /dispatch` • `GET /drivers` • `GET /revenue` • `GET /geography`

---

## Task 7: PRDE Architecture

### 7.1 PRDE Component Architecture

```
Load Posted
    │
    ▼
PRDE Dispatcher (Orchestrator)
    │
    ▼
Queue Manager (BullMQ)
    │
    ▼
Dispatch Cycle Job {loadId, radius, cycle}
    │
    ├── Geo Query Engine (PostGIS ST_DWithin)
    │       └── Driver Pool Builder (AVAILABLE + ACTIVE KYC + not deprioritised)
    │
    ├── Notification Manager
    │       └── FCM batch push to all eligible drivers simultaneously
    │
    └── Timer Job (BullMQ delayed, 10 min)
            └── Timer Handler:
                    ├── Load still DISPATCHING? → expand radius, new cycle
                    └── Max radius reached? → expire load, notify owner

Driver Accepts:
    │
    ▼
Acceptance Lock Manager
    ├── Layer 1: Redis SETNX (fast, network-level)
    └── Layer 2: PostgreSQL SELECT FOR UPDATE (durable)
            │
            └── First commit wins → Assignment Service:
                    ├── Set load ASSIGNED
                    ├── Cancel pending notifications
                    ├── Notify owner (FCM)
                    └── Log PRDE analytics
```

### 7.2 PRDE Job Payload

```
DispatchJob {
  loadId, radius, cycle, maxRadius, cycleDuration,
  previousDriversNotified: UUID[],   // Prevents re-notification on radius expand
  createdAt
}
```

### 7.3 Acceptance Lock (Two-Layer)

- **Layer 1 — Redis SETNX**: Key `dispatch:lock:{loadId}`, TTL 30s — fast rejection
- **Layer 2 — PostgreSQL Row Lock**: `SELECT FOR UPDATE WHERE status='DISPATCHING'` — durable guarantee

### 7.4 Failure Recovery

| Failure | Detection | Recovery |
|---------|-----------|---------|
| Worker crash mid-cycle | BullMQ `failed` state | Retry (3x, exponential backoff) |
| Redis unavailable | Health check | PRDE pauses, admin alerted |
| Timer job lost | Reconciliation cron every 5 min | Re-enqueue DISPATCHING loads with no active timer |
| FCM failure | Receipt tracking | Retry 3x, then SMS fallback |

### 7.5 PRDE Analytics Events

```
PRDE_CYCLE_STARTED → PRDE_DRIVERS_QUERIED → PRDE_NOTIFICATIONS_SENT
→ PRDE_TIMER_STARTED → [PRDE_RADIUS_EXPANDED | PRDE_LOAD_ASSIGNED | PRDE_LOAD_EXPIRED]
```

---

## Task 8: GPS Architecture

### 8.1 GPS Update Pipeline

```
Driver device → GPS reading
  → Client filter: accuracy < 50m, movement > 20m, batch max 60s
  → POST /gps/update {lat, lng, accuracy, bearing, speed, timestamp, batteryLevel}
  → Server validation (accuracy + timestamp freshness)
  → Redis write: driver:{id}:location (TTL 5 min)
  → BullMQ async persist job
  → If load ASSIGNED: SSE/WebSocket push to owner app
  → Async: INSERT driver_locations (PostGIS, date-partitioned)
```

### 8.2 Update Frequency Strategy

| State | Frequency | Rationale |
|-------|-----------|-----------|
| AVAILABLE, stationary | Every 5 min | Battery conservation |
| AVAILABLE, moving | Every 2 min | PRDE proximity accuracy |
| ASSIGNED (to pickup) | Every 60 sec | Owner awareness |
| IN_TRANSIT | Every 30 sec | Real-time tracking |
| Approaching delivery < 500m | Every 15 sec | Arrival accuracy |

### 8.3 Nearest Driver PostGIS Query

```sql
SELECT d.id, ST_Distance(geography(ST_MakePoint(dl.lng, dl.lat)),
         geography(ST_MakePoint($originLng, $originLat))) AS distance_meters
FROM drivers d
INNER JOIN driver_current_locations dl ON d.id = dl.driver_id
WHERE d.status = 'ACTIVE' AND d.availability = 'AVAILABLE'
  AND d.kyc_status = 'APPROVED' AND d.deprioritised_until < NOW()
  AND ST_DWithin(
    geography(ST_MakePoint(dl.lng, dl.lat)),
    geography(ST_MakePoint($originLng, $originLat)),
    $radiusMeters
  )
ORDER BY distance_meters ASC;
```

### 8.4 GPS Quality Control

| Issue | Detection | Handling |
|-------|-----------|---------|
| Low accuracy > 50m | `accuracy` field | Discard, use last valid |
| GPS jump > 500 km/h | Speed calculation | Discard as outlier |
| Stale timestamp > 2 min | Timestamp check | Reject with 422 |
| Driver offline > 5 min | Redis TTL expiry | Alert owner: "Tracking interrupted" |

### 8.5 Battery Optimisation
- Adaptive frequency: reduce to 5-min when battery < 20%
- Movement detection: skip upload if stationary (accelerometer)
- Batch uploads: accumulate client-side, single API call
- Background location: platform-specific (Geolocator on Flutter)

---

## Task 9: Security Architecture

### 9.1 JWT (RS256)

```
Private Key (4096-bit RSA) → Signs Access Token (15 min expiry)
Public Key → Verifies token (distributable to all services)
Refresh Token → 64-byte random, stored as SHA-256 hash in DB, 7 days, rotated on use
```

### 9.2 Rate Limiting

| Endpoint | Limit | Window |
|----------|-------|--------|
| OTP send | 3 requests | Per phone/hour |
| Authentication | 10 requests | Per IP/min |
| GPS updates | 120 requests | Per driver/min |
| Load posting | 20 requests | Per owner/hour |
| General API | 100 requests | Per user/min |

### 9.3 Input Validation & Security

- Zod schemas for all request bodies
- Prisma parameterised queries (no SQL injection possible)
- MIME type + size validation for uploads
- Coordinates validated: lat ∈ [-90,90], lng ∈ [-180,180]
- OWASP Top 10 mitigations via Helmet.js + Zod + Prisma

### 9.4 Audit Log

Every sensitive event writes:
```
{ actorId, actorRole, action, resourceType, resourceId,
  previousState(JSON), newState(JSON), ipAddress(hashed),
  userAgent, correlationId, createdAt }
```

### 9.5 Secure File Upload

```
Upload → Multer → Validate MIME + size
  → Generate unique S3 key: uploads/{userId}/{type}/{uuid}.{ext}
  → Store in private S3 bucket
  → Store S3 key in DB (never public URL)
  → Access via pre-signed URL (15 min expiry, on-demand)
```

---

## Task 10: Sequence Diagrams

### 10.1 Driver Registration Flow

```
Driver App → POST /auth/send-otp → Generate + store OTP → OTP sent
Driver App → POST /auth/verify-otp → Validate OTP → CREATE user (PENDING_KYC) → Tokens issued
Driver App → POST /drivers/kyc → Validate files → Upload to S3 → Store KYC record → 201
Admin → GET /drivers?kyc_status=PENDING_REVIEW → Review documents
Admin → PATCH /drivers/:id/kyc/approve → Update driver ACTIVE → Audit log → FCM to driver
```

### 10.2 Owner Registration Flow

```
Owner App → POST /auth/send-otp → OTP sent
Owner App → POST /auth/verify-otp → CREATE user (PENDING_VERIFICATION) → Tokens
Owner App → PATCH /owners/profile {businessName, address} → Profile updated
Admin → PATCH /owners/:id/verify → VERIFIED → FCM notification
```

### 10.3 Load Posting Flow

```
Owner App → POST /loads {pickup, delivery, type, weight, price, time}
API → Nominatim: geocode pickup → {lat, lng}
API → Nominatim: geocode delivery → {lat, lng}
API → INSERT load (status=POSTED, origin_geom, dest_geom)
API → PRDE.TriggerDispatch(loadId)
PRDE → BullMQ: Enqueue DispatchJob {loadId, radius=10, cycle=1}
PRDE → UPDATE load (status=DISPATCHING)
API → Owner FCM: "Load posted. Finding drivers within 10 KM..."
```

### 10.4 Radius Dispatch (PRDE Execution)

```
BullMQ → Dispatch Worker: Process {loadId, radius=10, cycle=1}
Worker → PostGIS: ST_DWithin (radius=10000m, status=AVAILABLE) → [driver1, driver2, driver3]
Worker → Redis: SET dispatching:notified:{loadId} [d1,d2,d3]
Worker → FCM: batchSend([d1,d2,d3], load_payload) → "New load available!"
Worker → BullMQ: Enqueue TimerJob {loadId} with 10 min delay
Worker → DB: INSERT dispatch_cycle_log

[10 minutes pass, no acceptance]

BullMQ → Timer Handler: Load still DISPATCHING?
  YES → BullMQ: Enqueue {loadId, radius=20, cycle=2}

Worker → PostGIS: radius=20000m EXCLUDING prev notified → [driver4, driver5]
Worker → FCM: batchSend([d4,d5]) → new notifications
```

### 10.5 Driver Acceptance Flow

```
Driver App → POST /dispatch/:loadId/accept
API → Redis: SETNX dispatch:lock:{loadId} {driverId} EX 30
  [Lock acquired]:
    DB → SELECT load FOR UPDATE WHERE status='DISPATCHING'
    DB → UPDATE load SET status='ASSIGNED', driver_id=driverId
    DB → UPDATE driver SET availability='UNAVAILABLE'
    FCM → Owner: "Driver [name] accepted your load!"
    DB → Mark pending dispatch notifications as CANCELLED
    Redis → DEL dispatch:lock:{loadId}
    Response → Driver: 200 {load details}
  [Lock not acquired]:
    Response → Driver: 409 "Load already assigned"
```

### 10.6 Trip Completion Flow

```
Driver App → PATCH /trips/:loadId/pickup
  → UPDATE load SET status='IN_TRANSIT'
  → FCM Owner: "Driver has picked up your load"
  → GPS tracking starts (every 30s)

Driver App → POST /trips/:loadId/pod (photos[])
  → Validate 1-5 images, JPEG/PNG, max 5MB
  → Upload to S3
  → INSERT pod_submissions
  → UPDATE load SET status='DELIVERED'
  → FCM Owner: "Delivery completed. Tap to confirm."

Owner App → PATCH /loads/:loadId/confirm-delivery
  → UPDATE load SET status='COMPLETED'
  → UPDATE driver SET availability='AVAILABLE', total_trips++
  → INSERT invoice record
  → FCM to both: rate each other (48h window)
```

---

## Task 11: Scalability Strategy

### Tier 1 — 100 Users (Alpha)
- Single VPS (4 vCPU, 8 GB RAM, ~$40–80/month)
- 1 Node.js process (PM2), 1 PostgreSQL, 1 Redis (inline processing)

### Tier 2 — 1,000 Users (Launch)
- 2 API servers behind NGINX, 1 Primary + 1 Read Replica
- BullMQ workers as separate processes, AWS S3 for storage

### Tier 3 — 10,000 Users (Growth)
- 4–6 API servers (K8s HPA), PgBouncer, Redis Cluster
- Separate worker pods per queue, PostGIS GIST indexes, CDN

### Tier 4 — 100,000 Users (Scale)
- 20+ API pods (KEDA queue-depth scaling)
- PRDE extracted as independent microservice
- TimescaleDB for GPS time-series, Elasticsearch for analytics
- Multi-region deployment (Mumbai + Singapore)

### Scaling Readiness by Design

| Design Decision | Enables Scale |
|----------------|--------------|
| Stateless API servers | Horizontal scaling, no session affinity |
| BullMQ queue-based PRDE | Scale workers independently from API |
| Repository pattern | Swap DB without touching business logic |
| PostGIS GIST indexes | O(log n) spatial queries at any driver count |
| Redis-first GPS cache | Millions of reads without hitting PostgreSQL |
| Modular monolith | Extract any service to microservice when needed |

---

## Architecture Decision Records

### ADR-001: Modular Monolith over Microservices (MVP)
**Decision**: Build as modular monolith with clean boundaries mirroring microservice design.
**Rationale**: Faster delivery; clear extraction path to microservices at Tier 3+.

### ADR-002: BullMQ + Redis for PRDE Job Queue
**Decision**: BullMQ for all async job processing (delayed jobs, retries, concurrency control).
**Rationale**: Strong ecosystem, native delayed jobs, Redis-backed durability.

### ADR-003: PostGIS for Geospatial Queries
**Decision**: PostgreSQL + PostGIS with GIST spatial indexes for all radius queries.
**Rationale**: Sub-10ms radius queries; no external geo service dependency.

### ADR-004: RS256 over HS256 for JWT
**Decision**: Asymmetric signing — private key signs, public key verifies.
**Rationale**: Any future microservice can verify tokens with public key alone.

### ADR-005: Flutter for Both Mobile Apps
**Decision**: Single Flutter codebase with shared core, separate feature modules.
**Rationale**: ~70% code sharing; single team; consistent UI.

### ADR-006: OpenStreetMap over Google Maps
**Decision**: OSM + flutter_map + Nominatim + OSRM.
**Rationale**: Zero per-request costs; self-hostable; no vendor lock-in.

### ADR-007: Prisma ORM
**Decision**: Prisma for all database access; `$queryRaw` for PostGIS-specific queries.
**Rationale**: Type-safe, auto-generated types, migration management.

### ADR-008: JWT Refresh Token Rotation
**Decision**: Rotate refresh token on every use; store only SHA-256 hash in DB.
**Rationale**: Stolen tokens become invalid after first use; detect reuse attacks.

---

## Deployment Readiness Checklist

### Environment & Configuration
- [ ] All secrets in environment variables
- [ ] `.env.example` documents every variable
- [ ] Separate configs: development, staging, production
- [ ] Database uses connection pooling URL

### Security
- [ ] TLS 1.3 enforced (HTTP → HTTPS redirect)
- [ ] JWT private key is 4096-bit RSA in secrets manager
- [ ] CORS whitelist configured (no wildcard in production)
- [ ] Rate limiting on all public endpoints
- [ ] Security headers: Helmet.js (CSP, HSTS, X-Frame-Options)
- [ ] Admin accounts have 2FA enabled
- [ ] Penetration test completed before launch

### Database
- [ ] All migrations applied and tested
- [ ] PostGIS extension installed
- [ ] GIST spatial indexes on all geo columns
- [ ] Read replica connected and tested
- [ ] Automated backup (6-hour interval, 30-day retention)
- [ ] Connection pool limits configured

### Performance
- [ ] API response time benchmarked (< 200ms p95)
- [ ] PRDE cycle benchmarked (< 5 seconds)
- [ ] Load test: 1,000 concurrent users
- [ ] Redis cache hit rate verified
- [ ] N+1 queries eliminated

### Monitoring & Observability
- [ ] Structured JSON logging (Winston)
- [ ] Log aggregation pipeline (CloudWatch / Loki)
- [ ] Prometheus metrics endpoint `/metrics` active
- [ ] Grafana dashboards: API latency, error rate, PRDE health
- [ ] Health check `GET /health` active
- [ ] Uptime monitor + PagerDuty alerts
- [ ] PRDE failure alerts configured

### CI/CD
- [ ] GitHub Actions CI: lint → test → build on every PR
- [ ] GitHub Actions CD: deploy on merge to `main`
- [ ] Branch protection on `main` and `staging`
- [ ] Zero-downtime deployment (rolling update)
- [ ] Rollback procedure documented

### Mobile Apps
- [ ] iOS and Android tested on real devices
- [ ] Background GPS permission handled
- [ ] App works on 2G/3G
- [ ] Offline state handled gracefully
- [ ] FCM token refresh implemented

### Documentation
- [ ] OpenAPI 3.0 spec complete
- [ ] README updated with setup instructions
- [ ] Architecture diagrams committed to docs/
- [ ] Runbook documented
- [ ] Incident response playbook documented

---

*RDA-ARCH-2026-001 v1.0.0 | Phase 1 Architecture Complete*
*Next: Phase 2 — Database Schema Design & Prisma Setup*
