import bcrypt from "bcryptjs";
import { pool } from "./pool.js";
import { logger } from "../config/logger.js";
import { usePostgis } from "./geo.js";

const password = await bcrypt.hash("Password123!", 12);

const users = [
  { email: "admin@loadmatch.local", role: "admin", name: "Platform Admin" },
  { email: "owner@loadmatch.local", role: "owner", name: "Fleet Owner Co" },
  { email: "driver@loadmatch.local", role: "driver", name: "Raj Driver" },
];

async function seed() {
  const postgis = await usePostgis();

  for (const u of users) {
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [u.email]);
    if (existing.rows.length) continue;

    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, full_name, phone, role)
       VALUES ($1, $2, $3, $4, $5::user_role) RETURNING id`,
      [u.email, password, u.name, "+919999999999", u.role]
    );
    const id = rows[0].id;

    if (u.role === "driver") {
      if (postgis) {
        await pool.query(
          `INSERT INTO driver_profiles (user_id, license_number, vehicle_type, vehicle_plate, live_location)
           VALUES ($1, 'DL-TEST-001', 'HGV', 'TN01AB1234',
             ST_SetSRID(ST_MakePoint(77.5946, 12.9716), 4326)::geography)`,
          [id]
        );
      } else {
        await pool.query(
          `INSERT INTO driver_profiles (user_id, license_number, vehicle_type, vehicle_plate, live_lat, live_lng)
           VALUES ($1, 'DL-TEST-001', 'HGV', 'TN01AB1234', 12.9716, 77.5946)`,
          [id]
        );
      }
    }
    if (u.role === "owner") {
      await pool.query(
        `INSERT INTO owner_profiles (user_id, company_name) VALUES ($1, 'LoadMatch Logistics Pvt Ltd')`,
        [id]
      );
      if (postgis) {
        await pool.query(
          `INSERT INTO loads (
            owner_id, title, description, cargo_type, weight_kg, rate_amount,
            pickup_address, dropoff_address, pickup_location, dropoff_location, status, pickup_at
          ) VALUES (
            $1, 'Steel coils Bangalore to Chennai', '10 ton steel coils', 'steel', 10000, 45000,
            'Peenya Industrial Area, Bangalore', 'Guindy, Chennai',
            ST_SetSRID(ST_MakePoint(77.5147, 13.0287), 4326)::geography,
            ST_SetSRID(ST_MakePoint(80.2209, 13.0067), 4326)::geography,
            'PUBLISHED'::load_status, NOW() + INTERVAL '2 days'
          )`,
          [id]
        );
      } else {
        await pool.query(
          `INSERT INTO loads (
            owner_id, title, description, cargo_type, weight_kg, rate_amount,
            pickup_address, dropoff_address, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, status, pickup_at
          ) VALUES (
            $1, 'Steel coils Bangalore to Chennai', '10 ton steel coils', 'steel', 10000, 45000,
            'Peenya Industrial Area, Bangalore', 'Guindy, Chennai',
            13.0287, 77.5147, 13.0067, 80.2209,
            'PUBLISHED'::load_status, NOW() + INTERVAL '2 days'
          )`,
          [id]
        );
      }
    }
    logger.info(`Seeded user: ${u.email}`);
  }

  logger.info("Seed complete. Demo password: Password123!");
  await pool.end();
}

seed().catch((e) => {
  logger.error(e);
  process.exit(1);
});
