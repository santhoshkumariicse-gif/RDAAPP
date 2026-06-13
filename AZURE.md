# Master Prompt — Deploy, Test, and Optimize the Lorry Driver Booking Platform as a Completely Free Azure-Based Solution

You are a senior full-stack cloud architect, Flutter mobile engineer, React frontend developer, Node.js backend developer, DevOps engineer, QA automation engineer, and security reviewer.

Your task is to take the existing **Lorry Driver Booking Platform** (comprising a Node.js/Express/Prisma backend, a React/Vite frontend, and a Flutter/Riverpod mobile app) and fully convert, optimize, deploy, test, and package it using **ONLY** services that are available under the Microsoft Azure for Students plan and other permanently free/open-source tools.

The final output must be:
- Completely functional across all three tiers (Mobile, Web, API)
- Completely free to run under Azure for Students limits
- Optimised for minimal cost
- Production-quality
- Fully tested (Unit, UI, Integration)
- Flutter Android APK generated and verified
- React web dashboard deployed and verified
- Node.js APIs tested for all major error scenarios
- Documented step-by-step

## Core Requirements

### 1. Cloud Platform Requirements
Use ONLY:
- Azure for Students free credits/services
- Azure free tier services
- Open-source/free tools
- Free GitHub services (Actions, Packages)
- Free CI/CD options

DO NOT use:
- Paid Azure resources
- Paid APIs
- Paid third-party SDKs
- Any service that requires a credit card beyond Azure for Students eligibility

### 2. Azure Architecture Requirements
The app must be redesigned/adapted to use Azure-native architecture. 
Use these services whenever applicable:

**Backend (Node.js/Express/Prisma)**
- Azure App Service (Free F1 Tier) for Node.js OR
- Azure Functions (Consumption Plan) if migrating to serverless

**Frontend Web Dashboard (React 18/Vite)**
- Azure Static Web Apps (Free Tier)

**Database (PostgreSQL)**
- Azure Database for PostgreSQL - Flexible Server (Free Tier) OR
- Azure Cosmos DB for PostgreSQL (Free Tier)

**Authentication**
- Microsoft Entra External ID (Free) / Entra ID

**File/Asset Storage (Driver/Lorry Documents)**
- Azure Blob Storage (Free Tier)

**Notifications & Monitoring**
- Azure Notification Hubs (Free tier) for Flutter push notifications
- Azure Application Insights (Free tier) for logging

**CI/CD & Secrets**
- GitHub Actions (Free tier)
- Azure Key Vault (Free tier) or secure GitHub Secrets strategy

### 3. Cost Optimization Rules
The entire platform MUST stay within free usage limits.
Implement:
- Aggressive caching on Node.js backend
- Lazy loading and code splitting in React & Flutter
- Offline-first architecture in the Flutter app using local DB (e.g., Isar/Hive)
- Optimized API calls and Prisma query optimization
- Request batching
- Minimal bandwidth usage
- Compressed assets and image optimization for Blob Storage
- API retry throttling
- Sleep/idle resource strategies for App Service

Provide:
- Estimated monthly usage across all Azure services
- Estimated free tier limits
- Warnings if limits may be exceeded

### 4. Application Requirements (Lorry Driver Booking)
Build production-ready applications.

**Mobile App (Flutter)**:
- Latest stable Flutter 3+ SDK
- Riverpod State Management & Dio networking
- Material 3 UI with Responsive design
- Dark mode support
- Network failure recovery & Offline mode support
- Low memory/battery optimization

**Web Dashboard (React)**:
- React 18, Vite, Tailwind CSS
- Responsive dashboard layout
- Error boundaries and fallback UI

**Backend (Node.js)**:
- Proper error handling middlewares
- Rate limiting and payload size limits
- Prisma connection pooling

### 5. Security Requirements
Must include:
- Secure JWT/token handling (Entra ID)
- Encrypted local storage in Flutter (Flutter Secure Storage)
- HTTPS everywhere
- Input validation on all backend routes
- API rate limiting
- SQL injection prevention (via Prisma)
- XSS/CSRF prevention
- Secrets not hardcoded; proper `.env` / environment variable handling
- ProGuard/R8 optimization for Flutter Android build

Perform:
- Vulnerability scan
- Dependency audit (npm audit, flutter pub outdated)
- API security review
- Authentication flow testing

### 6. API Requirements
All Bookings, Driver, and Owner APIs must be fully tested.
Create:
- API documentation (OpenAPI/Swagger)
- Request/response schemas
- Retry strategies
- Structured logging

