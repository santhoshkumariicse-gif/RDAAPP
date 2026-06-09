# Testing Guide — LorryBook

## Test layers

| Layer | Tool | Location | Command |
|-------|------|----------|---------|
| Backend unit | Node.js built-in test | `backend/tests/` | `cd backend && npm test` |
| API integration | Postman + Newman | `postman/` | `npm run test:api` |
| Android unit | JUnit 4 | `frontend/android/app/src/test/` | `npm run test:android:unit` |
| Android UI smoke | Espresso | `frontend/android/app/src/androidTest/` | `./gradlew connectedAndroidTest` |
| CI/CD | GitHub Actions | `.github/workflows/ci.yml` | On push to `main` |

> **Note:** The backend is Node.js/Express. Unit tests use Node’s test runner (equivalent coverage to JUnit for server logic). JUnit/Espresso apply to the Capacitor Android shell.

---

## 1. Backend unit tests

```bash
cd backend
npm test
```

Covers:

- Booking fee/date calculations (`utils/booking.js`)
- Role-based `authorize` middleware

---

## 2. Postman / Newman API tests

**Prerequisites:** PostgreSQL running, schema deployed, admin seeded.

```bash
cd backend
cp .env.example .env   # configure DATABASE_URL, JWT_SECRET, ADMIN_*
npm run db:deploy
npm run seed
npm run dev            # port 5002
```

In another terminal:

```bash
npm run test:api
# Report: artifacts/postman-report.json
```

Collection: `postman/LorryBook-API.postman_collection.json`

Tests: health, admin login, `/auth/me`, `/admin/stats`, `/admin/bookings`, cancel booking (optional).

---

## 3. Android tests

### Unit (JUnit)

```bash
cd frontend/android
./gradlew test
```

### Espresso (device/emulator required)

```bash
cd frontend/android
./gradlew connectedAndroidTest
```

Verifies `MainActivity` (Capacitor WebView shell) launches.

---

## 4. Build signed APK

```bash
npm run build:apk
# Output: artifacts/LorryDriverBooking-release.apk
```

Configure release signing in `frontend/android/app/build.gradle` before Play Store upload (currently uses debug signing for local builds).

---

## 5. End-to-end manual checklist

1. Install APK on device/emulator.
2. Open app → **Backend setup** (`/backend-setup`) if API not on `10.0.2.2:5002`.
3. **Login** as admin → `/admin`.
4. **Register** owner/driver → approve driver in admin.
5. **Owner:** search drivers → create booking.
6. **Driver:** confirm booking on dashboard.
7. **Cancel** booking → verify email notification (if SMTP configured).

---

## CI artifacts

- `postman-junit.xml` — API test results  
- `lorry-driver-booking-release-apk` — release APK  
