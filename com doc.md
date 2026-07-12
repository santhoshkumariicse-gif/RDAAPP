# RDA Acting Driver Booking Platform — Comprehensive Technical Documentation
This documentation serves as the complete technical guide for the **RDA (Lorry Driver Booking Platform)**. It outlines the system architecture, database modeling, backend/frontend/mobile implementations, deployment setups, testing configurations, and security protocols.

---

## 1. Executive Summary & Core Workflows

The **RDA Platform** is a full-stack logistics solution designed to connect **Lorry Owners** and **Acting Drivers**. The system coordinates real-time availability, direct driver booking, profile approvals, wallet/payment transactions, and telemetry logs.

Originally scaffolded with a complex load-matching bidding system, the codebase has been successfully refactored to a direct **Unified Bookings Architecture**. The bidding and load offer systems are fully deprecated and deleted across the API, web dashboard, and mobile applications.

### Unified Booking Lifecycle Workflows
1. **Lorry Owners**:
   - Register their company profiles and add Lorry assets to their fleet dashboard.
   - Search for nearby approved drivers matching criteria (license requirements, years of experience, schedule availability).
   - Initiate direct driver bookings for specific dates, routes, and negotiated daily rates.
2. **Acting Drivers**:
   - Register their profile, license details, and schedule availability.
   - Wait for Admin approval. Once approved, their profiles appear in search results.
   - View pending booking requests on their home screen.
   - Move booking status through the state machine: `pending` $\rightarrow$ `confirmed` $\rightarrow$ `in_progress` $\rightarrow$ `completed` (or `cancelled`).
3. **Admins**:
   - Audit and approve new driver profiles before they go live.
   - Monitor platform activity, manage bookings, review transactions, and handle system configurations.

---

## 2. Directory Structure (Monorepo Layout)

The project is structured as a monorepo containing distinct directories for client-side code, backend systems, local simulation, testing, and deployment pipelines.

```text
RDA/
├── backend/                       # Node.js Express server with Prisma ORM
│   ├── prisma/                    # SQLite (dev) / PostgreSQL (prod) schemas & migrations
│   └── src/                       # Source files (controllers, routes, middlewares, services)
├── frontend/                      # React 18, Vite, Tailwind CSS (Web Dashboard / Capacitor)
│   ├── src/                       # Components, context, pages, API integrations
│   └── android/                   # Capacitor-generated Android native integration
├── mobile/                        # Flutter 3.x, Riverpod state management (Native Mobile App)
│   ├── lib/                       # Feature-first Dart logic (auth, home, bookings, drivers)
│   └── android/                   # Native Android setup, Keystores, and build files
├── local-api-tester/              # Standalone API proxy & mock server for local testing
│   ├── backend/                   # Express proxy to bypass CORS and simulate endpoints
│   └── frontend/                  # React dashboard for visual API requests
├── k6/                            # Load and stress testing scripts using k6
├── docs/                          # Detailed system design, checklists, and security reports
├── postman/                       # Postman Collections and environment exports
├── scripts/                       # Generic provisioning and docker helper scripts
├── docker-compose.yml             # Local multi-service orchestration (Postgres, Web, API)
└── com doc.md                     # This comprehensive documentation file
```

---

## 3. High-Level System Architecture

The platform follows a classic client-server cloud-connected architecture optimized for lightweight execution and security limits.

```mermaid
flowchart TB
  subgraph clients [Clients]
    Flutter[Flutter Mobile App - Riverpod]
    React[React Web App / Capacitor]
  end

  subgraph cloud [Cloud Hosting (VPS / Docker)]
    AppService[Node.js Linux Container]
    PG[(PostgreSQL Database)]
    Monitor[Winston / Morgan Logger]
    Storage[Cloudinary / Local Storage]
  end

  subgraph external [Third-Party Integrations]
    Gemini[Google Gemini AI - Customer Support]
    Stripe[Stripe Checkout]
    FCM[Firebase Cloud Messaging - Push Alerts]
  end

  Flutter -->|HTTPS REST / WebSockets| AppService
  React -->|HTTPS REST / WebSockets| AppService
  
  AppService --> PG
  AppService --> Monitor
  AppService --> Storage
  AppService --> Gemini
  AppService --> Stripe
  AppService --> FCM
```

### Core Architecture Components

