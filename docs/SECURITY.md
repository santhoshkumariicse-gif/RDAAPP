# Security & Hardening Documentation

## 1. Android Release Signing
A new `release.keystore` is required for production builds. The build configuration in `mobile/android/app/build.gradle.kts` expects a `key.properties` file in `mobile/android/` containing the keystore configuration.

### Generating Keystore
Run the following in the `mobile/android/app` directory (requires Java JDK):
```bash
keytool -genkey -v -keystore release.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
```
Update `key.properties` with your chosen passwords.

## 2. Authentication (JWT)
The backend enforces local JWT token validation using a secure `JWT_SECRET` signature, providing role-based access control for owners, drivers, and admins.

**Required Environment Variables (Backend)**
- `JWT_SECRET`: A secure cryptographically random string (at least 32 characters long).

## 3. Dependency Management
- `flutter_secure_storage` is used for storing tokens securely on the device instead of standard SharedPreferences.
- `mongodb` and `mongoose` legacy migration dependencies have been fully removed from the codebase.
- Image uploads via Multer are capped at 1MB to prevent bandwidth exhaustion. Client-side compression is enforced via `flutter_image_compress`.
