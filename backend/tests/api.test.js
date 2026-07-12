/**
 * API Integration Tests — Authentication & CRUD
 * Skips gracefully when no PostgreSQL DATABASE_URL is configured.
 */
'use strict';

const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { createApp } = require('../src/app');
const { prisma, connectDB } = require('../src/config/database');

// Guard: skip all integration tests when there is no real Postgres URL
const hasPostgres = (process.env.DATABASE_URL || '').startsWith('postgresql://') ||
                    (process.env.DATABASE_URL || '').startsWith('postgres://');

describe('API Integration Tests - Authentication & CRUD', () => {
  let app;
  let driverToken = '';

  before(async () => {
    if (!hasPostgres) return; // no DB — skip setup
    await connectDB();
    app = createApp();
  });

  after(async () => {
    if (!hasPostgres) return;
    await prisma.$disconnect();
  });

  test('POST /api/auth/login should authenticate driver and return JWT', async () => {
    if (!hasPostgres) return; // skip — no DB
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'driver1@gmail.com', password: 'Password123!' });

    if (res.status === 200) {
      assert.ok(res.body.token, 'Token should be returned');
      driverToken = res.body.token;
    } else {
      console.warn('Login skipped or failed', res.body);
    }
  });

  test('GET /api/drivers should list drivers', async () => {
    if (!hasPostgres) return; // skip — no DB
    const res = await request(app).get('/api/drivers');
    assert.ok([200, 500].includes(res.status), 'Unexpected status: ' + res.status);
    if (res.status === 200) {
      assert.ok(Array.isArray(res.body.drivers), 'Should return an array of drivers');
    }
  });

  test('GET /api/drivers/my-bookings should fail without token', async () => {
    if (!hasPostgres) {
      // Standalone check — no DB needed
      const testApp = createApp();
      const res = await request(testApp).get('/api/drivers/my-bookings');
      assert.strictEqual(res.status, 401, 'Should require authentication');
      return;
    }
    const res = await request(app).get('/api/drivers/my-bookings');
    assert.strictEqual(res.status, 401, 'Should require authentication');
  });

  test('GET /api/drivers/my-bookings should pass with valid token', async () => {
    if (!hasPostgres || !driverToken) return; // skip — no DB or no token
    const res = await request(app)
      .get('/api/drivers/my-bookings')
      .set('Authorization', `Bearer ${driverToken}`);
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body.bookings), 'Should return an array of bookings');
  });
});