| Component | Technology Stack | Operational Responsibility |
| :--- | :--- | :--- |
| **Backend API** | Node.js, Express, Socket.io, Prisma ORM | Exposes REST APIs, verifies custom JWTs, operates database transactions, streams chat/location updates. |
| **Web Client** | React 18, Vite, Tailwind CSS, Recharts | Primary portal for Fleet/Lorry Owners and Admins; includes hybrid Capacitor build capabilities. |
| **Mobile Client** | Flutter 3.x, Dart, Riverpod, Dio | Main UI for drivers on the road; handles offline caching, location tracking, and camera image capture. |
| **Database** | PostgreSQL 16 + SQLite (development) | Stores profiles, booking states, financial ledgers, and application event audits. |
| **Storage CDN** | Cloudinary / Local Directory | Securely houses driver profile photos, vehicle registrations, and proof-of-delivery uploads. |
| **AI Subsystem** | Google Gemini AI (`@google/genai` SDK) | Powers the interactive customer support bot via prompt-engineered agent instructions. |
| **Orchestration** | Docker & Docker-Compose | Unifies local databases and development servers inside modular containers. |

---

## 4. Database Schema & Data Models (Prisma)

The application utilizes **Prisma ORM** for database interaction, mapping relationships dynamically. Below is an overview of the key database entities defined in [schema.prisma](file:///c:/Users/santh/Downloads/RDA/backend/prisma/schema.prisma):

```mermaid
erDiagram
  USER ||--|| DRIVER : "has a profile"
  USER ||--|| LORRY_OWNER : "has a profile"
  USER ||--|| WALLET : "owns"
  USER ||--o{ AUDIT_LOG : "triggers"
  LORRY_OWNER ||--o{ LORRY : "registers"
  LORRY_OWNER ||--o{ BOOKING : "creates"
  DRIVER ||--o{ BOOKING : "accepts"
  DRIVER ||--|| AVAILABILITY : "declares"
  LORRY ||--o{ BOOKING : "assigned to"
  WALLET ||--o{ TRANSACTION : "records"
```

### Models Reference

1. **User**: Standard user account record. Handles authentication fields, email verification state, terms and privacy acceptance history, roles (`driver`, `owner`, `admin`), and status toggles.
2. **Driver**: Extends the `User` schema. Captures license credentials (`licenseNumber`, type enums `HGMV`, `MGV`, `Trailer`, `CEV`, `HazMat`), base geolocation JSON, years of experience, rating aggregations, and live coordinates tracking.
3. **LorryOwner**: Extends the `User` schema. Houses company details, tax registration codes, address fields, and contact information.
4. **Lorry**: Stores truck details, load capacities, make/model, and license requirements (`requiredLicense` type matching driver license type requirements).
5. **Booking**: Manages bookings with dates, pricing (`agreedRate`, total fees, commission deduction, final payouts), cargo data, pickup/drop-off JSON locations, status enums (`pending`, `confirmed`, `in_progress`, `completed`, `cancelled`), and cancellation details.
6. **Availability**: Links to the `Driver` record. Specifies schedule calendars, blocked dates, and extra duty shifts.
7. **Wallet & Transaction**: Maintains cash ledgers for users. Tracks booking fees, credits, payouts, and withdrawals.
8. **AuditLog**: Implements continuous logging for compliance tracking, severity categorization, user IPs, actions, and browser user-agents.
9. **Otp**: Temporary storage for OTP SMS verification flows.
10. **TokenBlacklist**: Manages invalidated JWT tokens during user logout actions.

---

## 5. REST API Endpoints Specification

All endpoints are prefixed with `/api` and enforce CORS, JSON sanitization, and rate limits.

### 5.1 Authentication Module (`/api/auth`)
*   `POST /register`: Registers user details (name, phone, role, terms/privacy versions) and seeds initial database structures.
*   `POST /login`: Validates password credentials, confirms email verification, checks role restrictions, and issues JWT access tokens.
*   `POST /register-mobile`: Initiates SMS OTP signup.
*   `POST /verify-otp`: Validates OTP code, creating and logging in the user.
*   `POST /login-mobile`: Initiates SMS OTP login.
*   `POST /verify-login-otp`: Validates login OTP and issues a JWT token.
*   `POST /forgot-password`: Generates reset tokens and transmits password recovery emails.
*   `PUT /reset-password/:token`: Verifies token limits and persists new passwords.
*   `POST /logout`: Invalidator route. Places the user JWT in the blacklist.
*   `GET /me`: Fetches the caller user context.
*   `PUT /change-password`: Modifies password credentials.
*   `POST /avatar`: Uploads and compresses profile pictures. Restricts size to 1MB and inspects magic file bytes.

### 5.2 Booking Management (`/api/bookings`)
*   `POST /`: Initiates a booking (Owner only). Validates that the driver is approved, checks that the driver does not have overlapping booking dates, and logs the transactions.
*   `GET /:id`: Retrieves detailed booking records, visible to the owner, driver, or admin.
*   `PUT /:id/confirm`: Driver shifts booking status from `pending` to `confirmed`.
*   `PUT /:id/start`: Driver starts the booking (status shifts to `in_progress`).
*   `PUT /:id/cancel`: Owner, driver, or admin cancels the booking. Automatically reverses wallet holds.
*   `PUT /:id/complete`: Driver finishes the booking. Triggers payment releases.
*   `POST /:id/review`: Owner creates a rating and review for the driver.

### 5.3 Administrative Panel (`/api/admin`)
*   `GET /stats`: Aggregates active booking totals, driver applications, and user sign-ups.
*   `GET /users`: Paginated search filters across all registered profiles.
*   `PUT /users/:userId/toggle-status`: Blocks or unblocks user accounts.
*   `GET /bookings`: Search database history of all bookings.
*   `GET /analytics`: Detailed summaries on revenue generation and trip durations.
*   `GET /all-data`: Returns full diagnostic dump of backend records for system audits.

### 5.4 AI Support Chatbot (`/api/chat`)
*   `POST /`: Connects with Google Gemini AI. Passes context systems, user message, and conversation history, delivering friendly support responses.

### 5.5 Financial Ledger & Wallets (`/api/wallet` & `/api/payment`)
*   `GET /`: Fetches current wallet balances.
*   `GET /transactions`: Lists credit/debit transaction histories.
*   `POST /add-funds`: Credits wallet funds (mocked or via payment integration).
*   `POST /withdraw`: Transfers wallet balances to linked external bank accounts.
*   `POST /payment/create-checkout-session`: Generates a Stripe billing checkout session.
*   `POST /payment/webhook`: Direct endpoint for handling Stripe status updates.

---

## 6. Express.js Backend Service Details

The backend service is built on **Node.js** and **Express.js**, employing Prisma to connect with PostgreSQL (or local SQLite).

### Key Architectural Configurations:
1.  **Security Headers & CORS**: Uses `helmet` to mitigate scripting vulnerabilities. CORS is configured to read origins from the `CLIENT_URLS` environment variable, blocking unauthorized endpoints.
2.  **Request Protection Middleware**: Custom validation schemas enforce limit limits of 10KB on payloads, sanitize queries against NoSQL/SQL injections, and block potential cross-site scripting inputs.
3.  **Global Error Handling**: Centralizes error parsing. Replaces server crashes with sanitized JSON response objects.
4.  **Legacy MongoDB Compatibility**: Since the system was migrated from MongoDB, a database middleware interceptor captures out-going queries and mirrors the `id` field into `_id` to ensure compatibility with older clients without refactoring data structures.
5.  **Gemini AI Support Bot Integration**: The chatbot is implemented using the official `@google/genai` library and `gemini-1.5-flash` model. Prompts are injected dynamically to guide the chatbot on pricing details, support contact emails, and platform features.
6.  **Upload Rules**: Uses `multer` with custom validation to enforce a strict **1MB file limit** and executes **magic byte inspections** (checking file signatures like JPG, PNG) using the `file-type` library, uploading to Cloudinary or local filesystems.

---

## 7. React Web Dashboard (Frontend)

The frontend is a single-page application (SPA) created via React 18, Vite, and Tailwind CSS.

### Key Pages & Features:
*   **Owner Dashboard**: Fleet owner command screen. Visualizes booking schedules, registers new trucks, searches for active drivers, and tracks balance sheets.
*   **Driver Dashboard**: Driver overview screen. Lists assignments, details route metrics, and displays earnings graphs.
*   **Admin Panel**: Allows administrators to approve pending drivers, configure commission scales, review audit trails, and manage database records.
*   **Recharts Data Visualizations**: Renders booking trends, financial metrics, and driver utilization charts.
*   **Capacitor Integration**: The frontend is pre-configured with Capacitor. Running `npm run build:mobile` generates a compiled client build and synchronizes it directly with the native Android wrapper in `frontend/android/`.

---

## 8. Flutter Mobile Application

The mobile app is a native Flutter codebase designed to manage mobile-first driver and owner workflows.

### Structure & Modules
*   **Core Config**: Set up in [app_config.dart](file:///c:/Users/santh/Downloads/RDA/mobile/lib/core/config/app_config.dart), referencing `apiBaseUrl` via environment configurations or falling back to local host addresses.
*   **State Management (Riverpod)**: Captures session lifecycles, user authentication, and booking lists dynamically without rebuild lag.
*   **Networking Client (Dio)**: Includes a global interceptor that automatically attaches user JWT credentials to requests and catches 401 token expiry failures.
*   **Image Compression**: Employs `flutter_image_compress` to automatically downscale photos captured by drivers to a maximum of 1024x1024 pixels at 80% quality *before* transmitting them over the network.
*   **Secure Storage**: Uses `flutter_secure_storage` to write sensitive tokens to encrypted Android Keystores or iOS Keychains.
*   **Native Build Hardening**: Configured with a `release.keystore` to sign binary outputs and utilizes ProGuard obfuscation to protect compiler logic.

---

## 9. Infrastructure, Environment & CI/CD

### Docker Compose Local Orchestration
The monorepo contains a [docker-compose.yml](file:///c:/Users/santh/Downloads/RDA/docker-compose.yml) file to provision:
1.  **Postgres Database (v15)**: Port mapped to 5432 with volume mapping to maintain persistent storage.
2.  **Express Backend API**: Built from source, running on Port 5000 with links to the Postgres database.
3.  **Vite React Frontend**: Mounted inside Nginx, mapped to Port 5173.

### PowerShell & Bash Deployment Scripts
The `/scripts` folder provides automation helpers:
*   `build-apk.ps1`: Automated build compiler for Android releases.
*   `setup-local-db.ps1`: Pre-seeds schema tables and tests mock data records.
*   `start-cloudflared-tunnel.ps1`: Configures a Cloudflare Tunnel to expose local development ports to external mobile clients.

### GitHub Actions Workflow (`.github/workflows/rda-android.yml`)
Runs tests and builds binaries on project pushes:
1.  Downloads dependencies and spins up analysis tools (`flutter analyze`).
2.  Runs all unit and widget tests.
3.  Compiles optimized release APKs (`flutter build apk --release`).
4.  Uploads build artifacts and publishes releases on tags.

---

## 10. QA & Testing Matrix

### 10.1 Automated Testing

*   **Unit Tests**: Located in `mobile/test/app_repository_test.dart`. Validates user registration, password changes, booking creation, conflicting schedules rejection, and token verification.
*   **Widget Tests**: Verifies UI components (such as login dialogs, buttons, and dashboard navigation) render correctly.
*   **Integration Tests (`booking_flow_test.dart`)**: Automates End-to-End user journeys (such as booking creation, status progression, and database checks) on active emulators.
*   **Load Testing (`k6/`)**: Simulated load scripts verify that API response times and throughput remain stable under peak transaction loads.
*   **Postman Collection (`postman/`)**: Pre-configured JSON request structures map authentication steps, dashboard lists, and transaction workflows for manual API testing.

---

## 11. Developer Local Setup Guide

Follow these steps to run the complete monorepo local environment:

### Prerequisites
*   Node.js (v18+)
*   Flutter SDK (3.x+) & Android Studio
*   Docker & Docker Compose

### 1. Backend Setup
```bash
cd backend
npm install
# Create local .env from .env.example
npm run prisma:generate
npm run db:migrate
npm run seed
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### 3. Local Docker Orchestration (Alternative)
```bash
docker-compose up --build
```

### 4. Running the Flutter App
Make sure your Android Emulator is running, then execute:
```bash
cd mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api
```

---

## 12. Architectural Gaps & Technical Recommendations (Critique)

Based on the audit of the current implementation, here are the top recommendations for production readiness:

1.  **Mobile Caching & Offline Support**: Mobile drivers operate in areas with fluctuating internet connections. Implementing a local SQLite/Hive database inside the Flutter app will cache active bookings and allow updates to sync when back online.
2.  **Real-Time Location Tracking**: Replace polling queries with WebSockets to stream live driver location updates to owners during an active booking.

---

## 13. Production Deployment Guide
For complete setups, connection pooling rules, deployment instructions, environment setups, and cost analyses, see the detailed [Zero-Cost Infrastructure Migration Report](file:///c:/Users/santh/Downloads/RDA/docs/ZERO_COST_MIGRATION.md).
