import { pool } from "./pool.js";

let cached = null;

export async function usePostgis() {
  if (process.env.USE_POSTGIS === "true") return true;
  if (process.env.USE_POSTGIS === "false") return false;
  if (cached !== null) return cached;
  try {
    const { rows } = await pool.query(
      "SELECT 1 FROM pg_extension WHERE extname = 'postgis' LIMIT 1"
    );
    cached = rows.length > 0;
  } catch {
    cached = false;
  }
  return cached;
}

/** Haversine distance in km (SQL expression) */
export function haversineKm(latParam, lngParam, latCol, lngCol) {
  return `(
    6371 * acos(LEAST(1.0, GREATEST(-1.0,
      cos(radians(${latParam})) * cos(radians(${latCol})) *
      cos(radians(${lngCol}) - radians(${lngParam})) +
      sin(radians(${latParam})) * sin(radians(${latCol}))
    )))
  )`;
}

export const loadSelectPostgis = `
  SELECT l.*,
    ST_Y(l.pickup_location::geometry) AS pickup_lat,
    ST_X(l.pickup_location::geometry) AS pickup_lng,
    ST_Y(l.dropoff_location::geometry) AS dropoff_lat,
    ST_X(l.dropoff_location::geometry) AS dropoff_lng
  FROM loads l
`;

export const loadSelectNoGis = `
  SELECT l.*,
    l.pickup_lat, l.pickup_lng, l.dropoff_lat, l.dropoff_lng
  FROM loads l
`;
