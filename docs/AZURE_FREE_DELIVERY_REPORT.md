# Azure for Students Delivery Report (Free-Tier Only)

## 1) Architecture Plan

- Client: existing React + Capacitor Android app (offline-first cache + retry + timeout handling).
- API: Node.js/Express backend hosted on Azure Functions (Consumption) using `@azure/functions` adapter in a migration phase, or Azure App Service F1 for simpler lift-and-shift.
- Data: offline-first local storage on device plus server persistence in Azure Cosmos DB free tier (or existing PostgreSQL only for local/dev).
- Files: Azure Blob Storage (hot tier, lifecycle cleanup policy for old uploads).
- Auth: Microsoft Entra External ID (free limits) + backend-issued short-lived JWT access token.
- Observability: Application Insights (sampling enabled) + structured JSON logs.
- Secrets: Key Vault free tier in cloud, `.env` only for local development.

## 2) Azure Services Mapping

| Capability | Selected free option | Reason |
|---|---|---|
| API compute | Azure Functions Consumption | Pay-per-use, strongest free sustainability |
| Auth | Entra External ID free tier | Native Microsoft identity, no paid SDK |
| Primary DB | Cosmos DB free tier (serverless/free RU) | Predictable free envelope, JSON model friendly |
| File storage | Blob Storage free tier | Low-cost file/object storage |
| Monitoring | Application Insights free tier | Traces, requests, failures |
| Secrets | Key Vault free tier | No secrets in source control |
| CI/CD | GitHub Actions free tier | Already integrated in repository |

## 3) Folder Structure (Added/Updated)

- `docs/AZURE_FREE_DELIVERY_REPORT.md` - this end-to-end delivery document.
- `docs/API_ERROR_MATRIX.md` - endpoint-specific failure handling matrix.
- `docs/FREE_TIER_COST_ANALYSIS.md` - sustainability calculations and warnings.
- `docs/SECURITY_AUDIT_SUMMARY.md` - threat checklist and remediation status.
- `scripts/build-apk.ps1` - fail-fast build + APK SHA256 output.
- `backend/azure-functions/*` - Azure Functions route wrappers and `function.json` bindings.
- `.github/workflows/backend.yml` - backend deploy + Key Vault + alerts automation.
- `.github/workflows/frontend.yml` - Vite build + Azure Static Web Apps deployment.
- `.github/workflows/tests.yml` - backend, Newman negative-path, and Android smoke tests.

## 4) Implementation Steps

1. Keep existing domain features unchanged; isolate infra migration from product behavior.
2. Add cloud config layer (`AZURE_*` variables) and keep local fallback (`.env`) for developer velocity.
3. Migrate upload persistence to Blob Storage adapter (feature-flagged).
4. Move auth to Entra OIDC flow and map claims to existing roles (`admin`, `driver`, `owner`).
5. Enable Application Insights SDK with log sampling and PII-safe structured logs.
6. Apply strict retry budget (exponential backoff + jitter + max attempts 3) in client API calls.
7. Keep offline-first queue for booking actions while network is down.
8. Enforce cost guardrails: request pagination, payload size caps, and server-side rate limiting.

## 5) Source Code

Implemented in this delivery pass:

- `scripts/build-apk.ps1`
  - Build now fails immediately if Gradle release task fails.
  - Prevents stale APK copy from previous build.
  - Prints SHA256 integrity hash for release artifact verification.

## 6) Testing Strategy

- Unit: backend middleware/utils + Android unit tests.
- Integration: Postman/Newman collection against running API.
- UI: Android Espresso smoke for launch/navigation shell.
- Security: dependency audit (`npm audit`), auth and rate-limit negative tests.
- Performance: build-size and bundle-size checks; app startup sampled on low-end emulator.
- Device/network: run manual matrix across Android 10+ and throttled links (2G/3G/4G/packet loss).

## 7) API Test Results

Current verified runs in this environment:

