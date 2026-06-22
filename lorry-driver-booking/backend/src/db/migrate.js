import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "./pool.js";
import { logger } from "../config/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, "migrations");

async function postgisAvailable() {
  if (process.env.USE_POSTGIS === "false") return false;
  if (process.env.USE_POSTGIS === "true") return true;
  try {
    const { rows } = await pool.query(
      "SELECT 1 FROM pg_available_extensions WHERE name = 'postgis'"
    );
    return rows.length > 0;
  } catch {
    return false;
  }
}

function filterMigrations(files, hasPostgis) {
  return files.filter((f) => {
    if (f.includes("_nogis")) return !hasPostgis;
    if (f === "001_initial_schema.sql") return hasPostgis;
    return true;
  });
}

async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  const hasPostgis = await postgisAvailable();
  logger.info(`PostGIS available: ${hasPostgis}`);

  const files = filterMigrations(
    fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort(),
    hasPostgis
  );

  for (const file of files) {
    const { rows } = await pool.query("SELECT 1 FROM schema_migrations WHERE name = $1", [file]);
    if (rows.length) continue;

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    logger.info(`Applying migration: ${file}`);
    await pool.query(sql);
    await pool.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
  }

  logger.info("Migrations complete");
  await pool.end();
}

migrate().catch((err) => {
  logger.error("Migration failed", { error: err.message });
  process.exit(1);
});