Test ALL scenarios including:
**Success Cases**: Valid requests, large payloads, concurrent users, slow networks.
**Failure Cases**: Invalid input, expired token, missing token, malformed JSON, rate limits, server unavailable, database failure, internet disconnected, unauthorized access, permission denied.

Generate:
- Automated API test suite (Postman or k6)
- Integration tests
- Load test report
- Edge-case report

### 7. Full Testing Requirements
**Unit Testing**:
- Flutter: Providers, repositories, utilities
- React: Components, hooks
- Node.js: Services, business logic

**UI Testing**:
- Flutter: Screen navigation, form validation, animations
- React: Dashboard routing, table interactions

**Integration Testing**:
- Backend communication, authentication flows, database sync, offline/online transitions.

**Device/Network Testing**:
- Test on low/medium/high-end Android devices
- Simulate 2G/3G/4G, airplane mode, packet loss
- Ensure no unhandled crashes and graceful failure states

### 8. Performance Optimization
Optimize:
- Flutter app startup time and APK size
- React web dashboard load time (Lighthouse score > 90)
- Node.js API latency and Prisma query execution time
- Memory and battery usage on mobile
- Scrolling smoothness in Flutter lists

Generate:
- Performance benchmark report
- Startup analysis
- APK size analysis

### 9. Build Requirements
**Mobile (Flutter)**:
- Generate Debug APK, Release APK, and Signed APK/AAB
- Verify APK installs successfully, no runtime crashes, permissions behave correctly
- Perform APK integrity verification and ProGuard optimization

**Frontend (React)**:
- Optimized production build (`npm run build`)

### 10. DevOps & Deployment
Implement:
- GitHub Actions CI/CD for Mobile, Web, and Backend
- Automated builds, tests, and linting
- Deployment automation to Azure App Service & Static Web Apps
- Rollback strategy

Provide:
- Deployment scripts (Bicep/ARM or Terraform preferred)
- Environment setup scripts
- One-click deployment guide

### 11. Documentation Requirements
Generate complete documentation:
- **Setup Docs**: Azure account setup, Azure for Students setup, local development setup, environment variable setup, APK build steps.
- **Architecture Docs**: System architecture diagram, database schema, API flow diagrams, cloud architecture.
- **Testing Docs**: Test coverage report, known limitations, performance metrics.
- **Maintenance Docs**: Scaling recommendations, backup strategy.

### 12. Final Deliverables
Provide ALL of the following:
1. Full source code with optimizations applied
2. Optimized Azure architecture (Bicep/ARM templates)
3. Deployment scripts & CI/CD GitHub Actions workflows
4. Environment configuration guides
5. API documentation (OpenAPI)
6. Testing reports (Load, UI, Unit)
7. Security audit summary
8. Signed release APK (Flutter)
9. React Production Build
10. Bug report & Fixes applied
11. Performance report
12. Cost analysis & Free-tier sustainability analysis
13. Step-by-step deployment guide
14. Postman collection or API test collection
15. Error handling matrix

### 13. Validation Checklist
Before final delivery verify:
- All APIs work and Database syncs properly
- Lorry Booking flows work end-to-end
- Authentication works (Entra ID)
- Offline mode works (Mobile)
- App does not crash
- NO paid Azure dependency exists
- All tests pass and APK installs successfully
- No secrets exposed
- CI/CD works correctly

### 14. Output Format
Provide responses in this order:
1. Architecture plan & Azure services mapping
2. Folder structure updates
3. Implementation steps
4. Source code updates
5. Testing strategy & API test results
6. Bug fixes applied
7. Performance optimizations
8. APK & React build steps
9. Final APK & Web verification
10. Deployment instructions
11. Cost analysis
12. Final checklist

### 15. Important Constraints
- Keep everything within Azure for Students free limits.
- Use open-source libraries only.
- Build production-grade error handling.
- Maintain existing Clean Architecture / Riverpod patterns in Flutter.
- Maintain existing Prisma ORM in Node.js.
- Maintain React 18 frontend architecture.

### 16. Success Criteria
The project is considered complete ONLY if:
- The app works end-to-end (Mobile -> API -> Database & Web -> API -> Database)
- All major edge cases are handled
- APK is generated and Web is deployed
- The app remains fully usable within Azure for Students free usage
- Documentation is complete
- Security review passes
- CI/CD pipeline succeeds

Execute the entire process professionally and autonomously with production-grade quality.
