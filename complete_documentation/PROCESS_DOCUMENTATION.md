# Complete Process Documentation

This document outlines the end-to-end lifecycle and developmental phases of the **LoadMatch (LorryBook)** platform. It details the initial folder creation, core development, and the subsequent phases of security hardening and scalability optimizations.

---

## Phase 1: Project Scaffolding & Folder Creation

The platform was structured into a monorepo containing three distinct applications. The folder structure was created to enforce separation of concerns between the API, the web dashboard, and the mobile application.

```text
lorry-driver-booking/
├── backend/                  # Node.js, Express, Prisma (PostgreSQL)
├── frontend/                 # React 18, Vite, Tailwind CSS (Web Dashboard)
├── mobile/                   # Flutter 3.x, Riverpod (Mobile App)
├── docs/                     # System architecture, deployment, and testing docs
├── artifacts/                # Build outputs (e.g., release APKs)
└── docker-compose.yml        # Orchestration for local development
```

### Initialization Steps
1. **Backend**: Scaffolded using `npm init`. Configured Express.js and integrated Prisma ORM to map out the PostgreSQL schema (Users, Drivers, LorryOwners, Lorries, Bookings).
2. **Frontend**: Initialized via `npm create vite@latest frontend --template react`. Configured Tailwind CSS for styling and React Router for navigation.
3. **Mobile**: Created using `flutter create mobile`. Structured the `lib` folder into a feature-first architecture (`features/auth`, `features/home`) and `core` utilities.

---

## Phase 2: Core Feature Implementation

During this phase, the foundational business logic was implemented.

### Backend API
- **Auth**: Implemented JWT-based authentication and role-based access control (Admin, Driver, Owner).
- **Bookings**: Created endpoints for owners to request drivers, and for drivers to accept/reject and complete trips.
- **Analytics**: Developed aggregation queries to provide dashboards for admins and owners.
- **File Uploads**: Integrated `multer` for handling profile/avatar uploads.

### Web Dashboard (Frontend)
- Built interactive dashboards using `Recharts` to visualize booking trends and wallet balances.
- Created forms for registering lorries and booking acting drivers.

### Mobile App (Flutter)
- Implemented state management using `Riverpod`.
- Connected to the backend API via a custom `Dio` client with JWT interceptors.
- Developed real-time notification handling using Firebase Cloud Messaging (FCM).

---

## Phase 3: Technical Debt Cleanup & Database Migration

As the project evolved, legacy configurations were pruned to ensure a clean production environment.
- **Database Standardization**: The legacy MongoDB migration scripts (`migrate-mongo-to-postgres.js`) and Mongoose schema models (`src/models`) were completely deleted.
- **Dependency Purge**: `mongodb` and `mongoose` dependencies were uninstalled from `backend/package.json`. The platform now operates entirely on PostgreSQL via Prisma.

---

## Phase 4: Security Hardening

To transition from a development state to a production-ready state, several security protocols were enforced.

### 1. Android Keystore Setup
- Generated a `release.keystore` to cryptographically sign the Android APK.
- Integrated the keystore into `mobile/android/app/build.gradle.kts` via a `key.properties` configuration file.
- Enabled ProGuard (`isMinifyEnabled = true`) to obfuscate the Android bytecode and shrink resources.

### 2. Entra ID (Azure AD) Authentication
- Deprecated the use of static `JWT_SECRET` fallbacks.
- Refactored `backend/src/middleware/auth.js` to strictly enforce **JWKS (JSON Web Key Set)** token validation against Microsoft Entra ID.

### 3. Vulnerability Patching
- Executed continuous `npm audit fix --force` processes to resolve High and Critical CVEs in dependencies like `uuid`, `nodemailer`, and `protobufjs`.
- Migrated mobile token storage from `shared_preferences` (plaintext XML) to `flutter_secure_storage` (encrypted Keystore/Keychain).

---

## Phase 5: Scalability & Cost Controls

To ensure the platform can scale without incurring exponential infrastructure costs, we implemented strict resource limits.

- **Client-Side Compression**: Integrated `flutter_image_compress` into the Flutter app (`ImageUtils.compressImage`). All images are downscaled to a maximum of 1024x1024 pixels at 80% quality *before* being transmitted over the network.
- **Server-Side Limits**: Configured `multer` in `backend/src/middleware/upload.js` to rigidly reject any incoming files larger than 1MB.
- **Telemetry Optimization**: Modified Azure App Insights logging inside `backend/host.json` to only emit `Warning` and `Error` logs, preventing excessive billing for standard `Information` telemetry.

---

## Phase 6: Future Roadmap (Production V2)

As documented in the architecture guidelines, the next phases of scale will introduce:
1. **PostgreSQL Read Replicas**: To offload heavy dashboard analytical queries from the primary transactional database.
2. **Redis Caching**: To cache driver geo-locations and session tokens, drastically reducing the query load on PostgreSQL.
3. **Kubernetes Orchestration**: Splitting the monolithic Express server into microservices (e.g., Auth Service, Booking Service, Notification Service) managed via AKS (Azure Kubernetes Service).
