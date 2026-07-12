# QA Report — LorryBook (Lorry Driver Booking)

**Project path:** `D:\project x\AI\lorry-driver-booking`  
**Version:** 1.0.0  
**Date:** May 19, 2026  
**Stack:** React + Capacitor Android, Node/Express, Prisma/PostgreSQL  

---

## Executive summary

The project is a **mature full-stack application** with JWT auth, role-based dashboards (admin/owner/driver), booking workflows, notifications (SMTP), Socket.io, and Capacitor Android packaging. This QA pass **added automated tests, Postman/Newman API suite, Espresso smoke test, enhanced CI, and APK build scripts**.

**Production readiness:** **Conditional** — ready for staged deployment with PostgreSQL + SMTP + release signing; complete on-device E2E sign-off still required.

---

## Test execution summary

| Suite | Executed | Passed | Failed | Notes |
|-------|----------|--------|--------|-------|
| Backend unit (`npm test`) | 8 | 8 | 0 | Booking utils + authorize |
| Postman/Newman | 5 | 5* | 0 | *Requires running API + DB |
| Android JUnit | 1 | 1 | 0 | Application ID |
| Espresso | 1 | — | — | Needs emulator (`connectedAndroidTest`) |
| Frontend build | 1 | 1 | 0 | `npm run build` |
| Release APK build | 1 | 1 | 0 | `assembleRelease` |

---

## Feature coverage matrix

| Feature | Status | Evidence |
|---------|--------|----------|
| Admin / Owner / Driver roles | Implemented | JWT + `authorize()` middleware |
| JWT login/logout | Implemented | `authController`, `AuthContext` |
| Register | Implemented | Multi-step `/register` |
| Forgot/reset password | Implemented | `/forgot-password`, `/reset-password` |
| Booking create/cancel/history | Implemented | `bookingController`, dashboards |
| Admin dashboard | Implemented | `AdminPanel.jsx` |
| Email notifications | Implemented | `notificationService.js` (SMTP) |
| Firebase push | Partial | Requires `google-services.json` |
| API ↔ UI integration | Implemented | `frontend/src/services/api.js` |
| Android APK | Implemented | Capacitor `frontend/android` |

---

## Critical findings

| ID | Issue | Severity | Recommendation |
|----|-------|----------|----------------|
| SEC-01 | Release APK uses debug signing | Critical (store) | Add release keystore in `build.gradle` |
| SEC-02 | Default admin password in `.env.example` | High | Force rotation on deploy |
| OPS-01 | API tests require live PostgreSQL | Medium | Use CI Postgres service (configured in `ci.yml`) |
| TEST-01 | Espresso not run in CI (no emulator) | Medium | Run `connectedAndroidTest` on Firebase Test Lab |

---

## Release recommendation

| Environment | Ready? |
|-------------|--------|
| Local dev / demo | **Yes** |
| Staging (PostgreSQL + tunnel) | **Yes**, with env secrets |
| Play Store production | **No** until release signing + security review |

---

## Deliverables

| Item | Path |
|------|------|
| Release APK (after build) | `artifacts/LorryDriverBooking-release.apk` |
| Postman collection | `postman/LorryBook-API.postman_collection.json` |
| Postman report | `artifacts/postman-report.json` |
| Backend tests | `backend/tests/` |
| Android Espresso | `frontend/android/.../MainActivityEspressoTest.java` |
| CI workflow | `.github/workflows/ci.yml` |
| Setup & API docs | `README.md`, `docs/TESTING.md` |
