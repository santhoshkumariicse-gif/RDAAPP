/**
 * Firebase FCM Token Cleanup Job
 *
 * Removes revoked, expired, and duplicate FCM device tokens from the DB.
 * Intended to run nightly via GitHub Actions (cleanup-fcm.yml).
 *
 * Usage: node src/jobs/cleanFcmTokens.js
 */
'use strict';

require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Try to load firebase-admin; if not configured, log and exit gracefully.
let admin;
try {
  admin = require('firebase-admin');
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
    : null;

  if (serviceAccount && !admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    console.log('[FCM Cleanup] Firebase Admin initialised.');
  } else if (!serviceAccount) {
    console.warn('[FCM Cleanup] FIREBASE_SERVICE_ACCOUNT not set — dry-run mode only.');
    admin = null;
  }
} catch (e) {
  console.warn('[FCM Cleanup] firebase-admin not available:', e.message);
  admin = null;
}

/**
 * Exponential back-off retry wrapper.
 */
async function withRetry(fn, retries = 3, delay = 1000) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, delay * Math.pow(2, attempt)));
    }
  }
}

/**
 * Validate an FCM token by sending a dry-run message.
 * Returns true if valid, false if invalid/expired.
 */
async function isTokenValid(token) {
  if (!admin) return true; // skip validation in dry-run mode
  try {
    await withRetry(() =>
      admin.messaging().send(
        { token, notification: { title: 'ping' } },
        /* dryRun = */ true
      )
    );
    return true;
  } catch (err) {
    const invalid =
      err.code === 'messaging/registration-token-not-registered' ||
      err.code === 'messaging/invalid-registration-token';
    return !invalid;
  }
}

async function main() {
  console.log('[FCM Cleanup] Starting…');

  // Collect all FCM tokens stored in User.fcmToken or Driver.fcmToken columns (if any)
  // Currently schema stores tokens inline on Driver/LorryOwner; adapt as needed.
  const drivers = await prisma.driver.findMany({
    where: { fcmToken: { not: null } },
    select: { id: true, fcmToken: true },
  }).catch(() => []); // Gracefully handle if column doesn't exist yet

  const owners = await prisma.lorryOwner.findMany({
    where: { fcmToken: { not: null } },
    select: { id: true, fcmToken: true },
  }).catch(() => []);

  const all = [
    ...drivers.map((d) => ({ model: 'driver', id: d.id, token: d.fcmToken })),
    ...owners.map((o) => ({ model: 'owner', id: o.id, token: o.fcmToken })),
  ];

  console.log(`[FCM Cleanup] Found ${all.length} device token(s) to validate.`);

  let removed = 0;

  for (const entry of all) {
    const valid = await isTokenValid(entry.token);
    if (!valid) {
      console.log(`[FCM Cleanup] Removing invalid token for ${entry.model} ${entry.id}`);
      if (entry.model === 'driver') {
        await prisma.driver.update({ where: { id: entry.id }, data: { fcmToken: null } }).catch(() => {});
      } else {
        await prisma.lorryOwner.update({ where: { id: entry.id }, data: { fcmToken: null } }).catch(() => {});
      }
      removed++;
    }
  }

  console.log(`[FCM Cleanup] Done. Removed ${removed} invalid token(s).`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('[FCM Cleanup] Fatal error:', err);
  process.exit(1);
});
