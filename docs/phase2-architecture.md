# RDA – Request Driver Application
## Phase 2 — Enterprise System Architecture Blueprint
### Document ID: RDA-ARCH-2026-002 | Version: 1.0.0 | August 2026
### Classification: Internal — Confidential

---

> **This document supersedes RDA-ARCH-2026-001 and is the canonical architecture blueprint for all RDA development phases. All engineering decisions must trace back to this document.**

---

## Table of Contents

1. [High-Level Architecture (HLD)](#task-1-high-level-architecture)
2. [Low-Level Architecture (LLD)](#task-2-low-level-architecture)
3. [Module Architecture (18 Modules)](#task-3-module-architecture)
4. [Complete Project Folder Structure](#task-4-project-folder-structure)
5. [Coding Standards](#task-5-coding-standards)
6. [Progressive Radius Dispatch Engine](#task-6-prde-architecture)
7. [GPS Architecture](#task-7-gps-architecture)
8. [Security Architecture](#task-8-security-architecture)
9. [Sequence Diagrams](#task-9-sequence-diagrams)
10. [Scalability Strategy](#task-10-scalability-strategy)
11. [Architecture Decision Records](#architecture-decision-records)
12. [Deployment Readiness Checklist](#deployment-readiness-checklist)

---

## Task 1: High-Level Architecture

### 1.1 System Overview

RDA is a **distributed, event-driven, modular monolith** — architected with clean service boundaries enabling seamless extraction to microservices at scale. Every architectural decision is made to support: **startup velocity now, enterprise scale later**.

### 1.2 HLD Diagram

```
╔══════════════════════════════════════════════════════════════════════════════╗
║                          CLIENT TIER                                         ║
║                                                                              ║
║   ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────┐    ║
║   │  📱 Driver App   │  │  📱 Owner App   │  │  🖥 Admin Dashboard     │    ║
║   │   Flutter        │  │   Flutter        │  │   React 18 + Vite       │    ║
║   │  Android / iOS   │  │  Android / iOS   │  │   Web Browser           │    ║
║   └────────┬─────────┘  └────────┬─────────┘  └────────────┬────────────┘    ║
╚════════════│════════════════════│════════════════════════════│═══════════════╝
             │                    │                            │
             └────────────────────┴────────────────────────────┘
                                         │ HTTPS / TLS 1.3
╔════════════════════════════════════════▼═══════════════════════════════════════╗
║                        GATEWAY & LOAD BALANCING TIER                           ║
║                                                                                ║
║   ┌──────────────────────────────────────────────────────────────────────┐     ║
║   │                    NGINX Reverse Proxy                               │     ║
║   │   • SSL Termination (TLS 1.3)    • Rate Limiting (per-IP)           │     ║
║   │   • HTTP → HTTPS Redirect        • Load Balancing (Round Robin)     │     ║
║   │   • Security Headers (HSTS, CSP) • Health Check Routing             │     ║
║   └──────────────────────────────────────────────────────────────────────┘     ║
╚══════════════════════════════════════════╤═════════════════════════════════════╝
                                           │
╔══════════════════════════════════════════▼═════════════════════════════════════╗
║                        APPLICATION TIER (Stateless)                            ║
║                                                                                ║
║   ┌────────────────┐  ┌────────────────┐  ┌────────────────┐                  ║
║   │  API Server 1  │  │  API Server 2  │  │  API Server N  │  (Horizontally   ║
║   │  Node.js+Exp   │  │  Node.js+Exp   │  │  Node.js+Exp   │   Scalable)      ║
║   └───────┬────────┘  └───────┬────────┘  └───────┬────────┘                  ║
║           └───────────────────┴───────────────────┘                           ║
║                               │                                                ║
║   ┌───────────────────────────▼──────────────────────────────────────────┐    ║
║   │                    CORE SERVICE MODULES                               │    ║
║   │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │    ║
║   │  │  Auth    │ │  Driver  │ │  Load    │ │  PRDE    │ │  GPS     │  │    ║
║   │  │ Service  │ │ Service  │ │ Service  │ │ Engine   │ │ Service  │  │    ║
║   │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘  │    ║
║   │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │    ║
║   │  │ Notif.   │ │  Trip    │ │ Payment  │ │ Rating   │ │ Analytics│  │    ║
║   │  │ Service  │ │ Service  │ │ Service  │ │ Service  │ │ Service  │  │    ║
║   │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘  │    ║
║   │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐  │    ║
║   │  │ Document │ │  Admin   │ │  Report  │ │ Setting  │ │ AuditLog │  │    ║
║   │  │ Service  │ │ Service  │ │ Service  │ │ Service  │ │ Service  │  │    ║
║   │  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘  │    ║
║   └──────────────────────────────────────────────────────────────────────┘    ║
╚══════════════════════════════════════════╤═════════════════════════════════════╝
                                           │
╔══════════════════════════════════════════▼═════════════════════════════════════╗
║                     ASYNC PROCESSING TIER                                      ║
║                                                                                ║
║   ┌─────────────────────────────────────────────────────────────────────┐      ║
║   │                   BullMQ Job Queues (Redis-backed)                  │      ║
║   │  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐             │      ║
║   │  │ Dispatch Queue│ │ Notif. Queue  │ │  GPS Queue    │             │      ║
║   │  │  (PRDE jobs)  │ │ (FCM/SMS jobs)│ │(persist jobs) │             │      ║
║   │  └───────────────┘ └───────────────┘ └───────────────┘             │      ║
║   │  ┌───────────────┐ ┌───────────────┐                                │      ║
║   │  │Analytics Queue│ │  Email Queue  │                                │      ║
║   │  └───────────────┘ └───────────────┘                                │      ║
║   └─────────────────────────────────────────────────────────────────────┘      ║
╚══════════════════════════════════════════╤═════════════════════════════════════╝
                                           │
╔══════════════════════════════════════════▼═════════════════════════════════════╗
║                         DATA TIER                                              ║
║                                                                                ║
║   ┌─────────────────────────────────────────────────────────────────────┐      ║
║   │  Redis Cluster                                                       │      ║
║   │  • Driver location cache (hot data, TTL 5 min)                      │      ║
║   │  • Dispatch locks (SETNX, TTL 30s)                                  │      ║
║   │  • Rate limit counters   • Session/token cache                      │      ║
║   │  • BullMQ job storage    • OTP cache                                │      ║
║   └─────────────────────────────────────────────────────────────────────┘      ║
║   ┌───────────────────────────┐  ┌──────────────┐  ┌──────────────────┐       ║
║   │  PostgreSQL PRIMARY        │  │  PG Replica1  │  │  PG Replica2     │      ║
║   │  + PostGIS                 │  │  Analytics    │  │  API Reads       │      ║
║   │  (All writes)              │  │  (Read-only)  │  │  (Read-only)     │      ║
║   └───────────────────────────┘  └──────────────┘  └──────────────────┘       ║
╚══════════════════════════════════════════╤═════════════════════════════════════╝
                                           │
╔══════════════════════════════════════════▼═════════════════════════════════════╗
║                    EXTERNAL SERVICES TIER                                      ║
║                                                                                ║
║  ┌──────────────┐ ┌──────────────┐ ┌────────────────┐ ┌──────────────────┐   ║
║  │  Firebase    │ │  AWS S3/GCS  │ │  OpenStreetMap │ │  SMS Gateway     │   ║
║  │  (FCM Push)  │ │ (File Store) │ │  + Nominatim   │ │  Twilio/Fast2SMS │   ║
║  └──────────────┘ └──────────────┘ └────────────────┘ └──────────────────┘   ║
╚════════════════════════════════════════════════════════════════════════════════╝

╔════════════════════════════════════════════════════════════════════════════════╗
║                    OBSERVABILITY TIER                                          ║
║  ┌─────────────────┐ ┌───────────────────┐ ┌──────────────────────────────┐  ║
║  │  Winston Logs   │ │  Prometheus        │ │  OpenTelemetry               │  ║
║  │  → Loki/        │ │  + Grafana         │ │  (Distributed Tracing)       │  ║
║  │  CloudWatch     │ │  (Metrics)         │ │  + PagerDuty Alerts          │  ║
║  └─────────────────┘ └───────────────────┘ └──────────────────────────────┘  ║
╚════════════════════════════════════════════════════════════════════════════════╝
```

### 1.3 Component Responsibility Table

| Component | Technology | Core Responsibility |
|-----------|-----------|---------------------|
| Driver App | Flutter 3+ | GPS, load acceptance, POD, real-time tracking |
| Owner App | Flutter 3+ | Load posting, driver tracking, delivery confirmation |
| Admin Dashboard | React 18 + Vite | Platform governance, dispatch monitoring, analytics |
| NGINX | NGINX 1.25+ | SSL termination, rate limiting, load balancing |
| API Servers | Node.js 20 LTS + Express 4 | All business logic and REST API serving |
| PRDE Engine | Node.js + BullMQ | Progressive radius dispatch scheduling |
| GPS Service | PostGIS + Redis | Location ingestion, storage, geospatial queries |
| Notification Service | FCM + BullMQ | Push delivery, receipt tracking, retry |
| Auth Service | JWT RS256 | Token issuance, refresh, revocation, RBAC |
| PostgreSQL Primary | PostgreSQL 16 + PostGIS | All transactional writes |
| PostgreSQL Replicas | PostgreSQL 16 | Read-heavy API + analytics queries |
| Redis Cluster | Redis 7 | Cache, locks, rate limits, job queue, sessions |
| Object Storage | AWS S3 / GCS | KYC documents, POD images, profile photos |
| Firebase FCM | Google Firebase | Push notifications (Android + iOS) |
| OpenStreetMap | OSM + Nominatim + OSRM | Maps, geocoding, routing (zero cost) |

---

## Task 2: Low-Level Architecture

### 2.1 Complete Request Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  STEP 1: Client                                                              │
│  Flutter App / React Dashboard sends HTTPS request                          │
│  Headers: Authorization: Bearer <JWT>, Content-Type: application/json       │
└───────────────────────────────────────┬─────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼─────────────────────────────────────┐
│  STEP 2: NGINX Gateway                                                       │
│  • SSL termination (decrypts HTTPS → HTTP internally)                       │
│  • Checks Redis rate limit counter for source IP                            │
│  • Routes to least-loaded API server instance                               │
│  • Injects X-Request-ID header (correlation ID)                             │
└───────────────────────────────────────┬─────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼─────────────────────────────────────┐
│  STEP 3: Express Middleware Pipeline (executed in this order)                │
│                                                                              │
│  [1] requestLogger    → Log: method, path, IP, user-agent, correlationId    │
│  [2] authenticate     → Verify JWT signature (RS256), extract user payload  │
│  [3] authorise(roles) → RBAC check: reject 403 if role not in allowed set   │
│  [4] validateBody     → Zod schema validation: 422 if invalid               │
│  [5] rateLimiter      → Per-user Redis sliding window check                 │
└───────────────────────────────────────┬─────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼─────────────────────────────────────┐
│  STEP 4: Router Layer                                                        │
│  Express router matches path + HTTP verb to controller method               │
│  Example: POST /api/v1/loads → loadController.create                        │
└───────────────────────────────────────┬─────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼─────────────────────────────────────┐
│  STEP 5: Controller Layer                                                    │
│  • Extract: req.body, req.params, req.query, req.user                       │
│  • Call the appropriate service method                                      │
│  • Set HTTP status code                                                     │
│  • Return standardised JSON envelope                                        │
│  Rule: ≤ 20 lines per controller method                                     │
└───────────────────────────────────────┬─────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼─────────────────────────────────────┐
│  STEP 6: Service Layer                                                       │
│  • Enforce business rules and domain logic                                  │
│  • Coordinate multiple repositories                                         │
│  • Manage database transactions                                             │
│  • Emit domain events (triggers queue jobs)                                 │
│  • Does NOT touch Prisma directly or format HTTP responses                  │
└───────────────────────────────────────┬─────────────────────────────────────┘
                                        │
                           ┌────────────┴────────────┐
                           │                         │
┌──────────────────────────▼──────────┐  ┌───────────▼─────────────────────┐
│  STEP 7a: Repository Layer           │  │  STEP 7b: Cache Layer            │
│  • All Prisma ORM queries            │  │  • Redis GET for hot data        │
│  • PostGIS geospatial queries        │  │  • Write-through on cache miss   │
│  • Returns domain model objects      │  │  • TTL-based invalidation        │
└──────────────────────────┬──────────┘  └───────────┬─────────────────────┘
                           │                          │
┌──────────────────────────▼──────────────────────────▼─────────────────────┐
│  STEP 8: Database Layer                                                     │
│  • PostgreSQL Primary: all INSERT / UPDATE / DELETE                        │
│  • PostgreSQL Replica 2: API read queries (SELECT)                         │
│  • PostgreSQL Replica 1: analytics / reporting queries                     │
│  • Redis: hot path reads (driver location, token cache)                    │
└─────────────────────────────────────────────────────────────────────────────┘
                                        │
┌───────────────────────────────────────▼─────────────────────────────────────┐
│  STEP 9: Response                                                            │
│  Controller builds JSON envelope → NGINX → Client                           │
│  Success: { success: true, data: {}, message: "", meta: {} }               │
│  Error:   { success: false, error: { code, message, details } }            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Authentication Flow (Detailed)

```
OTP LOGIN FLOW:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Client → POST /auth/send-otp { phone }
  Server: Generate 6-digit OTP
  Server: Store SHA-256(OTP) in Redis with TTL=300s, key=otp:{phone}
  Server: Send OTP via SMS gateway
  Response: 200 { message: "OTP sent" }

Client → POST /auth/verify-otp { phone, otp }
  Server: Hash incoming OTP → compare with Redis stored hash
  Server: If mismatch → 401, increment fail counter
  Server: If fail counter ≥ 5 → lock phone for 30 min
  Server: If match → lookup user in DB
  Server: If user.status ≠ ACTIVE → 403 { code: "ACCOUNT_SUSPENDED" }
  Server: Issue Access Token (JWT, RS256, 15-min expiry)
           Payload: { sub: userId, role, iat, exp, jti }
  Server: Issue Refresh Token (64-byte crypto random hex)
           Store SHA-256(refreshToken) in DB.refresh_tokens table
           with expiry = NOW() + 7 days
  Response: 201 { access_token, refresh_token, user: { id, name, role } }

TOKEN REFRESH FLOW:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Client → POST /auth/refresh { refresh_token }
  Server: Hash incoming refresh token
  Server: Lookup hash in DB → check: exists, not revoked, not expired
  Server: If invalid → 401 { code: "TOKEN_INVALID" }
  Server: Issue new Access Token
  Server: Rotate: revoke old refresh token, issue new refresh token
  Response: 200 { access_token, refresh_token }

LOGOUT FLOW:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Client → POST /auth/logout { refresh_token }
  Server: Hash refresh token → mark as revoked=true in DB
  Response: 200 { message: "Logged out" }

POST /auth/logout-all
  Server: Mark ALL refresh tokens for userId as revoked=true
  Response: 200 { message: "All sessions terminated" }
```

### 2.3 Layer Responsibility Matrix

| Layer | Input | Output | Cannot Do |
|-------|-------|--------|-----------|
| Route | HTTP verb + path | Route to controller | Logic, DB |
| Middleware | Raw request | Validated + authenticated request | Business logic |
| Controller | HTTP request context | HTTP response | DB queries, business rules |
| Service | Domain inputs | Domain results | HTTP concerns, raw Prisma |
| Repository | Query parameters | Domain objects | Business logic, HTTP |
| Database | SQL via Prisma | Result sets | Application logic |

---

## Task 3: Module Architecture

### Overview — 18 Core Modules

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        RDA MODULE MAP                                        │
│                                                                              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐   │
│  │ M01: Auth   │  │ M02: Users  │  │ M03: Drivers│  │ M04: Owners     │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────┘   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐   │
│  │ M05:Vehicles│  │ M06: Loads  │  │ M07: PRDE   │  │ M08: GPS        │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────┘   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐   │
│  │ M09: Trips  │  │ M10: Notifs │  │ M11:Payments│  │ M12: Ratings    │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────┘   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐   │
│  │ M13: Docs   │  │ M14: Admin  │  │ M15:Analytics│  │ M16: Reports   │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────────┘   │
│  ┌─────────────┐  ┌─────────────────────────────────────────────────────┐  │
│  │ M17:Settings│  │ M18: Audit Logs                                      │  │
│  └─────────────┘  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

### M01 — Authentication Module

**Purpose**: Manages all identity, session, and access-control concerns.

**Responsibilities**:
- OTP generation, delivery, and verification
- JWT access token issuance (RS256) and validation
- Refresh token lifecycle (issue, rotate, revoke)
- Account lockout after repeated failed attempts
- Multi-device session management (logout-all)

**Key Endpoints**: `/auth/send-otp` • `/auth/verify-otp` • `/auth/refresh` • `/auth/logout` • `/auth/me`

**Dependencies**: Redis (OTP + rate limit), PostgreSQL (refresh_tokens table), SMS Gateway

---

### M02 — Users Module

**Purpose**: Manages the shared user identity across all roles.

**Responsibilities**:
- Base user account creation and management
- Role assignment (DRIVER, LOAD_OWNER, ADMIN, SUPER_ADMIN)
- Account status lifecycle (PENDING_VERIFICATION → ACTIVE → SUSPENDED → DELETED)
- Profile data common to all roles (name, phone, email, photo)
- Soft deletion with data retention for compliance

**Key Endpoints**: `/users/profile` • `/users/:id` (admin)

**Dependencies**: PostgreSQL (users table), S3 (profile photos)

---

### M03 — Drivers Module

**Purpose**: Full lifecycle management for truck driver accounts.

**Responsibilities**:
- Driver-specific profile (vehicle type, licence number, experience)
- KYC workflow: document submission, admin review, approval/rejection
- Availability toggle (AVAILABLE / UNAVAILABLE)
- Driver status machine (PENDING_KYC → ACTIVE → INACTIVE → SUSPENDED)
- Deprioritisation engine (3 rejections in 24h → 2h cooldown)
- Performance metrics tracking (trips completed, rating, cancellation rate)

**Key Endpoints**: `/drivers/register` • `/drivers/kyc` • `/drivers/availability` • `/drivers/profile` • `/drivers/earnings` • (Admin) `/drivers/:id/kyc/approve`

**Dependencies**: PostgreSQL, S3 (KYC documents), M01 Auth, M08 GPS

---

### M04 — Owners Module

**Purpose**: Load owner and freight broker account management.

**Responsibilities**:
- Business profile (company name, GST, address book)
- Account verification workflow (admin-reviewed)
- Broker sub-role support with commission tracking
- Owner dashboard statistics (loads posted, active, completed, cancellation rate)
- Multiple pickup/delivery address book management

**Key Endpoints**: `/owners/register` • `/owners/profile` • `/owners/dashboard` • (Admin) `/owners/:id/verify`

**Dependencies**: PostgreSQL, M01 Auth

---

### M05 — Vehicles Module

**Purpose**: Vehicle registration and management for drivers.

**Responsibilities**:
- Vehicle record (make, model, registration number, type, capacity)
- Document association (RC book, insurance, fitness certificate)
- Vehicle type classification (mini-truck, medium, heavy, container)
- Primary vehicle designation per driver
- Vehicle availability status

**Key Endpoints**: `/vehicles` (CRUD) • `/vehicles/all` (Admin)

**Dependencies**: PostgreSQL, S3 (vehicle documents), M03 Drivers

---

### M06 — Loads Module

**Purpose**: Complete load lifecycle management from posting to completion.

**Responsibilities**:
- Load creation with geocoding (Nominatim)
- Load status machine management:
  `DRAFT → POSTED → DISPATCHING → ASSIGNED → IN_TRANSIT → DELIVERED → COMPLETED`
  `DISPATCHING → EXPIRED`
  `POSTED / ASSIGNED → CANCELLED`
- Pre-dispatch edit capability
- Duplicate load detection (same origin+destination+time within 30 min)
- Load detail visibility control (per role)
- Owner delivery confirmation with auto-confirm after 24h

**Key Endpoints**: `POST /loads` • `GET /loads` • `GET /loads/:id` • `PATCH /loads/:id` • `DELETE /loads/:id` • `PATCH /loads/:id/confirm-delivery`

**Dependencies**: PostgreSQL, Nominatim (geocoding), M07 PRDE, M08 GPS, M16 Reports

---

### M07 — Dispatch Engine Module (PRDE)

**Purpose**: The core intelligence engine — automated progressive radius driver matching.

**Responsibilities**:
- PRDE cycle orchestration (radius expansion on timer expiry)
- Geospatial driver pool query (PostGIS ST_DWithin)
- Parallel notification dispatch to all eligible drivers
- 10-minute countdown timer management (BullMQ delayed jobs)
- Race-condition-safe acceptance locking (Redis SETNX + DB row lock)
- Admin manual override support
- Reconciliation cron for orphaned dispatch jobs
- Cycle analytics logging

**Key Endpoints**: `POST /dispatch/:loadId/accept` • `POST /dispatch/:loadId/reject` • `GET /dispatch/:loadId/status` • `POST /dispatch/:loadId/manual-assign` (Admin)

**Dependencies**: BullMQ, Redis, PostgreSQL + PostGIS, M10 Notifications, M08 GPS

---

### M08 — GPS Module

**Purpose**: Real-time driver location collection, storage, and broadcast.

**Responsibilities**:
- High-frequency location update ingestion (30–300 second intervals)
- Redis hot cache for instant driver position lookups
- Async persistence to PostgreSQL (date-partitioned table)
- Driver online/offline status derived from last-seen heartbeat
- Live location broadcast to owner during active trip (SSE / WebSocket)
- Historical GPS trajectory storage for dispute resolution
- Geospatial analytics (route distance, duration)

**Key Endpoints**: `POST /gps/update` • `GET /gps/drivers/live` (Admin) • `GET /gps/loads/:loadId/driver-location` (Owner) • `GET /gps/drivers/:id/history` (Admin)

**Dependencies**: Redis, PostgreSQL + PostGIS, BullMQ (persist queue)

---

### M09 — Trips Module

**Purpose**: Active trip event management (pickup confirmation to delivery).

**Responsibilities**:
- Pickup confirmation (driver marks load collected)
- Delivery event management
- Proof of Delivery (POD) photo submission and validation
- Trip status updates with timestamp recording
- Trip trajectory assembly from GPS history
- Auto-prompt for delivery if driver stationary at destination

**Key Endpoints**: `PATCH /trips/:loadId/pickup` • `POST /trips/:loadId/pod` • `PATCH /trips/:loadId/deliver` • `GET /trips/:loadId`

**Dependencies**: PostgreSQL, S3 (POD images), M08 GPS, M06 Loads, M12 Ratings

---

### M10 — Notifications Module

**Purpose**: Platform-wide push and in-app notification delivery.

**Responsibilities**:
- FCM push notification dispatch (Android + iOS)
- In-app notification centre (per user feed)
- Notification lifecycle (sent, delivered, read, deleted)
- Delivery receipt tracking and retry logic (3 attempts, exponential backoff)
- SMS fallback for critical notifications (FCM failure)
- User notification preferences management
- Notification event catalogue (29 event types)

**Key Endpoints**: `GET /notifications` • `PATCH /notifications/:id/read` • `PATCH /notifications/read-all` • `PATCH /notifications/preferences`

**Dependencies**: Firebase FCM, BullMQ, Redis, PostgreSQL, SMS Gateway

---

### M11 — Payments Module

**Purpose**: Payment record tracking, invoice generation, and commission management.

> *Note: Phase 1 — external cash/UPI only. No payment gateway. This module tracks records only.*

**Responsibilities**:
- Payment record creation on load completion
- Invoice auto-generation (PDF via template engine)
- Platform commission calculation and recording
- Driver earnings ledger
- Payment status tracking (PENDING, SETTLED, DISPUTED)
- Commission rate application from platform settings

**Key Endpoints**: `GET /payments` • `GET /payments/:loadId/invoice` • `GET /payments/earnings` (Driver)

**Dependencies**: PostgreSQL, S3 (invoice PDFs), M06 Loads, M17 Settings

---

### M12 — Ratings Module

**Purpose**: Bidirectional post-trip rating and review system.

**Responsibilities**:
- Rating window enforcement (48 hours after completion, then locked)
- Bidirectional: owner rates driver AND driver rates owner
- Star rating (1–5) + optional free-text review (500 chars max)
- Rolling average calculation (last 50 ratings)
- Public rating threshold (minimum 5 ratings to display)
- Admin review removal capability

**Key Endpoints**: `POST /ratings` • `GET /ratings/driver/:id` • `GET /ratings/owner/:id` • `DELETE /ratings/:id` (Admin)

**Dependencies**: PostgreSQL, M06 Loads, M03 Drivers, M04 Owners

---

### M13 — Documents Module

**Purpose**: Secure document management for KYC and compliance files.

**Responsibilities**:
- KYC document upload workflow (licence, vehicle RC, ID proof)
- Document metadata storage (type, status, expiry date)
- Pre-signed URL generation for secure access (15-min expiry)
- Document expiry monitoring and renewal alerts
- Admin review interface (approve / reject per document)
- POD document management delegation to Trip module

**Key Endpoints**: `POST /documents/upload` • `GET /documents/:id/url` • `PATCH /documents/:id/status` (Admin)

**Dependencies**: AWS S3 / GCS, PostgreSQL, M03 Drivers

---

### M14 — Admin Module

**Purpose**: Platform governance and operational management.

**Responsibilities**:
- Platform-wide user management (view, suspend, reinstate across all roles)
- KYC queue management (approve/reject with reason)
- Load override capabilities (cancel, reassign)
- PRDE live status monitoring and manual intervention
- Unified live map (all active drivers + active loads)
- Dispute resolution workflow
- Platform configuration management (PRDE params, commission rates)
- Operational dashboard (real-time KPIs)

**Key Endpoints**: `GET /admin/dashboard/stats` • `GET /admin/users` • `GET /admin/disputes` • `POST /admin/disputes/:id/resolve` • `GET /admin/config` • `PATCH /admin/config`

**Dependencies**: All modules, PostgreSQL, Redis

---

### M15 — Analytics Module

**Purpose**: Business intelligence and platform performance metrics.

**Responsibilities**:
- Load volume trends (daily, weekly, monthly)
- Dispatch success rate and average acceptance time
- PRDE efficiency metrics (avg radius at acceptance, cycle distribution)
- Driver performance rankings
- Geographic load density (heatmap data)
- Revenue and commission analytics
- Queries run against read replica to prevent OLTP impact

**Key Endpoints**: `GET /analytics/loads` • `GET /analytics/dispatch` • `GET /analytics/drivers` • `GET /analytics/revenue` • `GET /analytics/geography`

**Dependencies**: PostgreSQL Replica 1 (dedicated), M15 own aggregate tables

---

### M16 — Reports Module

**Purpose**: Scheduled and on-demand report generation and export.

**Responsibilities**:
- PDF and CSV report generation
- Scheduled reports (daily, weekly, monthly) via cron
- On-demand export by admin
- Driver trip summary reports
- Owner load history reports
- Financial reports (commissions, earnings)
- Report file storage and download link generation

**Key Endpoints**: `POST /reports/generate` • `GET /reports` • `GET /reports/:id/download`

**Dependencies**: PostgreSQL, S3 (report files), M15 Analytics, BullMQ (async generation)

---

### M17 — Settings Module

**Purpose**: Platform configuration management with audit trail.

**Responsibilities**:
- PRDE parameters (initial radius, increment, max radius, timer duration)
- Platform commission rates
- Notification templates and event configuration
- Feature flags (toggle features without deployment)
- Rate limiting thresholds
- All config changes logged to Audit Logs module

**Key Endpoints**: `GET /settings` • `PATCH /settings` (SUPER_ADMIN only)

**Dependencies**: PostgreSQL, Redis (config cache), M18 Audit Logs

---

### M18 — Audit Logs Module

**Purpose**: Immutable event audit trail for compliance and security.

**Responsibilities**:
- Log every sensitive platform event (see event catalogue)
- Capture: actor, role, action, resource, before/after state, IP (hashed), correlationId
- Query interface for admin review
- Long-term retention (3 years minimum)
- Export for compliance review

**Events logged**: Login, Logout, Failed Login, KYC Approve/Reject, Account Suspend/Reinstate,
  Manual Driver Assign, Config Change, Force Cancel, Dispute Resolution, Document Access

**Key Endpoints**: `GET /audit-logs` (Admin) • `GET /audit-logs/export` (SUPER_ADMIN)

**Dependencies**: PostgreSQL (append-only table), M01 Auth

---

## Task 4: Project Folder Structure

### 4.1 Complete Monorepo Root

```
rdaapp/
│
├── 📂 backend/                         # Node.js + Express API
├── 📂 mobile/
│   ├── 📂 driver_app/                  # Flutter — Driver Application
│   └── 📂 owner_app/                   # Flutter — Owner Application
├── 📂 frontend/                        # React 18 + Vite — Admin Dashboard
│
├── 📂 database/
│   ├── 📂 prisma/
│   │   ├── schema.prisma               # Prisma schema (all models)
│   │   └── 📂 migrations/              # Auto-generated migration files
│   └── 📂 seeds/
│       ├── seed.js                     # Master seed runner
│       ├── admin.seed.js               # Admin account seed
│       ├── drivers.seed.js             # Test driver data
│       └── owners.seed.js              # Test owner data
│
├── 📂 docs/
│   ├── phase0-srs.md                   # Software Requirements Specification
│   ├── phase1-architecture.md          # Initial Architecture (superseded)
│   ├── phase2-architecture.md          # This document (canonical)
│   ├── 📂 openapi/
│   │   ├── openapi.yaml                # OpenAPI 3.0 master spec
│   │   └── 📂 modules/                 # Per-module spec fragments
│   ├── 📂 adr/
│   │   ├── ADR-001-modular-monolith.md
│   │   ├── ADR-002-bullmq-queue.md
│   │   ├── ADR-003-postgis.md
│   │   ├── ADR-004-rs256-jwt.md
│   │   ├── ADR-005-flutter.md
│   │   ├── ADR-006-openstreetmap.md
│   │   ├── ADR-007-prisma.md
│   │   └── ADR-008-refresh-rotation.md
│   └── 📂 diagrams/
│       ├── hld.md
│       ├── prde-flow.md
│       └── sequence-diagrams.md
│
├── 📂 infrastructure/
│   ├── 📂 docker/
│   │   ├── Dockerfile.api              # API server image
│   │   ├── Dockerfile.worker           # BullMQ worker image
│   │   └── Dockerfile.frontend         # Admin dashboard image
│   ├── 📂 nginx/
│   │   ├── nginx.conf                  # NGINX reverse proxy config
│   │   └── ssl/                        # SSL certificate placeholders
│   ├── 📂 k8s/                         # Kubernetes manifests (Tier 3+)
│   │   ├── api-deployment.yaml
│   │   ├── worker-deployment.yaml
│   │   ├── redis-statefulset.yaml
│   │   ├── postgres-statefulset.yaml
│   │   └── ingress.yaml
│   └── 📂 terraform/                   # IaC for cloud resources
│
├── 📂 scripts/
│   ├── setup.sh                        # Full dev environment setup
│   ├── seed-db.sh                      # Database seeding
│   ├── reset-db.sh                     # Full DB reset (dev only)
│   ├── deploy.sh                       # Production deployment
│   └── batch-push.sh                   # Git batch push helper
│
├── 📂 tests/
│   ├── 📂 integration/                 # API integration tests
│   │   ├── auth.test.js
│   │   ├── loads.test.js
│   │   ├── dispatch.test.js
│   │   └── gps.test.js
│   ├── 📂 load/                        # k6 performance tests
│   │   ├── api-load-test.js
│   │   ├── gps-stress-test.js
│   │   └── prde-concurrency-test.js
│   └── 📂 e2e/                         # Playwright E2E (admin dashboard)
│       └── admin-kyc-flow.spec.js
│
├── 📂 .github/
│   ├── 📂 workflows/
│   │   ├── ci.yml                      # Lint + Test on every PR
│   │   ├── deploy-staging.yml          # Auto-deploy on merge to staging
│   │   ├── deploy-production.yml       # Manual-trigger production deploy
│   │   └── dependency-review.yml       # Dependabot security checks
│   ├── PULL_REQUEST_TEMPLATE.md
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── CODEOWNERS                      # Code ownership rules
│
├── docker-compose.yml                  # Local dev: API + DB + Redis + Worker
├── docker-compose.test.yml             # Test environment
├── .env.example                        # Environment variable template
├── .gitignore
├── .gitattributes
├── package.json                        # Workspace root (npm workspaces)
└── README.md
```

### 4.2 Backend Structure (Complete)

```
backend/
├── 📂 src/
│   ├── app.js                          # Express app factory (no listen)
│   ├── server.js                       # HTTP server entry + graceful shutdown
│   │
│   ├── 📂 config/
│   │   ├── index.js                    # Config aggregator (validates env vars)
│   │   ├── database.js                 # Prisma client singleton
│   │   ├── redis.js                    # Redis client singleton (ioredis)
│   │   ├── firebase.js                 # Firebase Admin SDK initialiser
│   │   ├── storage.js                  # AWS S3 / GCS client
│   │   └── logger.js                   # Winston logger configuration
│   │
│   ├── 📂 routes/
│   │   ├── index.js                    # Mount all module routes
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── driver.routes.js
│   │   ├── owner.routes.js
│   │   ├── vehicle.routes.js
│   │   ├── load.routes.js
│   │   ├── dispatch.routes.js
│   │   ├── gps.routes.js
│   │   ├── trip.routes.js
│   │   ├── notification.routes.js
│   │   ├── payment.routes.js
│   │   ├── rating.routes.js
│   │   ├── document.routes.js
│   │   ├── admin.routes.js
│   │   ├── analytics.routes.js
│   │   ├── report.routes.js
│   │   ├── settings.routes.js
│   │   └── auditlog.routes.js
│   │
│   ├── 📂 controllers/                 # (Same module list as routes)
│   │   └── [module].controller.js      # 18 controller files
│   │
│   ├── 📂 services/                    # (Same module list)
│   │   └── [module].service.js         # 18 service files
│   │
│   ├── 📂 repositories/                # One per entity/aggregate
│   │   ├── user.repository.js
│   │   ├── driver.repository.js
│   │   ├── owner.repository.js
│   │   ├── vehicle.repository.js
│   │   ├── load.repository.js
│   │   ├── dispatch.repository.js
│   │   ├── gps.repository.js
│   │   ├── trip.repository.js
│   │   ├── notification.repository.js
│   │   ├── payment.repository.js
│   │   ├── rating.repository.js
│   │   ├── document.repository.js
│   │   ├── analytics.repository.js
│   │   ├── report.repository.js
│   │   ├── settings.repository.js
│   │   └── auditlog.repository.js
│   │
│   ├── 📂 middleware/
│   │   ├── authenticate.js             # JWT verification + user extraction
│   │   ├── authorise.js                # RBAC role enforcement
│   │   ├── validateBody.js             # Zod schema validation factory
│   │   ├── rateLimiter.js              # Redis sliding window rate limiter
│   │   ├── requestLogger.js            # Structured request/response logging
│   │   ├── errorHandler.js             # Global Express error handler
│   │   ├── upload.js                   # Multer config (MIME + size limits)
│   │   └── correlationId.js            # Inject X-Request-ID per request
│   │
│   ├── 📂 workers/                     # BullMQ job processors
│   │   ├── dispatch.worker.js          # PRDE cycle processor
│   │   ├── notification.worker.js      # FCM/SMS delivery processor
│   │   ├── gps.worker.js               # GPS persist processor
│   │   ├── analytics.worker.js         # Aggregate analytics events
│   │   └── report.worker.js            # Async report generation
│   │
│   ├── 📂 queues/
│   │   ├── index.js                    # Queue registry + export
│   │   ├── dispatch.queue.js
│   │   ├── notification.queue.js
│   │   ├── gps.queue.js
│   │   ├── analytics.queue.js
│   │   └── report.queue.js
│   │
│   ├── 📂 validators/                  # Zod schemas
│   │   ├── auth.validator.js
│   │   ├── load.validator.js
│   │   ├── driver.validator.js
│   │   ├── gps.validator.js
│   │   ├── rating.validator.js
│   │   └── common.validator.js
│   │
│   ├── 📂 utils/
│   │   ├── response.js                 # success() and error() helpers
│   │   ├── errors.js                   # AppError, NotFoundError, ForbiddenError, etc.
│   │   ├── geo.js                      # Haversine, bearing calculations
│   │   ├── jwt.js                      # signToken(), verifyToken()
│   │   ├── otp.js                      # generateOTP(), hashOTP()
│   │   ├── pagination.js               # Cursor + offset pagination
│   │   ├── crypto.js                   # SHA-256 helpers
│   │   └── constants.js                # APP-wide constants
│   │
│   └── 📂 events/
│       ├── emitter.js                  # EventEmitter singleton
│       └── handlers/
│           ├── load.events.js          # Handle load lifecycle events
│           ├── dispatch.events.js      # Handle PRDE events
│           └── trip.events.js          # Handle trip events
│
├── 📂 tests/
│   ├── 📂 unit/
│   │   ├── 📂 services/
│   │   └── 📂 utils/
│   ├── 📂 integration/
│   └── 📂 fixtures/                    # Test data factories
│
├── 📂 prisma/
│   ├── schema.prisma
│   └── 📂 migrations/
│
├── .env
├── .env.example
├── .eslintrc.js
├── jest.config.js
└── package.json
```

### 4.3 Flutter App Structure (Driver + Owner — Mirror Pattern)

```
driver_app/  (identical structure for owner_app/)
├── 📂 lib/
│   ├── main.dart                           # App entry point
│   ├── app.dart                            # MaterialApp + GoRouter init
│   │
│   ├── 📂 core/
│   │   ├── 📂 constants/
│   │   │   ├── api_constants.dart          # Base URL, endpoints, timeouts
│   │   │   ├── app_colors.dart             # Colour palette
│   │   │   ├── app_strings.dart            # Localisation keys
│   │   │   └── app_text_styles.dart
│   │   ├── 📂 errors/
│   │   │   ├── exceptions.dart             # ServerException, NetworkException
│   │   │   └── failures.dart               # Failure sealed classes
│   │   ├── 📂 network/
│   │   │   ├── api_client.dart             # Dio HTTP client (base options)
│   │   │   └── 📂 interceptors/
│   │   │       ├── auth_interceptor.dart   # JWT + refresh token injection
│   │   │       └── logger_interceptor.dart
│   │   ├── 📂 router/
│   │   │   └── app_router.dart             # GoRouter routes + guards
│   │   ├── 📂 storage/
│   │   │   └── secure_storage.dart         # flutter_secure_storage wrapper
│   │   ├── 📂 services/
│   │   │   ├── notification_service.dart   # FCM setup + foreground handler
│   │   │   └── location_service.dart       # Geolocator wrapper + permissions
│   │   └── 📂 utils/
│   │       ├── date_utils.dart
│   │       └── location_utils.dart         # Haversine, format coordinates
│   │
│   ├── 📂 features/
│   │   ├── 📂 auth/
│   │   │   ├── 📂 data/
│   │   │   │   ├── 📂 datasources/
│   │   │   │   │   └── auth_remote_datasource.dart
│   │   │   │   ├── 📂 models/
│   │   │   │   │   └── auth_model.dart
│   │   │   │   └── 📂 repositories/
│   │   │   │       └── auth_repository_impl.dart
│   │   │   ├── 📂 domain/
│   │   │   │   ├── 📂 entities/
│   │   │   │   │   └── user.dart
│   │   │   │   ├── 📂 repositories/
│   │   │   │   │   └── auth_repository.dart
│   │   │   │   └── 📂 usecases/
│   │   │   │       ├── send_otp_usecase.dart
│   │   │   │       ├── verify_otp_usecase.dart
│   │   │   │       └── logout_usecase.dart
│   │   │   └── 📂 presentation/
│   │   │       ├── 📂 providers/
│   │   │       │   └── auth_provider.dart
│   │   │       ├── 📂 screens/
│   │   │       │   ├── login_screen.dart
│   │   │       │   └── otp_verification_screen.dart
│   │   │       └── 📂 widgets/
│   │   │           └── phone_input_widget.dart
│   │   │
│   │   ├── 📂 loads/           # (Same 3-layer Clean Architecture pattern)
│   │   ├── 📂 tracking/        # Real-time map screen
│   │   ├── 📂 notifications/   # Notification centre
│   │   ├── 📂 profile/         # User profile management
│   │   ├── 📂 pod/             # DRIVER ONLY: Proof of Delivery upload
│   │   ├── 📂 earnings/        # DRIVER ONLY: Earnings dashboard
│   │   └── 📂 history/         # Load/trip history
│   │
│   └── 📂 shared/
│       ├── 📂 widgets/
│       │   ├── rda_button.dart
│       │   ├── rda_text_field.dart
│       │   ├── rda_map_view.dart          # flutter_map OSM widget
│       │   ├── rda_snack_bar.dart
│       │   └── loading_overlay.dart
│       └── 📂 theme/
│           ├── app_theme.dart
│           └── text_styles.dart
│
├── 📂 assets/
│   ├── 📂 images/
│   ├── 📂 icons/
│   └── 📂 fonts/
│
├── 📂 test/
│   ├── 📂 unit/
│   ├── 📂 widget/
│   └── 📂 integration/
│
└── pubspec.yaml
```

### 4.4 Admin Dashboard Structure (React + Vite)

```
frontend/
├── 📂 src/
│   ├── main.jsx
│   ├── App.jsx
│   │
│   ├── 📂 router/
│   │   └── AppRouter.jsx               # React Router v6 config + guards
│   │
│   ├── 📂 api/
│   │   ├── client.js                   # Axios instance + request/response interceptors
│   │   ├── auth.api.js
│   │   ├── drivers.api.js
│   │   ├── owners.api.js
│   │   ├── loads.api.js
│   │   ├── dispatch.api.js
│   │   ├── gps.api.js
│   │   ├── analytics.api.js
│   │   ├── admin.api.js
│   │   └── settings.api.js
│   │
│   ├── 📂 store/
│   │   ├── authStore.js                # Zustand: auth state + JWT
│   │   ├── mapStore.js                 # Zustand: live map driver positions
│   │   └── notificationStore.js
│   │
│   ├── 📂 features/
│   │   ├── 📂 dashboard/               # Platform KPI overview
│   │   ├── 📂 users/                   # All users management
│   │   ├── 📂 drivers/                 # Driver list + KYC queue
│   │   ├── 📂 loads/                   # Load management table
│   │   ├── 📂 dispatch/                # PRDE live status monitor
│   │   ├── 📂 live-map/                # Unified real-time map
│   │   ├── 📂 analytics/               # Charts and graphs
│   │   ├── 📂 reports/                 # Report generation
│   │   ├── 📂 disputes/                # Dispute resolution
│   │   ├── 📂 audit-logs/              # Audit log viewer
│   │   └── 📂 settings/               # Platform configuration
│   │
│   ├── 📂 components/
│   │   ├── 📂 layout/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Header.jsx
│   │   │   └── PageLayout.jsx
│   │   ├── 📂 map/
│   │   │   ├── LiveDriverMap.jsx       # Leaflet + OSM tiles
│   │   │   └── RoutePolyline.jsx
│   │   ├── 📂 tables/
│   │   │   ├── DataTable.jsx           # Reusable paginated table
│   │   │   └── FilterBar.jsx
│   │   └── 📂 charts/
│   │       ├── LoadVolumeChart.jsx     # Recharts line chart
│   │       ├── DispatchRateChart.jsx
│   │       └── HeatmapChart.jsx
│   │
│   └── 📂 utils/
│       ├── dateUtils.js
│       └── formatters.js
│
├── 📂 public/
├── index.html
├── vite.config.js
├── .eslintrc.js
└── package.json
```

### 4.5 CI/CD Configuration

```
.github/workflows/
│
├── ci.yml                  # Triggered: on pull_request to develop/staging/main
│   Steps:
│   1. Checkout code
│   2. Setup Node 20 LTS
│   3. npm ci (backend)
│   4. npm run lint (ESLint)
│   5. npx prisma validate
│   6. npm test (Jest — integration tests with test DB)
│   7. Flutter analyze (driver_app + owner_app)
│   8. Flutter test
│   9. Comment PR with test coverage summary
│
├── deploy-staging.yml      # Triggered: on push to staging branch
│   Steps:
│   1. Run full CI suite
│   2. Build Docker images (API + Worker + Frontend)
│   3. Push to Container Registry
│   4. Deploy to staging environment (Render / Railway)
│   5. Run DB migrations (prisma migrate deploy)
│   6. Run smoke tests
│   7. Notify team via Slack/Discord
│
└── deploy-production.yml   # Triggered: manual workflow dispatch (with approval)
    Steps:
    1. Require 2 approvals in GitHub Environments
    2. Run full CI suite
    3. Build production Docker images (tagged with git SHA)
    4. Push to Container Registry
    5. Rolling deployment (zero-downtime)
    6. Run DB migrations
    7. Run post-deploy health checks
    8. Create GitHub Release with changelog
```

---

## Task 5: Coding Standards

### 5.1 Naming Conventions

| Context | Convention | Example |
|---------|-----------|---------|
| JS variables | camelCase | `driverLocation`, `loadStatus` |
| JS functions | camelCase | `getUserById()`, `calculateRadius()` |
| JS classes | PascalCase | `DispatchService`, `LoadRepository` |
| JS constants | SCREAMING_SNAKE_CASE | `MAX_RADIUS_KM`, `TOKEN_EXPIRY_SEC` |
| JS files | kebab-case | `auth.service.js`, `load.routes.js` |
| Dart variables/functions | camelCase | `fetchDriverLoads()`, `isAvailable` |
| Dart classes | PascalCase | `AuthRepository`, `LoadModel` |
| Dart files | snake_case | `auth_repository.dart`, `load_screen.dart` |
| React components | PascalCase | `DriverTable`, `LiveMapView` |
| React files | PascalCase | `DriverTable.jsx` |
| DB tables | snake_case plural | `drivers`, `load_posts`, `dispatch_cycles` |
| DB columns | snake_case | `created_at`, `driver_id`, `pickup_lat` |
| DB indexes | `idx_{table}_{column}` | `idx_drivers_availability` |
| DB foreign keys | `fk_{table}_{ref_table}` | `fk_loads_drivers` |
| Environment variables | SCREAMING_SNAKE_CASE | `DATABASE_URL`, `JWT_PRIVATE_KEY` |
| API routes | kebab-case, plural nouns | `/api/v1/load-posts`, `/api/v1/dispatch-cycles` |
| Git branches | kebab-case with type prefix | `feat/prde-engine`, `fix/gps-accuracy` |
| BullMQ queues | kebab-case | `dispatch-queue`, `notification-queue` |

### 5.2 File & Folder Conventions

```
✅ One file per module per layer (auth.service.js, auth.controller.js)
✅ Layer suffix always present (.service, .controller, .repository, .routes, .validator)
✅ Index files for aggregation only (re-export, mount routes)
✅ Test files co-located in /tests/, NOT next to source files
✅ Validator files in /validators/ — never inline in controllers
✅ Constants in /utils/constants.js — never magic numbers in business logic
✅ No circular imports — enforced by ESLint plugin
```

### 5.3 Environment Configuration

```
Environment Hierarchy:
  .env.example     → template committed to git (no secrets)
  .env             → local development (gitignored)
  .env.test        → test environment (gitignored)
  .env.staging     → staging (secrets in CI/CD secrets)
  .env.production  → production (secrets in secrets manager)

Required Variables (documented in .env.example):
  DATABASE_URL, DIRECT_URL (Prisma)
  REDIS_URL
  JWT_PRIVATE_KEY (RS256 private key, base64-encoded)
  JWT_PUBLIC_KEY  (RS256 public key, base64-encoded)
  FIREBASE_SERVICE_ACCOUNT_JSON (base64-encoded)
  AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, S3_BUCKET_NAME
  SMS_API_KEY, SMS_SENDER_ID
  NODE_ENV (development | test | staging | production)
  PORT (default: 3000)
  LOG_LEVEL (error | warn | info | debug)
  MAX_PRDE_RADIUS_KM (default: 100)
  PRDE_CYCLE_MINUTES (default: 10)

Rules:
  Never commit secrets to git
  Never log secrets or raw environment values
  Validate all required env vars at startup (fail-fast)
```

### 5.4 API Conventions

**Response Envelope — Success:**
```json
{
  "success": true,
  "data": { },
  "message": "Load created successfully",
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "correlationId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

**Response Envelope — Error:**
```json
{
  "success": false,
  "error": {
    "code": "LOAD_NOT_FOUND",
    "message": "The requested load does not exist or you don't have access",
    "details": [],
    "correlationId": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```

**HTTP Status Code Standards:**

| Code | Meaning | Example |
|------|---------|---------|
| 200 | OK (GET, PATCH, PUT) | Load retrieved |
| 201 | Created (POST) | Load posted |
| 204 | No Content (DELETE) | Load deleted |
| 400 | Bad Request | Malformed JSON |
| 401 | Unauthenticated | Expired/missing JWT |
| 403 | Forbidden | Role not allowed |
| 404 | Not Found | Load not found |
| 409 | Conflict | Load already assigned |
| 422 | Unprocessable Entity | Zod validation failed |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unhandled exception |
| 503 | Service Unavailable | DB connection lost |

### 5.5 Error Handling Standards

```
Error Class Hierarchy:
  AppError (base)
    ├── NotFoundError (404)
    ├── ValidationError (422)
    ├── UnauthorizedError (401)
    ├── ForbiddenError (403)
    ├── ConflictError (409)
    ├── RateLimitError (429)
    └── ServiceUnavailableError (503)

Rules:
  All custom errors extend AppError with: statusCode, code, message
  Domain error codes are SCREAMING_SNAKE_CASE strings
  Never expose stack traces in production responses
  Global errorHandler middleware catches ALL errors
  All caught errors are logged before response is sent
  Async controllers wrapped with asyncHandler() utility
```

### 5.6 Logging Standards

**Log Levels:**

| Level | When to Use |
|-------|------------|
| `error` | Unhandled exceptions, DB failures, security incidents |
| `warn` | Recoverable issues, deprecated usage, high memory |
| `info` | Request lifecycle, PRDE events, service start/stop |
| `debug` | Detailed flow — local dev only, never in production |

**Structured JSON Log Format:**
```json
{
  "level": "info",
  "timestamp": "2026-08-05T09:18:00.123Z",
  "service": "dispatch-service",
  "event": "PRDE_CYCLE_STARTED",
  "correlationId": "550e8400-e29b-41d4-a716-446655440000",
  "context": {
    "loadId": "abc-123",
    "radius": 10,
    "cycle": 1,
    "driversNotified": 5
  }
}
```

**Rules:**
- ❌ Never log PII (phone numbers, real names, raw GPS coordinates)
- ❌ Never log secrets, tokens, or passwords
- ✅ Always include: `correlationId`, `service`, `event`, `timestamp`
- ✅ Use `correlationId` from NGINX X-Request-ID throughout entire request
- ✅ All logs JSON-formatted (parseable by Loki / CloudWatch)
- ✅ Log all PRDE state transitions as structured events

### 5.7 Validation Standards

```
Rules:
  All request bodies validated by Zod schemas before reaching controller
  Schema files in /validators/ only — never inline
  Middleware factory: validateBody(schema) → applied in route definition
  On failure: 422 with field-level error array:
    { field: "pickup_lat", message: "Expected number, received string" }
  
  Coordinate validation: lat ∈ [-90, 90], lng ∈ [-180, 180]
  String inputs: strip control characters, max length enforced
  File uploads: MIME type whitelist + size limit (5MB max)
  IDs: UUID v4 format validated in all route params
```

### 5.8 Git Workflow

**Branch Strategy:**
```
main         → Production (protected: 2 required reviewers, CI must pass)
  └── staging → Staging auto-deploy (protected: 1 reviewer, CI must pass)
        └── develop → Integration branch (all feature PRs target this)
              └── feat/[ticket]-description     ← Feature work
              └── fix/[ticket]-description      ← Bug fixes
              └── chore/[ticket]-description    ← Dependency/config changes
              └── docs/[ticket]-description     ← Documentation only
              └── test/[ticket]-description     ← Test additions
              └── refactor/[ticket]-description ← Non-breaking refactors
              └── hotfix/[ticket]-description   ← Emergency prod fix (off main)
```

**Commit Message Format (Conventional Commits):**
```
<type>(<scope>): <subject>

[optional body — explain WHY not WHAT]

[optional footer: BREAKING CHANGE: ..., Closes #123]
```

**Types:** `feat` `fix` `docs` `refactor` `test` `chore` `perf` `ci` `style`

**Scope examples:** `prde` `gps` `auth` `loads` `trips` `notifications` `admin` `ci` `deps`

**Good examples:**
```
feat(prde): implement two-layer acceptance lock with Redis SETNX and Prisma FOR UPDATE
fix(gps): discard location updates with accuracy > 50m before Redis write
docs(arch): add Phase 2 enterprise architecture blueprint
test(dispatch): add concurrent acceptance race condition integration test
perf(gps): partition driver_locations table by month to improve query speed
chore(deps): upgrade Prisma from 5.x to 6.x across backend
ci: add staging auto-deploy workflow on push to staging branch
```

---

## Task 6: PRDE Architecture

### 6.1 PRDE Component Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PROGRESSIVE RADIUS DISPATCH ENGINE                        │
│                                                                              │
│   TRIGGER LAYER                                                              │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │  Load Service.triggerDispatch(loadId)                               │   │
│   │  → Validates load status === 'POSTED'                               │   │
│   │  → Sets load status → 'DISPATCHING'                                 │   │
│   │  → Emits event: DISPATCH_TRIGGERED                                  │   │
│   └─────────────────────────────────────────────┬───────────────────────┘   │
│                                                 │                            │
│   QUEUE LAYER                                   ▼                            │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │  DispatchQueue.add('cycle', {                                       │   │
│   │    loadId, radius: 10, cycle: 1,                                    │   │
│   │    maxRadius: config.MAX_RADIUS,                                    │   │
│   │    cycleDuration: config.CYCLE_MINUTES,                             │   │
│   │    previousDriversNotified: [],                                     │   │
│   │    createdAt: ISO8601                                               │   │
│   │  }, { jobId: `dispatch:${loadId}:1` })   ← Unique job ID           │   │
│   └─────────────────────────────────────────────┬───────────────────────┘   │
│                                                 │                            │
│   WORKER LAYER                                  ▼                            │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │  DispatchWorker.process(job)                                        │   │
│   │                                                                     │   │
│   │  1. GEO QUERY                                                       │   │
│   │     PostGIS: SELECT drivers WHERE ST_DWithin(location, origin,      │   │
│   │               radius_m) AND status=ACTIVE AND availability=AVAILABLE │   │
│   │               AND id NOT IN (previousDriversNotified)               │   │
│   │     Redis: Cross-reference against cached driver locations           │   │
│   │                                                                     │   │
│   │  2. NOTIFICATION DISPATCH                                           │   │
│   │     FCM batchSend() → all eligible drivers simultaneously           │   │
│   │     Store notification IDs in dispatch_notifications table          │   │
│   │     Log: PRDE_NOTIFICATIONS_SENT                                    │   │
│   │                                                                     │   │
│   │  3. TIMER SCHEDULING                                                │   │
│   │     Enqueue TimerJob with delay = cycleDuration * 60 * 1000 ms      │   │
│   │     JobId: `timer:${loadId}:${cycle}`                               │   │
│   │                                                                     │   │
│   │  4. ANALYTICS                                                       │   │
│   │     INSERT dispatch_cycle_logs (loadId, cycle, radius, driverCount, │   │
│   │                                 notifiedAt, timerExpiresAt)         │   │
│   └─────────────────────────────────────────────┬───────────────────────┘   │
│                                                 │                            │
│   TIMER LAYER                                   ▼                            │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │  TimerWorker.process(job) — executes after 10-minute delay          │   │
│   │                                                                     │   │
│   │  1. SELECT load WHERE id=loadId FOR UPDATE                          │   │
│   │  2. IF load.status === 'ASSIGNED' → STOP (already accepted)         │   │
│   │  3. IF load.status === 'CANCELLED' / 'EXPIRED' → STOP              │   │
│   │  4. IF job.radius >= maxRadius:                                     │   │
│   │        UPDATE load status → 'EXPIRED'                               │   │
│   │        FCM to owner: "No driver found"                              │   │
│   │        INSERT audit_log (LOAD_EXPIRED)                              │   │
│   │        STOP                                                         │   │
│   │  5. ELSE:                                                           │   │
│   │        newRadius = job.radius + 10                                  │   │
│   │        FCM to owner: "Expanding search to ${newRadius} KM..."       │   │
│   │        Enqueue new DispatchJob with newRadius, cycle+1              │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                                                 │                            │
│   ACCEPTANCE LAYER                              ▼                            │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │  Driver → POST /dispatch/:loadId/accept                             │   │
│   │                                                                     │   │
│   │  TWO-LAYER LOCKING:                                                 │   │
│   │  Layer 1 — Redis SETNX (fast, network-level):                       │   │
│   │    Key: dispatch:lock:{loadId}                                      │   │
│   │    TTL: 30 seconds                                                  │   │
│   │    SETNX returns 1 → lock acquired, proceed                         │   │
│   │    SETNX returns 0 → 409 "Load already assigned"                    │   │
│   │                                                                     │   │
│   │  Layer 2 — PostgreSQL Row Lock (durable):                           │   │
│   │    BEGIN TRANSACTION                                                │   │
│   │    SELECT * FROM loads WHERE id=$1                                  │   │
│   │      AND status='DISPATCHING' FOR UPDATE                            │   │
│   │    IF no row returned → ROLLBACK → 409                              │   │
│   │    UPDATE loads SET status='ASSIGNED', driver_id=$2,                │   │
│   │                     assigned_at=NOW()                               │   │
│   │    UPDATE drivers SET availability='UNAVAILABLE'                    │   │
│   │    CANCEL all dispatch_notifications for this load                  │   │
│   │    INSERT audit_log (LOAD_ASSIGNED)                                 │   │
│   │    COMMIT                                                           │   │
│   │    DEL dispatch:lock:{loadId}                                       │   │
│   │    FCM to owner: "Driver [name] accepted your load"                 │   │
│   │    BullMQ: Remove pending timer job (stop radius expansion)         │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│   FAILURE RECOVERY LAYER                                                     │
│   ┌─────────────────────────────────────────────────────────────────────┐   │
│   │  Reconciliation Cron (every 5 minutes):                             │   │
│   │    SELECT loads WHERE status='DISPATCHING'                          │   │
│   │      AND id NOT IN (SELECT load_id FROM active_bullmq_jobs)         │   │
│   │    For each orphaned load → Re-enqueue dispatch job                 │   │
│   │                                                                     │   │
│   │  BullMQ Retry Strategy:                                             │   │
│   │    attempts: 3                                                      │   │
│   │    backoff: { type: 'exponential', delay: 5000 }                   │   │
│   │    On maxRetries: Alert admin, set load status → FAILED             │   │
│   │                                                                     │   │
│   │  Duplicate Prevention:                                              │   │
│   │    BullMQ jobId = dispatch:{loadId}:{cycle} → unique per cycle      │   │
│   │    previousDriversNotified[] grows per cycle → no re-notification   │   │
│   └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.2 PRDE Analytics Events

| Event | Trigger | Data |
|-------|---------|------|
| `PRDE_TRIGGERED` | Load posted | loadId, ownerId |
| `PRDE_CYCLE_STARTED` | Worker processes job | loadId, cycle, radius |
| `PRDE_GEO_QUERY_COMPLETE` | ST_DWithin returned | loadId, driversFound |
| `PRDE_NOTIFICATIONS_SENT` | FCM batch send | loadId, driverIds[], sentAt |
| `PRDE_TIMER_STARTED` | Timer job enqueued | loadId, timerExpiresAt |
| `PRDE_NO_DRIVERS_FOUND` | Zero drivers in radius | loadId, radius |
| `PRDE_RADIUS_EXPANDED` | Timer fired, expanding | loadId, fromRadius, toRadius |
| `PRDE_LOAD_ASSIGNED` | Driver accepted | loadId, driverId, cycle, timeToAssign |
| `PRDE_LOAD_EXPIRED` | Max radius, no accept | loadId, finalRadius, totalCycles |
| `PRDE_MANUAL_OVERRIDE` | Admin assigned driver | loadId, adminId, driverId |
| `PRDE_JOB_FAILED` | BullMQ max retries | loadId, error |
| `PRDE_RECONCILED` | Orphan job recovered | loadId, recoveredAt |

---

## Task 7: GPS Architecture

### 7.1 GPS Data Pipeline

```
INGESTION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Driver Device (Flutter)
  ├── Geolocator plugin collects GPS reading
  ├── Client filter: discard if accuracy > 50m
  ├── Client filter: discard if movement < 20m from last point
  ├── Client buffer: batch readings for up to 60 seconds
  └── POST /gps/update {lat, lng, accuracy, bearing, speed, timestamp, batteryLevel}

API Server
  ├── Zod validate: lat/lng range, accuracy positive, timestamp freshness < 2min
  ├── Write to Redis: SETEX driver:{id}:location 300 {lat, lng, ts, accuracy}
  ├── Enqueue BullMQ gps-persist job (async)
  └── If load ASSIGNED:
        → Lookup owner SSE connection
        → Push location update to owner's live map

GPS Worker (async persist)
  └── INSERT into driver_locations (driver_id, geom, accuracy, bearing, speed,
                                     recorded_at, load_id)
      -- Table partitioned by recorded_at (monthly)

DRIVER CURRENT LOCATION TABLE (fast lookup):
  driver_current_locations (1 row per driver, UPSERT on update)
  → Used by PRDE for geospatial queries
  → Updated synchronously in Redis + async in Postgres
```

### 7.2 Update Frequency Strategy

| Driver State | Update Interval | Method | Rationale |
|-------------|----------------|--------|-----------|
| AVAILABLE, stationary (accel < 0.5 m/s²) | 5 minutes | Deferred | Battery conservation |
| AVAILABLE, moving | 2 minutes | Periodic | PRDE proximity accuracy |
| ASSIGNED (en route to pickup) | 60 seconds | Periodic | Owner awareness begins |
| IN_TRANSIT (delivering) | 30 seconds | Periodic | Real-time tracking |
| Approaching delivery (< 500m) | 15 seconds | High-freq | Precise arrival detection |
| Battery < 20% (any state) | 5 minutes | Adaptive | Battery-aware fallback |

### 7.3 Online / Offline Status

```
ONLINE: Last GPS update received within 5 minutes (Redis key TTL not expired)
OFFLINE: Redis key driver:{id}:location has expired (TTL 5 min)

On OFFLINE detection (Redis keyspace notification):
  → Update driver.last_seen_at in PostgreSQL
  → If driver had active load:
      → Owner push: "Driver tracking interrupted"
      → Admin alert if offline > 15 minutes with active load
  → Driver app shows "GPS signal lost" when offline

On reconnect (next GPS update):
  → Redis key refreshed
  → Owner push: "Driver tracking restored"
```

### 7.4 Nearest Driver Search

```
PRDE Query (PostGIS):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SELECT
  d.id,
  d.name,
  v.type AS vehicle_type,
  v.capacity_tons,
  ST_Distance(
    geography(dcl.location),
    geography(ST_MakePoint($originLng, $originLat))
  ) AS distance_meters
FROM drivers d
  INNER JOIN driver_current_locations dcl ON d.id = dcl.driver_id
  INNER JOIN vehicles v ON d.primary_vehicle_id = v.id
WHERE
  d.status = 'ACTIVE'
  AND d.availability = 'AVAILABLE'
  AND d.kyc_status = 'APPROVED'
  AND (d.deprioritised_until IS NULL OR d.deprioritised_until < NOW())
  AND d.id NOT IN (UNNEST($previousDriversNotified::UUID[]))
  AND v.type = ANY($requiredVehicleTypes)
  AND ST_DWithin(
    geography(dcl.location),
    geography(ST_MakePoint($originLng, $originLat)),
    $radiusMeters
  )
ORDER BY distance_meters ASC;

Index required:
  CREATE INDEX idx_dcl_location_gist ON driver_current_locations
  USING GIST (location);
```

### 7.5 Historical Location & Trajectory

```
Storage Tables:
  driver_locations        → All individual GPS points (partitioned monthly)
  trip_trajectories       → Assembled route polyline per completed trip

Trajectory Assembly (on trip completion):
  SELECT * FROM driver_locations
  WHERE driver_id = $1 AND load_id = $2
  ORDER BY recorded_at ASC;
  → Assemble as GeoJSON LineString
  → Store in trip_trajectories for fast retrieval

Retention Policy:
  driver_locations   → 90 days (rolling, oldest partition dropped)
  trip_trajectories  → 1 year (for dispute resolution)
  Dispute-flagged     → Indefinite retention (admin flag)
```

### 7.6 GPS Accuracy & Quality Control

| Issue | Detection | Handling |
|-------|-----------|---------|
| Low GPS accuracy (> 50m) | `accuracy` field > 50 | Discard; use previous valid |
| GPS coordinate jump (impossible speed) | Speed > 300 km/h between points | Discard as outlier |
| Stale timestamp (> 2 min old) | `timestamp` vs server NOW() | Reject 422 |
| Offline > 5 minutes (active load) | Redis TTL expiry event | Alert owner |
| Stationary at delivery location | Movement < 10m for 15 min | Auto-prompt delivery mark |

---

## Task 8: Security Architecture

### 8.1 JWT Implementation (RS256)

```
KEY GENERATION:
  Private Key: 4096-bit RSA — stored in AWS Secrets Manager / env var (base64)
  Public Key: distributed to all services for verification (no secret)

ACCESS TOKEN:
  Algorithm:  RS256 (asymmetric — no shared secret risk)
  Expiry:     15 minutes
  Payload:    { sub: userId, role: "DRIVER", jti: uuid, iat, exp }
  Signing:    Private key (API server only)
  Verification: Public key (any service can verify independently)

REFRESH TOKEN:
  Format:     64 bytes crypto.randomBytes(64).toString('hex')
  Storage:    SHA-256 hash stored in refresh_tokens table
  Expiry:     7 days from issuance
  Rotation:   New refresh token issued on every use (old immediately revoked)
  Reuse Detection: If revoked token presented → revoke ALL user tokens (breach signal)
```

### 8.2 Role-Based Access Control (RBAC)

```
ROLES (hierarchy):
  SUPER_ADMIN > ADMIN > LOAD_OWNER / BROKER > DRIVER / FLEET_DRIVER

ENFORCEMENT LAYERS:
  1. Route level:   authorise(['LOAD_OWNER', 'ADMIN']) middleware
  2. Service level: Resource ownership checks (user can only access own data)
  3. DB level:      Row-level filtering by userId in all queries

OWNERSHIP RULES:
  Driver: can only access their own loads, GPS history, earnings
  Owner:  can only access their own loads; driver location only for active loads
  Admin:  can access all resources within admin scope
  Super:  can access everything including config
```

### 8.3 Rate Limiting

| Endpoint Group | Limit | Window | Storage |
|----------------|-------|--------|---------|
| OTP send | 3 per phone | 60 min | Redis |
| Login attempts | 5 per IP | 15 min | Redis |
| GPS updates | 120 per driver | 60 sec | Redis |
| Load posting | 20 per owner | 60 min | Redis |
| Driver acceptance | 10 per driver | 60 sec | Redis |
| General API | 100 per user | 60 sec | Redis |
| Admin API | 300 per admin | 60 sec | Redis |
| Public endpoints | 30 per IP | 60 sec | Redis |

Implementation: **Sliding window** via Redis `ZADD` + `ZREMRANGEBYSCORE` + `ZCARD`

### 8.4 Audit Log Event Catalogue

| Event | Actor | Trigger |
|-------|-------|---------|
| `LOGIN_SUCCESS` | User | Successful OTP verify |
| `LOGIN_FAILED` | System | Wrong OTP (logged per attempt) |
| `ACCOUNT_LOCKED` | System | 5 failed attempts |
| `LOGOUT` | User | Explicit logout |
| `TOKEN_REVOKED_ALL` | User | Logout-all |
| `TOKEN_REUSE_DETECTED` | System | Revoked refresh token presented |
| `KYC_SUBMITTED` | Driver | Document upload |
| `KYC_APPROVED` | Admin | Admin approves KYC |
| `KYC_REJECTED` | Admin | Admin rejects KYC |
| `ACCOUNT_SUSPENDED` | Admin | Account suspension |
| `ACCOUNT_REINSTATED` | Admin | Account reinstatement |
| `LOAD_CREATED` | Owner | New load posted |
| `LOAD_MANUALLY_ASSIGNED` | Admin | Admin bypass PRDE |
| `LOAD_FORCE_CANCELLED` | Admin | Admin cancels active load |
| `LOAD_EXPIRED` | System | PRDE max radius reached |
| `DISPUTE_FILED` | User | Dispute submission |
| `DISPUTE_RESOLVED` | Admin | Dispute resolution |
| `CONFIG_CHANGED` | SuperAdmin | Platform config update |
| `RATING_REMOVED` | Admin | Policy-violating review removed |
| `DOCUMENT_ACCESSED` | Admin/System | KYC/POD document viewed |

### 8.5 Secure File Upload Architecture

```
Client → POST /documents/upload (multipart/form-data)
  │
  ├── Multer middleware:
  │     ✅ MIME type whitelist: image/jpeg, image/png, application/pdf
  │     ✅ Max file size: 5 MB per file
  │     ✅ Max files: 5 per request
  │     ❌ Reject: .exe, .js, .php, all executable types
  │
  ├── Server generates:
  │     key = `uploads/${userId}/${docType}/${uuidv4()}.${extension}`
  │
  ├── Upload to AWS S3:
  │     Bucket: PRIVATE (no public access policy)
  │     Encryption: AES-256 (SSE-S3)
  │     ACL: private
  │
  ├── Store in DB:
  │     document.s3_key (never expose public URL in DB)
  │
  └── Access control:
        Admin/Owner: Generate pre-signed URL (15 min expiry, on-demand)
        Logging: Every document access logged in audit_logs
```

### 8.6 Input Security

```
SQL Injection:     Prisma ORM → parameterised queries only; $queryRaw with tagged templates
XSS Prevention:    All string inputs sanitised (strip HTML tags, control chars)
CSRF Protection:   SameSite=Strict cookies (admin) + Bearer token (API — no cookies)
Prototype Pollution: joi-based object validation + Object.freeze on configs
Path Traversal:    S3 keys constructed server-side only; no user input in file paths
Coordinate Injection: lat/lng validated as numbers within geographic bounds
```

---

## Task 9: Sequence Diagrams

### 9.1 Driver Registration

```
Driver App          API Server         Redis          PostgreSQL        S3           Admin UI
    │                   │                │                │               │              │
    │──send-otp(phone)──►│                │                │               │              │
    │                   │──SET otp:phone──►│                │               │              │
    │                   │◄──OK───────────│                │               │              │
    │◄──200: OTP sent───│                │                │               │              │
    │                   │                │                │               │              │
    │──verify-otp───────►│                │                │               │              │
    │                   │──GET otp:phone──►│                │               │              │
    │                   │◄──hash matched─│                │               │              │
    │                   │──CREATE user────────────────────►│               │              │
    │                   │◄──userId────────────────────────│               │              │
    │                   │──issue JWT + refreshToken        │               │              │
    │                   │──store SHA256(refreshToken)──────►│               │              │
    │◄──201: tokens─────│                │                │               │              │
    │                   │                │                │               │              │
    │──POST /kyc────────►│                │                │               │              │
    │  (files attached)  │──validate MIME │                │               │              │
    │                   │──upload docs────────────────────────────────────►│              │
    │                   │◄──S3 keys───────────────────────────────────────│              │
    │                   │──INSERT kyc_documents───────────►│               │              │
    │                   │──UPDATE driver(kyc=PENDING_REVIEW)►│              │              │
    │◄──201: submitted──│                │                │               │              │
    │                   │                │                │               │              │
    │                   │                │        [Admin reviews in Admin UI]             │
    │                   │◄────────────────────────────────────────────PATCH kyc/approve──│
    │                   │──UPDATE driver(status=ACTIVE)────►│               │              │
    │                   │──INSERT audit_log────────────────►│               │              │
    │                   │──FCM: "KYC approved"──────────────────────────────────────────►│
    │◄──FCM notification│                │                │               │              │
```

### 9.2 Load Posting

```
Owner App          API Server         Nominatim       PostgreSQL         PRDE Engine
    │                   │                │                │                    │
    │──POST /loads──────►│                │                │                    │
    │  {pickup, delivery │                │                │                    │
    │   type, weight,    │                │                │                    │
    │   price, time}     │                │                │                    │
    │                   │──geocode(pickup)►│                │                    │
    │                   │◄──{lat, lng}────│                │                    │
    │                   │──geocode(delivery)►│               │                    │
    │                   │◄──{lat, lng}────│                │                    │
    │                   │──validate rules (no duplicate)                         │
    │                   │──INSERT load(status=POSTED)──────►│                    │
    │                   │◄──loadId────────────────────────│                    │
    │                   │──triggerDispatch(loadId)──────────────────────────────►│
    │                   │                │  UPDATE load(DISPATCHING)──────────►│
    │                   │                │                │◄───────────────────│
    │                   │                │                │  Enqueue BullMQ job│
    │◄──201: {loadId}───│                │                │                    │
    │◄──FCM: "Dispatching"│              │                │                    │
```

### 9.3 Radius Dispatch (PRDE Execution)

```
BullMQ           DispatchWorker      PostGIS          Redis            FCM           Driver Apps
   │                   │                │                │               │               │
   │──process job──────►│                │                │               │               │
   │  {loadId,          │──ST_DWithin────►│                │               │               │
   │   radius=10,       │  query         │                │               │               │
   │   cycle=1}         │◄──[d1,d2,d3]───│                │               │               │
   │                   │──SET notified:{loadId}──────────►│               │               │
   │                   │──batchSend([d1,d2,d3])───────────────────────────►│               │
   │                   │                │                │               │──push: "New   │
   │                   │                │                │               │  load 10KM"───►│
   │                   │──INSERT dispatch_cycle_log        │               │               │
   │──timer job──────────────────────────────────────────────────────────────────────────►│
   │  (10-min delay)    │                │                │               │               │
   │                   │                │                │               │               │
   │  [10 min passes — no acceptance]   │                │               │               │
   │                   │                │                │               │               │
   │──process timer────►│                │                │               │               │
   │                   │──SELECT load FOR UPDATE──────────►│               │               │
   │                   │◄──status=DISPATCHING─────────────│               │               │
   │                   │──radius(10) < maxRadius(100)?     │               │               │
   │                   │──YES: Enqueue job{radius=20,cycle=2}              │               │
   │                   │──FCM to owner: "Expanding to 20KM"────────────────►│              │
```

### 9.4 Driver Acceptance (Race Condition Safe)

```
Driver1 App        Driver2 App        API Server         Redis            PostgreSQL
    │                   │                │                │                    │
    │──POST accept───────────────────────►│                │                    │
    │                   │──POST accept───►│                │                    │
    │                   │                │──SETNX lock────►│                    │
    │                   │                │                │──returns 1 (D1 wins)│
    │                   │                │──SETNX lock────►│                    │
    │                   │                │                │──returns 0 (D2 loses)
    │                   │◄──409 Conflict─│                │                    │
    │                   │                │                │                    │
    │                   │                │  [D1 path continues]                 │
    │                   │                │──SELECT load FOR UPDATE──────────────►│
    │                   │                │◄──row locked────────────────────────│
    │                   │                │──UPDATE load(ASSIGNED, driver=D1)────►│
    │                   │                │──UPDATE driver(UNAVAILABLE)──────────►│
    │                   │                │──CANCEL pending notifications─────────►│
    │                   │                │──INSERT audit_log(ASSIGNED)───────────►│
    │                   │                │──COMMIT                               │
    │                   │                │──DEL lock:{loadId}──────────────────►│
    │◄──200: assigned───│                │                │                    │
    │                   │                │──FCM to owner: "Driver accepted"      │
```

### 9.5 Trip Completion

```
Driver App          API Server           S3             PostgreSQL         Owner App
    │                   │                │                │                    │
    │──PATCH /pickup─────►│                │                │                    │
    │                   │──UPDATE load(IN_TRANSIT, pickedup_at)──────────────►│
    │                   │──FCM to owner: "Picked up"────────────────────────────►│
    │◄──200 OK──────────│                │                │                    │
    │                   │                │                │                    │
    │   [GPS updates every 30s to Redis + async PostgreSQL]                     │
    │──GPS push──────────────────────────────────────────────────────────────────►│
    │                   │                │                │              (live map update)
    │                   │                │                │                    │
    │──POST /pod─────────►│                │                │                    │
    │  (photos[1-5])     │──validate MIME │                │                    │
    │                   │──upload photos──►│                │                    │
    │                   │◄──s3_keys───────│                │                    │
    │                   │──INSERT pod_submissions──────────►│                    │
    │                   │──UPDATE load(DELIVERED)───────────►│                   │
    │                   │──FCM to owner: "Delivered, confirm"────────────────────►│
    │◄──201: POD OK─────│                │                │                    │
    │                   │                │                │                    │
    │                   │◄──────────────PATCH /confirm-delivery─────────────────│
    │                   │──UPDATE load(COMPLETED, completed_at)──────────────►│
    │                   │──UPDATE driver(AVAILABLE, total_trips++)──────────►│
    │                   │──INSERT invoice record─────────────────────────────►│
    │                   │──FCM: rating prompt (48h window)─────►│────────────►│
    │◄──FCM: rate owner─│                │                │                    │
```

---

## Task 10: Scalability Strategy

### Tier 1 — 100 Users (Development / Alpha)

```
Infrastructure: 1 × VPS (4 vCPU, 8 GB RAM, $40–80/month)

Architecture:
  API:      1 Node.js process (PM2 cluster, 4 workers)
  DB:       1 PostgreSQL instance (no replicas)
  Cache:    1 Redis instance (standalone)
  Queue:    BullMQ workers inline with API process
  Storage:  AWS S3 free tier
  Monitor:  UptimeRobot (free)

What's production-ready even at Tier 1:
  ✅ All security measures (JWT, RBAC, rate limiting)
  ✅ PRDE queue-based architecture (ready to scale workers)
  ✅ PostGIS geospatial indexes (already fast)
  ✅ Structured logging (ready for aggregation)
  ✅ Health check endpoint

Limitations at Tier 1:
  ⚠ No redundancy (single point of failure)
  ⚠ No read replicas
  ⚠ Workers share process with API
```

### Tier 2 — 1,000 Users (Production Launch)

```
Infrastructure: 3 VMs ($150–250/month total)
  + Managed PostgreSQL (render.com / Supabase)
  + Managed Redis (Upstash)

Architecture changes from Tier 1:
  ✅ Add NGINX load balancer
  ✅ 2 API server instances
  ✅ Add PostgreSQL read replica (analytics queries isolated)
  ✅ BullMQ workers as SEPARATE processes (2 dispatch, 2 notification workers)
  ✅ Redis dedicated instance
  ✅ Basic Grafana monitoring (Grafana Cloud free tier)
  ✅ CDN for admin dashboard static assets

Performance at Tier 2:
  API: ~500 req/s
  PRDE: handles 50 concurrent active dispatches
  GPS: 10,000 location updates/minute
```

### Tier 3 — 10,000 Users (Growth Phase)

```
Infrastructure: Kubernetes (EKS / GKE), $500–1,500/month

Architecture changes from Tier 2:
  ✅ K8s Horizontal Pod Autoscaler on API deployment (CPU-based)
  ✅ 4–6 API pods normally, up to 20 during peak
  ✅ PostgreSQL cluster: 1 Primary + 2 Read Replicas
  ✅ PgBouncer connection pooling (prevent DB connection exhaustion)
  ✅ Redis Cluster (3-node, sentinel failover)
  ✅ Separate K8s deployments per worker type (scale dispatch/notification independently)
  ✅ Full observability: Prometheus + Grafana + Loki + OpenTelemetry
  ✅ DB partitioning: driver_locations by month
  ✅ KEDA for queue-depth-based worker pod scaling

Performance at Tier 3:
  API: ~5,000 req/s
  PRDE: handles 500 concurrent active dispatches
  GPS: 500,000 location updates/minute
```

### Tier 4 — 100,000+ Users (Enterprise Scale)

```
Infrastructure: Multi-region K8s, $3,000–10,000/month

Architecture changes from Tier 3:
  ✅ PRDE extracted as independent microservice (own DB, own queue)
  ✅ Notification service extracted as independent microservice
  ✅ GPS ingestion service: dedicated high-write optimised service
  ✅ TimescaleDB for GPS time-series (automatic compression + fast range queries)
  ✅ Elasticsearch for full-text search and analytics
  ✅ Multi-region deployment: Mumbai (primary) + Singapore (replica)
  ✅ CDN with geo-routing (users served from nearest PoP)
  ✅ Event sourcing for dispatch audit trail (append-only event log)
  ✅ Chaos engineering (Chaos Monkey) for resilience testing
  ✅ Database sharding by geographic region

Performance at Tier 4:
  API: ~50,000 req/s
  PRDE: handles 5,000 concurrent active dispatches
  GPS: 10,000,000 location updates/minute
```

### Scaling Principles That Enable Zero-Redesign Growth

| Design Decision | Tier 1 Value | Scales to |
|----------------|-------------|-----------|
| Stateless API servers | Single process | 100+ pods |
| BullMQ queue-based PRDE | In-process workers | Independent microservice |
| Repository pattern | One DB | Swap to read replica, then sharding |
| PostGIS GIST indexes | 100 drivers | 100,000 drivers |
| Redis-first GPS cache | 100 updates/min | 10M updates/min |
| Modular monolith | Single deploy | Per-module microservice extraction |
| Event emission pattern | In-process | Cross-service event bus |
| Date-partitioned GPS table | Small dataset | Petabyte-scale with partition drop |

---

## Architecture Decision Records

### ADR-001: Modular Monolith over Microservices at MVP
**Status**: Accepted
**Date**: August 2026
**Context**: Team size is small; need MVP velocity. Microservices add operational complexity.
**Decision**: Build modular monolith with clean domain boundaries. Each module = future microservice.
**Consequences**: Faster MVP; zero redesign needed to extract services at Tier 3+.

### ADR-002: BullMQ + Redis for All Async Processing
**Status**: Accepted
**Context**: PRDE requires delayed jobs, retry logic, job uniqueness, and monitoring.
**Decision**: BullMQ as the single job queue solution for all async work.
**Consequences**: Redis dependency; excellent DX; Bull Board UI for job monitoring.

### ADR-003: PostGIS for Geospatial Operations
**Status**: Accepted
**Context**: PRDE needs sub-second radius queries over thousands of driver locations.
**Decision**: PostgreSQL + PostGIS extension with GIST spatial indexes.
**Consequences**: O(log n) radius queries; co-located with main DB; no additional geo service.

### ADR-004: RS256 Asymmetric JWT
**Status**: Accepted
**Context**: Future microservices must verify tokens independently.
**Decision**: RS256 — private key signs (API server only), public key verifies (any service).
**Consequences**: No shared secret risk; future-proof for distributed verification.

### ADR-005: Flutter for Both Mobile Apps
**Status**: Accepted
**Context**: Two separate apps needed (Driver + Owner); limited mobile engineering bandwidth.
**Decision**: Flutter — one codebase, shared core libraries, separate feature modules.
**Consequences**: ~70% code sharing; single Dart team manages both; consistent UX.

### ADR-006: OpenStreetMap over Google Maps
**Status**: Accepted
**Context**: Google Maps pricing scales unpredictably; vendor lock-in concern.
**Decision**: OSM tiles + flutter_map + Nominatim (geocoding) + OSRM (routing).
**Consequences**: Zero per-request map cost; self-hostable at scale; OSM data quality requires monitoring.

### ADR-007: Prisma ORM with PostGIS raw queries
**Status**: Accepted
**Context**: Type safety and migration management needed; PostGIS requires raw SQL.
**Decision**: Prisma for all standard queries; `$queryRaw` with tagged templates for PostGIS.
**Consequences**: Best of both: type safety + geospatial power; no raw SQL for injection risk.

### ADR-008: Refresh Token Rotation + Reuse Detection
**Status**: Accepted
**Context**: Long-lived refresh tokens are high-value theft targets.
**Decision**: Rotate on every use; store SHA-256 hash; detect reuse → revoke all tokens.
**Consequences**: Stolen tokens expire after one use; automatic breach detection and session termination.

---

## Deployment Readiness Checklist

### 🔐 Security
- [ ] TLS 1.3 enforced on all endpoints; HTTP → HTTPS redirect active
- [ ] JWT private key (4096-bit RSA) stored in secrets manager (not env file)
- [ ] CORS whitelist configured — no wildcard `*` in production
- [ ] Helmet.js security headers: HSTS, CSP, X-Frame-Options, X-Content-Type-Options
- [ ] Rate limiting enabled on all public and authenticated endpoints
- [ ] Admin accounts have 2FA enabled (TOTP)
- [ ] Penetration test completed before launch
- [ ] S3 bucket is private — no public access policy
- [ ] All file uploads: MIME type whitelist + 5MB size limit enforced
- [ ] SQL injection test: all Prisma queries are parameterised

### 🗄️ Database
- [ ] All Prisma migrations applied (`prisma migrate deploy`)
- [ ] PostGIS extension installed and verified on production DB
- [ ] GIST spatial index on driver_current_locations.location
- [ ] All FK columns have B-tree indexes
- [ ] Read replica provisioned and Prisma read replica URL configured
- [ ] PgBouncer connection pool configured (pool_mode = transaction)
- [ ] Automated backup: every 6 hours, 30-day retention
- [ ] Long-running query timeout: 30 seconds
- [ ] DB partition cron for driver_locations monthly rotation tested

### ⚡ Performance
- [ ] API response time benchmarked: p95 ≤ 200ms under 500 concurrent users
- [ ] PRDE cycle processing benchmarked: ≤ 5 seconds end-to-end
- [ ] GPS ingestion throughput: ≥ 10,000 updates/minute
- [ ] Redis cache hit rate ≥ 90% for driver location queries
- [ ] N+1 queries eliminated (Prisma query logging reviewed)
- [ ] DB slow query log reviewed — no queries > 100ms

### 📊 Monitoring & Observability
- [ ] Winston structured JSON logging configured for all services
- [ ] Log aggregation: Loki (self-hosted) or CloudWatch (managed)
- [ ] Prometheus metrics endpoint `GET /metrics` active
- [ ] Grafana dashboards: API latency, error rate, PRDE cycle health, GPS throughput
- [ ] Health check endpoint `GET /health` returns service + DB + Redis status
- [ ] Uptime monitor configured (15-min check interval)
- [ ] Alert: error rate > 1% → PagerDuty
- [ ] Alert: PRDE dispatch job failed → immediate admin notification
- [ ] Alert: DB connection pool exhausted → immediate alert
- [ ] Alert: Redis unavailable → immediate alert

### 🚀 CI/CD
- [ ] GitHub Actions CI: lint → validate schema → test → coverage on every PR
- [ ] Branch protection: main requires 2 approvals + CI pass
- [ ] Branch protection: staging requires 1 approval + CI pass
- [ ] Automated DB migration in staging deploy pipeline
- [ ] Zero-downtime deployment (K8s rolling update or PM2 graceful reload)
- [ ] Smoke test suite runs post-deploy
- [ ] Rollback procedure documented and tested

### 📱 Mobile Apps
- [ ] iOS and Android builds tested on physical devices
- [ ] Background location permission handling (Android foreground service)
- [ ] FCM token refresh on app startup implemented
- [ ] Push notification permission flow handles denial gracefully
- [ ] App functions on 2G/3G network (timeout: 15 seconds)
- [ ] Offline state handled: no crashes, clear error messages
- [ ] SSL pinning considered for production builds

### 📄 Documentation
- [ ] OpenAPI 3.0 spec complete and validated
- [ ] All 18 modules documented with endpoint descriptions
- [ ] README updated with setup + deployment instructions
- [ ] Architecture diagrams (HLD, LLD, PRDE) in docs/
- [ ] Runbook: PRDE manual override procedure
- [ ] Runbook: DB failover procedure
- [ ] Incident response playbook documented
- [ ] CODEOWNERS file configured

---

*RDA-ARCH-2026-002 v1.0.0 | Phase 2 Architecture Blueprint — Complete*
*Next Phase: Phase 3 — Database Schema Design & Prisma Implementation*
