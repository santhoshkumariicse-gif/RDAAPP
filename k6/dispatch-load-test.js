import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.API_BASE_URL || "http://localhost:3000/api";

export const options = {
  stages: [
    { duration: "30s", target: 20 },
    { duration: "1m", target: 50 },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<800"],
    checks: ["rate>0.9"],
  },
};

function login(email, password) {
  const res = http.post(
    `${BASE}/auth/login`,
    JSON.stringify({ email, password }),
    { headers: { "Content-Type": "application/json" } }
  );
  check(res, { "login 200": (r) => r.status === 200 });
  return res.json().data.accessToken;
}

export function setup() {
  const ownerToken = login("owner@loadmatch.local", "Password123!");
  const driverToken = login("driver@loadmatch.local", "Password123!");
  return { ownerToken, driverToken };
}

export default function (data) {
  const headers = {
    Authorization: `Bearer ${data.driverToken}`,
    "Content-Type": "application/json",
  };

  const nearby = http.get(`${BASE}/loads/nearby?lat=12.97&lng=77.59&radiusKm=100`, { headers });
  check(nearby, { "nearby loads": (r) => r.status === 200 });

  const track = http.post(
    `${BASE}/tracking/driver/location`,
    JSON.stringify({ lat: 12.97 + Math.random() * 0.01, lng: 77.59 + Math.random() * 0.01 }),
    { headers }
  );
  check(track, { "location update": (r) => r.status === 200 });

  http.get(`${BASE}/health`);
  sleep(1);
}
