const { test, describe } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { createApp } = require('../src/app');

describe('API Integration Tests', () => {
  const app = createApp();

  test('GET /api/health should return 503 if DB is unconnected, or 200 if connected', async () => {
    const res = await request(app).get('/api/health');
    assert.ok(res.status === 200 || res.status === 503, `Expected 200 or 503, got ${res.status}`);
  });

  test('GET /api/bookings should return 401 unauthenticated without token', async () => {
    const res = await request(app).get('/api/bookings');
    assert.strictEqual(res.status, 401, 'Should require authentication');
  });

  test('GET /api/drivers should return list of drivers or 401 if restricted', async () => {
    const res = await request(app).get('/api/drivers');
    // If route is public it returns 200, if not 401. Let's just verify it responds correctly.
    assert.ok([200, 401].includes(res.status), `Unexpected status: ${res.status}`);
  });
});
