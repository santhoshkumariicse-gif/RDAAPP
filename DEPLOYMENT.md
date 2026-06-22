# Deployment Guide

## Production Key Setup for Mobile (Android)
To compile the Flutter app for release with obfuscation and encryption, follow these steps:
1. Ensure your `key.properties` file exists in `mobile/android/key.properties`.
2. Format:
```properties
storePassword=your_password
keyPassword=your_password
keyAlias=upload
storeFile=../upload-keystore.jks
```
3. Run `flutter build apk --release`. The resulting binary will utilize R8 minification to aggressively strip unused Dart and Java classes, protecting the app source code.

## Backend Docker Setup
The project utilizes `docker-compose` to spin up a Node.js Express backend and PostgreSQL database.
1. Ensure `.env` is populated with `DATABASE_URL` pointing to the PostgreSQL container.
2. Ensure you have run `npx prisma generate` and `npx prisma db push` before starting the node app.
3. Run `docker-compose up -d --build`.

## Architecture Notes
The platform now uses a unified **Bookings** system. If testing legacy API integrations, be advised that the `/loads` and `/dispatch` network routes have been deprecated and removed. All apps must route booking creation through `POST /api/bookings`.
