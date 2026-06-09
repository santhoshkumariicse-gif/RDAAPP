-- Lean PostgreSQL storage and maintenance helpers for Azure Database for PostgreSQL.
-- Apply the index/maintenance statements that match your actual production workload.

-- Partial indexes for active booking reads.
CREATE INDEX CONCURRENTLY IF NOT EXISTS booking_active_driver_dates_idx
  ON "Booking" ("driverId", "startDate", "endDate")
  WHERE status IN ('pending', 'confirmed', 'in_progress');

CREATE INDEX CONCURRENTLY IF NOT EXISTS booking_active_owner_idx
  ON "Booking" ("ownerId", "startDate")
  WHERE status IN ('pending', 'confirmed', 'in_progress');

-- Recent audit and transaction scans.
CREATE INDEX CONCURRENTLY IF NOT EXISTS audit_log_timestamp_idx
  ON "AuditLog" ("timestamp" DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS transaction_created_at_idx
  ON "Transaction" ("createdAt" DESC);

-- Autovacuum tuning for frequently changing tables.
ALTER TABLE "Booking" SET (
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.02,
  autovacuum_vacuum_threshold = 50,
  autovacuum_analyze_threshold = 50
);

ALTER TABLE "AuditLog" SET (
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.02,
  autovacuum_vacuum_threshold = 100,
  autovacuum_analyze_threshold = 100
);

ALTER TABLE "Transaction" SET (
  autovacuum_vacuum_scale_factor = 0.05,
  autovacuum_analyze_scale_factor = 0.02,
  autovacuum_vacuum_threshold = 50,
  autovacuum_analyze_threshold = 50
);

-- Partitioning pattern for future large-scale deployments:
-- 1. Create a new partitioned archive table by month on "createdAt".
-- 2. Route new writes through the application to the hot partitioned table.
-- 3. Move rows older than the retention window into a separate archive database or Blob Storage export.
-- 4. Drop detached partitions after export.
--
-- Example retention queries:
-- SELECT pg_database_size(current_database());
-- SELECT schemaname, relname, pg_total_relation_size(relid) FROM pg_stat_user_tables ORDER BY pg_total_relation_size(relid) DESC;
-- SELECT relname, n_dead_tup FROM pg_stat_user_tables ORDER BY n_dead_tup DESC;