- Backend unit tests: PASS (`8/8`).
- Frontend lint: PASS.
- Frontend production build: PASS.
- Android build/test: BLOCKED locally by missing `JAVA_HOME`; CI pipeline is already configured with JDK 17.

## 8) Bug Fixes Applied

- Fixed false-positive APK success in `scripts/build-apk.ps1`:
  - Previous behavior could copy old `app-release.apk` even when Gradle failed.
  - New behavior aborts on Gradle failure and only copies a newly generated APK.

## 9) Performance Optimizations

- Existing bundle split already active (vendor chunking visible in Vite output).
- Recommended additional low-cost optimizations:
  - Enable HTTP compression at edge/proxy.
  - Add image pre-processing and WebP conversion in build pipeline.
  - Keep API responses paginated and cacheable where safe.
  - Keep chat throttling and auth throttling as currently implemented.

## 10) APK Build Steps

1. Install JDK 17 and set `JAVA_HOME`.
2. Install Android SDK and required build tools.
3. Run `npm run build:apk`.
4. Confirm output path: `artifacts/LorryDriverBooking-release.apk`.
5. Record printed SHA256 hash in release notes.

## 11) Final APK Verification

- Verify install: `adb install -r artifacts/LorryDriverBooking-release.apk`.
- Verify launch and critical flows (login, search, create booking, offline fallback).
- Verify permissions and network failure handling.
- Verify hash integrity against CI artifact SHA256.

## 12) Deployment Instructions (Free Tier)

1. Create resource group.
2. Provision Azure Functions (Consumption), Storage Account, Application Insights, Key Vault.
3. Configure app settings from Key Vault references.
4. Deploy backend using GitHub Actions or `func azure functionapp publish`.
5. Deploy frontend static bundle to Azure Storage Static Website.
6. Set `VITE_API_BASE_URL` to Function URL.
7. Smoke test `/api/health`, auth, booking endpoints.
8. Enable alerts for error rate and Function execution failures.

### Live rollout status (executed)

- Resource group: `lorrybook-student-rg`
- Function App (Consumption): `lorrybook-func-16062`
- Cosmos DB free-tier account: `lorrybook-cosmos-16062`
- Blob storage account: `lorrybookst16062` (30-day lifecycle cleanup active)
- Key Vault: `lorrybook-kv-16062`
- Static Web App (Free): `lorrybook-swa-16062`
- Monitor alerts created: `lorrybook-failed-requests`, `lorrybook-auth-errors`, `lorrybook-memory-spike`
- **Windows Function App** `lorrybook-func-16062`: ASP.NET 500.30 host mismatch (Windows/.NET worker) + Oryx zip build failed — **deprecated**.
- **Linux Function App** `lorrybook-func-linux-16062`: created (Consumption, Node 22). Prebuilt zip deploy timed out at ~119MB — retry with GitHub Actions or smaller artifact.
- **Recommended API URL (after successful deploy):** `https://lorrybook-func-linux-16062.azurewebsites.net/api/health`
- App Service F1 plan creation was **throttled** on student subscription; use existing Linux Consumption plan only.

## 13) Cost Analysis

Detailed sheet: `docs/FREE_TIER_COST_ANALYSIS.md`.

Summary:

- Compute: Function Consumption remains near zero at low traffic.
- Storage: Blob + Cosmos free tiers are sufficient for student/demo scale.
- Monitoring: App Insights sampling is required to remain in free envelope.
- Highest risk: sustained chat/API bursts and large media uploads.

## 14) Final Checklist

- [x] No paid-only cloud service required in the proposed target architecture.
- [x] Existing app builds (web) and tests (backend) pass locally.
- [x] APK build script hardened against stale artifact false positives.
- [x] Security, cost, and API failure documentation added.
- [ ] Local Android build fully verified (requires JDK/`JAVA_HOME` on this machine).
- [x] Entra claims-based role mapping and Azure Functions route wrappers implemented.
