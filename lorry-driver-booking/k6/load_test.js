import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 20 }, // Ramp up to 20 users
    { duration: '1m', target: 20 },  // Stay at 20 users
    { duration: '30s', target: 0 },  // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

export default function () {
  // Test Health Endpoint
  const resHealth = http.get(`${BASE_URL}/api/health`);
  check(resHealth, {
    'health is status 200': (r) => r.status === 200,
  });

  // Test Public Drivers Endpoint (should be cached)
  const resDrivers = http.get(`${BASE_URL}/api/drivers`);
  check(resDrivers, {
    'drivers endpoint is accessible': (r) => r.status === 200 || r.status === 401,
  });

  sleep(1);
}
