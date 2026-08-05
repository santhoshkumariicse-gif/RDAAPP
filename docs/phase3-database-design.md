# RDA – Request Driver Application
## Phase 3 — Enterprise Database Design Blueprint
### Document ID: RDA-DB-2026-003 | Version: 1.0.0 | August 2026

---

> **Canonical database design. No schema, SQL, or ORM code may be written without conforming to this blueprint.**

---

## Table of Contents

1. [Entity Identification](#task-1-entity-identification)
2. [Entity Relationship Diagram](#task-2-erd)
3. [Table Definitions](#task-3-table-definitions)
4. [Relationships](#task-4-relationships)
5. [Constraints](#task-5-constraints)
6. [Enum Definitions](#task-6-enums)
7. [PostGIS Implementation](#task-7-postgis)
8. [PRDE Dispatch Tables](#task-8-prde-tables)
9. [Notification Tables](#task-9-notification-tables)
10. [GPS History Strategy](#task-10-gps-history)
11. [Audit Logging](#task-11-audit-logging)
12. [Soft Delete Strategy](#task-12-soft-delete)
13. [Timestamp Strategy](#task-13-timestamps)
14. [Partitioning Strategy](#task-14-partitioning)
15. [Indexing Strategy](#task-15-indexing)
16. [Archival Strategy](#task-16-archival)
17. [Backup & Recovery](#task-17-backup--recovery)
18. [Performance Strategy](#task-18-performance)
19. [Database Dictionary](#database-dictionary)

---

## Task 1: Entity Identification

### 28 Core Entities across 7 Domain Groups

```
IDENTITY DOMAIN          LOAD DOMAIN              DISPATCH DOMAIN
─────────────────        ─────────────────────    ──────────────────────
E01  users               E10  loads               E13  dispatch_cycles
E02  drivers             E11  load_assignments     E14  dispatch_notifications
E03  owners              E12  load_cancellations   E15  (Redis locks — no table)
E04  refresh_tokens

VEHICLE DOMAIN           TRIP DOMAIN              FINANCIAL DOMAIN
─────────────────        ─────────────────────    ──────────────────────
E05  vehicle_types       E16  trips               E23  payments
E06  vehicles            E17  trip_waypoints       E24  wallets
E07  vehicle_documents   E18  proof_of_deliveries  E25  wallet_transactions
                         E19  pod_photos           E26  invoices
DOCUMENT DOMAIN          E20  trip_trajectories
─────────────────
E08  documents           GPS DOMAIN               SOCIAL DOMAIN
E09  kyc_verifications   ─────────────────────    ──────────────────────
                         E21  driver_current_locs  E27  ratings
SYSTEM DOMAIN            E22  driver_loc_history   E28  reviews
─────────────────
     notifications
     notification_logs
     device_tokens
     audit_logs
     system_settings
     app_configurations
```

---

## Task 2: ERD

### Domain Cluster Relationships

```
IDENTITY CLUSTER
════════════════════════════════════════════════════════════
users ──1:M──► refresh_tokens
users ──1:1──► drivers
users ──1:1──► owners
drivers ──1:M──► vehicles ──M:1──► vehicle_types
drivers ──1:M──► kyc_verifications
drivers ──1:1──► driver_current_locations

LOAD & DISPATCH CLUSTER
════════════════════════════════════════════════════════════
owners ──1:M──► loads
loads ──1:M──► dispatch_cycles ──1:M──► dispatch_notifications ──M:1──► drivers
loads ──1:1──► load_assignments ──M:1──► drivers

TRIP CLUSTER
════════════════════════════════════════════════════════════
load_assignments ──1:1──► trips
trips ──1:1──► proof_of_deliveries ──1:M──► pod_photos
trips ──1:1──► trip_trajectories
trips ──1:M──► trip_waypoints

GPS CLUSTER
════════════════════════════════════════════════════════════
drivers ──1:1──► driver_current_locations   (UPSERT, always current)
drivers ──1:M──► driver_location_history    (partitioned, append-only)

FINANCIAL CLUSTER
════════════════════════════════════════════════════════════
trips ──1:1──► payments ──1:1──► invoices
users ──1:1──► wallets ──1:M──► wallet_transactions

SOCIAL CLUSTER
════════════════════════════════════════════════════════════
trips ──1:2──► ratings (owner rates driver + driver rates owner)
ratings ──1:1──► reviews

NOTIFICATION CLUSTER
════════════════════════════════════════════════════════════
users ──1:M──► notifications ──1:M──► notification_logs
users ──1:M──► device_tokens
```

---

## Task 3: Table Definitions

### T01 — `users`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `phone` | VARCHAR(20) | ✗ | — | E.164 format — unique |
| `email` | VARCHAR(255) | ✓ | NULL | Optional, unique when set |
| `name` | VARCHAR(255) | ✗ | — | Full name |
| `role` | user_role ENUM | ✗ | — | DRIVER, LOAD_OWNER, BROKER, ADMIN, SUPER_ADMIN |
| `status` | user_status ENUM | ✗ | `PENDING_VERIFICATION` | Account lifecycle |
| `profile_photo_key` | TEXT | ✓ | NULL | S3 object key |
| `fcm_token` | TEXT | ✓ | NULL | Firebase Cloud Messaging token |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | UTC creation time |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | Auto-updated via trigger |
| `deleted_at` | TIMESTAMPTZ | ✓ | NULL | Soft delete marker |

---

### T02 — `drivers`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `user_id` | UUID → users | ✗ | — | Linked user |
| `kyc_status` | driver_kyc_status ENUM | ✗ | `PENDING` | KYC state |
| `availability` | driver_availability ENUM | ✗ | `UNAVAILABLE` | AVAILABLE / UNAVAILABLE / ON_TRIP |
| `status` | driver_status ENUM | ✗ | `PENDING_KYC` | Operational status |
| `primary_vehicle_id` | UUID → vehicles | ✓ | NULL | Current active vehicle |
| `licence_number` | VARCHAR(50) | ✓ | NULL | Driving licence number |
| `licence_expiry` | DATE | ✓ | NULL | Licence validity |
| `experience_years` | SMALLINT | ✓ | NULL | Years of experience |
| `rating_avg` | DECIMAL(3,2) | ✗ | `0.00` | Rolling average (0–5) |
| `rating_count` | INTEGER | ✗ | `0` | Total ratings received |
| `total_trips` | INTEGER | ✗ | `0` | Completed trips |
| `total_rejections` | INTEGER | ✗ | `0` | Rejections in rolling 24h |
| `deprioritised_until` | TIMESTAMPTZ | ✓ | NULL | Deprioritisation expiry |
| `last_seen_at` | TIMESTAMPTZ | ✓ | NULL | Last GPS heartbeat |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `deleted_at` | TIMESTAMPTZ | ✓ | NULL | Soft delete |

---

### T03 — `owners`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `user_id` | UUID → users | ✗ | — | Linked user |
| `business_name` | VARCHAR(255) | ✗ | — | Company / trader name |
| `gst_number` | VARCHAR(20) | ✓ | NULL | GST registration |
| `address_line1` | TEXT | ✓ | NULL | Business address |
| `city` | VARCHAR(100) | ✓ | NULL | — |
| `state` | VARCHAR(100) | ✓ | NULL | — |
| `pincode` | VARCHAR(10) | ✓ | NULL | — |
| `is_broker` | BOOLEAN | ✗ | `false` | Broker sub-role |
| `verified` | BOOLEAN | ✗ | `false` | Admin-verified flag |
| `verified_by` | UUID → users | ✓ | NULL | Admin who verified |
| `verified_at` | TIMESTAMPTZ | ✓ | NULL | Verification timestamp |
| `rating_avg` | DECIMAL(3,2) | ✗ | `0.00` | Rolling average |
| `rating_count` | INTEGER | ✗ | `0` | Total ratings |
| `total_loads_posted` | INTEGER | ✗ | `0` | Lifetime loads |
| `cancellation_rate` | DECIMAL(5,2) | ✗ | `0.00` | % cancelled |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `deleted_at` | TIMESTAMPTZ | ✓ | NULL | Soft delete |

---

### T04 — `refresh_tokens`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `user_id` | UUID → users | ✗ | — | Token owner |
| `token_hash` | CHAR(64) | ✗ | — | SHA-256(raw token) |
| `device_id` | VARCHAR(255) | ✓ | NULL | Device fingerprint |
| `user_agent` | TEXT | ✓ | NULL | Client user-agent |
| `expires_at` | TIMESTAMPTZ | ✗ | — | 7 days from issue |
| `revoked` | BOOLEAN | ✗ | `false` | Revocation flag |
| `revoked_at` | TIMESTAMPTZ | ✓ | NULL | Revocation time |
| `issued_at` | TIMESTAMPTZ | ✗ | `NOW()` | Issue time |

---

### T05 — `vehicle_types`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `name` | VARCHAR(100) | ✗ | — | e.g., "Mini Truck", "Heavy Truck" |
| `code` | VARCHAR(20) | ✗ | — | MINI, MEDIUM, HEAVY, CONTAINER |
| `min_capacity_tons` | DECIMAL(8,2) | ✗ | — | Min payload |
| `max_capacity_tons` | DECIMAL(8,2) | ✗ | — | Max payload |
| `description` | TEXT | ✓ | NULL | Human description |
| `is_active` | BOOLEAN | ✗ | `true` | Available for selection |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

### T06 — `vehicles`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `driver_id` | UUID → drivers | ✗ | — | Vehicle owner |
| `type_id` | UUID → vehicle_types | ✗ | — | Vehicle category |
| `registration_number` | VARCHAR(20) | ✗ | — | Unique plate number |
| `make` | VARCHAR(100) | ✓ | NULL | Manufacturer |
| `model` | VARCHAR(100) | ✓ | NULL | Model name |
| `year` | SMALLINT | ✓ | NULL | Manufacturing year |
| `color` | VARCHAR(50) | ✓ | NULL | Colour |
| `capacity_tons` | DECIMAL(8,2) | ✓ | NULL | Actual payload |
| `status` | vehicle_status ENUM | ✗ | `ACTIVE` | ACTIVE / INACTIVE / UNDER_MAINTENANCE |
| `is_primary` | BOOLEAN | ✗ | `false` | Driver's primary vehicle |
| `insurance_expiry` | DATE | ✓ | NULL | Insurance expiry |
| `fitness_expiry` | DATE | ✓ | NULL | Fitness certificate expiry |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `deleted_at` | TIMESTAMPTZ | ✓ | NULL | Soft delete |

---

### T07 — `documents`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `owner_entity_type` | VARCHAR(20) | ✗ | — | 'driver', 'vehicle', 'owner' |
| `owner_entity_id` | UUID | ✗ | — | Entity ID |
| `type` | document_type ENUM | ✗ | — | DL, VEHICLE_RC, AADHAAR, PAN, etc. |
| `s3_key` | TEXT | ✗ | — | S3 key (never public URL) |
| `file_size_bytes` | INTEGER | ✓ | NULL | File size |
| `mime_type` | VARCHAR(50) | ✗ | — | MIME type |
| `status` | document_status ENUM | ✗ | `PENDING` | PENDING / APPROVED / REJECTED / EXPIRED |
| `expiry_date` | DATE | ✓ | NULL | Document validity |
| `rejection_reason` | TEXT | ✓ | NULL | Admin rejection reason |
| `reviewed_by` | UUID → users | ✓ | NULL | Admin reviewer |
| `reviewed_at` | TIMESTAMPTZ | ✓ | NULL | Review timestamp |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

### T08 — `kyc_verifications`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `driver_id` | UUID → drivers | ✗ | — | Driver being verified |
| `attempt_number` | SMALLINT | ✗ | `1` | 1 or 2 (max 2 attempts) |
| `status` | kyc_status ENUM | ✗ | `PENDING` | PENDING / APPROVED / REJECTED |
| `submitted_at` | TIMESTAMPTZ | ✗ | `NOW()` | Submission time |
| `reviewed_by` | UUID → users | ✓ | NULL | Admin reviewer |
| `reviewed_at` | TIMESTAMPTZ | ✓ | NULL | Review time |
| `rejection_reason` | TEXT | ✓ | NULL | Reason for rejection |
| `notes` | TEXT | ✓ | NULL | Internal admin notes |

---

### T09 — `loads`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `owner_id` | UUID → owners | ✗ | — | Load owner |
| `status` | load_status ENUM | ✗ | `DRAFT` | Full lifecycle status |
| `vehicle_type_id` | UUID → vehicle_types | ✗ | — | Required vehicle type |
| `load_type` | VARCHAR(100) | ✗ | — | Goods category |
| `description` | TEXT | ✓ | NULL | Additional description |
| `weight_kg` | DECIMAL(10,2) | ✗ | — | Weight (must be > 0) |
| `volume_cbm` | DECIMAL(10,3) | ✓ | NULL | Volume (cubic metres) |
| `offered_price` | DECIMAL(12,2) | ✗ | — | Offered price (INR) |
| `pickup_address` | TEXT | ✗ | — | Human-readable address |
| `pickup_location` | GEOMETRY(Point,4326) | ✗ | — | PostGIS coordinate |
| `pickup_contact_name` | VARCHAR(255) | ✓ | NULL | Contact at pickup |
| `pickup_contact_phone` | VARCHAR(20) | ✓ | NULL | Contact phone |
| `pickup_time` | TIMESTAMPTZ | ✗ | — | Expected pickup |
| `delivery_address` | TEXT | ✗ | — | Delivery address |
| `delivery_location` | GEOMETRY(Point,4326) | ✗ | — | PostGIS coordinate |
| `delivery_contact_name` | VARCHAR(255) | ✓ | NULL | Contact at delivery |
| `delivery_contact_phone` | VARCHAR(20) | ✓ | NULL | Contact phone |
| `special_instructions` | TEXT | ✓ | NULL | Handling notes |
| `distance_km` | DECIMAL(10,2) | ✓ | NULL | Calculated distance |
| `cancelled_reason` | TEXT | ✓ | NULL | Cancellation reason |
| `cancelled_by` | UUID → users | ✓ | NULL | Who cancelled |
| `cancelled_at` | TIMESTAMPTZ | ✓ | NULL | Cancellation time |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `deleted_at` | TIMESTAMPTZ | ✓ | NULL | Soft delete |

---

### T10 — `load_assignments`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `load_id` | UUID → loads | ✗ | — | Assigned load (UNIQUE) |
| `driver_id` | UUID → drivers | ✗ | — | Assigned driver |
| `vehicle_id` | UUID → vehicles | ✗ | — | Vehicle for this load |
| `assigned_at` | TIMESTAMPTZ | ✗ | `NOW()` | Assignment time |
| `assignment_method` | assignment_method ENUM | ✗ | `PRDE` | PRDE or MANUAL_ADMIN |
| `assigned_by` | UUID → users | ✓ | NULL | NULL = PRDE auto-assign |
| `dispatch_cycle_id` | UUID → dispatch_cycles | ✓ | NULL | PRDE cycle reference |
| `radius_at_assignment` | SMALLINT | ✓ | NULL | Radius (KM) at acceptance |
| `cycle_at_assignment` | SMALLINT | ✓ | NULL | Cycle number at acceptance |

---

### T11 — `trips`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `load_id` | UUID → loads | ✗ | — | Associated load |
| `assignment_id` | UUID → load_assignments | ✗ | — | Assignment record |
| `driver_id` | UUID → drivers | ✗ | — | Driver (denorm for perf) |
| `owner_id` | UUID → owners | ✗ | — | Owner (denorm for perf) |
| `status` | trip_status ENUM | ✗ | `PENDING` | Trip lifecycle |
| `started_at` | TIMESTAMPTZ | ✓ | NULL | Pickup confirmed |
| `arrived_at_delivery` | TIMESTAMPTZ | ✓ | NULL | Arrived at destination |
| `delivered_at` | TIMESTAMPTZ | ✓ | NULL | POD submitted |
| `confirmed_at` | TIMESTAMPTZ | ✓ | NULL | Owner confirmed |
| `auto_confirmed_at` | TIMESTAMPTZ | ✓ | NULL | System auto-confirm (24h) |
| `distance_actual_km` | DECIMAL(10,2) | ✓ | NULL | Actual GPS distance |
| `duration_minutes` | INTEGER | ✓ | NULL | Trip duration |
| `final_amount` | DECIMAL(12,2) | ✓ | NULL | Agreed final amount |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

### T12 — `proof_of_deliveries`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `trip_id` | UUID → trips | ✗ | — | Parent trip (UNIQUE) |
| `submitted_by` | UUID → users | ✗ | — | Driver who submitted |
| `submitted_at` | TIMESTAMPTZ | ✗ | `NOW()` | Submission time |
| `signature_s3_key` | TEXT | ✓ | NULL | Recipient signature image |
| `recipient_name` | VARCHAR(255) | ✓ | NULL | Person at delivery |
| `notes` | TEXT | ✓ | NULL | Driver notes |
| `delivery_location` | GEOMETRY(Point,4326) | ✓ | NULL | GPS at submission |

---

### T13 — `pod_photos`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `pod_id` | UUID → proof_of_deliveries | ✗ | — | Parent POD |
| `s3_key` | TEXT | ✗ | — | S3 object key |
| `sort_order` | SMALLINT | ✗ | `1` | 1–5 display order |
| `file_size_bytes` | INTEGER | ✓ | NULL | File size |
| `uploaded_at` | TIMESTAMPTZ | ✗ | `NOW()` | Upload time |

---

### T14 — `dispatch_cycles`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `load_id` | UUID → loads | ✗ | — | Load being dispatched |
| `cycle_number` | SMALLINT | ✗ | `1` | 1, 2, 3... |
| `radius_km` | SMALLINT | ✗ | `10` | Radius for this cycle |
| `status` | dispatch_cycle_status ENUM | ✗ | `ACTIVE` | ACTIVE / COMPLETED / FAILED / CANCELLED |
| `drivers_notified_count` | INTEGER | ✗ | `0` | Drivers notified |
| `started_at` | TIMESTAMPTZ | ✗ | `NOW()` | Cycle start |
| `expires_at` | TIMESTAMPTZ | ✗ | — | Timer expiry |
| `completed_at` | TIMESTAMPTZ | ✓ | NULL | Cycle end |
| `outcome` | dispatch_outcome ENUM | ✓ | NULL | ACCEPTED / EXPIRED / CANCELLED |
| `bullmq_job_id` | VARCHAR(255) | ✓ | NULL | BullMQ job reference |
| `timer_job_id` | VARCHAR(255) | ✓ | NULL | BullMQ timer reference |

---

### T15 — `dispatch_notifications`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `cycle_id` | UUID → dispatch_cycles | ✗ | — | Parent cycle |
| `load_id` | UUID → loads | ✗ | — | Load (denorm) |
| `driver_id` | UUID → drivers | ✗ | — | Notified driver |
| `sent_at` | TIMESTAMPTZ | ✗ | `NOW()` | Notification sent |
| `status` | dispatch_notif_status ENUM | ✗ | `SENT` | SENT / ACCEPTED / REJECTED / EXPIRED / CANCELLED |
| `responded_at` | TIMESTAMPTZ | ✓ | NULL | Driver response time |
| `fcm_message_id` | VARCHAR(255) | ✓ | NULL | Firebase message ID |
| `distance_at_notify_m` | INTEGER | ✓ | NULL | Driver distance when notified |

---

### T16 — `driver_current_locations`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `driver_id` | UUID (PK → drivers) | ✗ | — | One row per driver |
| `location` | GEOMETRY(Point,4326) | ✗ | — | Current PostGIS point |
| `accuracy_m` | DECIMAL(8,2) | ✓ | NULL | GPS accuracy |
| `speed_kmh` | DECIMAL(6,2) | ✓ | NULL | Current speed |
| `bearing_deg` | DECIMAL(5,2) | ✓ | NULL | Direction (0–360°) |
| `altitude_m` | DECIMAL(8,2) | ✓ | NULL | Altitude |
| `battery_pct` | SMALLINT | ✓ | NULL | Battery % |
| `is_online` | BOOLEAN | ✗ | `false` | Derived from update time |
| `active_load_id` | UUID → loads | ✓ | NULL | Current active load |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | Most recent GPS update |

---

### T17 — `driver_location_history`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | BIGSERIAL | ✗ | — | Surrogate key (high volume) |
| `driver_id` | UUID → drivers | ✗ | — | Driver reference |
| `load_id` | UUID → loads | ✓ | NULL | Active load at time |
| `location` | GEOMETRY(Point,4326) | ✗ | — | GPS point |
| `accuracy_m` | DECIMAL(8,2) | ✓ | NULL | GPS accuracy |
| `speed_kmh` | DECIMAL(6,2) | ✓ | NULL | Speed |
| `bearing_deg` | DECIMAL(5,2) | ✓ | NULL | Direction |
| `battery_pct` | SMALLINT | ✓ | NULL | Battery level |
| `recorded_at` | TIMESTAMPTZ | ✗ | `NOW()` | **Partition key** |

> **Partitioned by** `RANGE (recorded_at)` — monthly.

---

### T18 — `trip_trajectories`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `trip_id` | UUID → trips | ✗ | — | Parent trip (UNIQUE) |
| `driver_id` | UUID → drivers | ✗ | — | Driver reference |
| `trajectory` | GEOMETRY(LineString,4326) | ✗ | — | Assembled GPS polyline |
| `total_points` | INTEGER | ✗ | `0` | Point count |
| `distance_km` | DECIMAL(10,3) | ✓ | NULL | Calculated length |
| `assembled_at` | TIMESTAMPTZ | ✗ | `NOW()` | Assembly time |

---

### T19 — `notifications`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `recipient_id` | UUID → users | ✗ | — | Recipient |
| `type` | notification_type ENUM | ✗ | — | Event type |
| `title` | VARCHAR(255) | ✗ | — | Notification title |
| `body` | TEXT | ✗ | — | Notification body |
| `data` | JSONB | ✓ | `{}` | Structured payload |
| `channel` | notification_channel ENUM | ✗ | — | PUSH / IN_APP / SMS |
| `read_at` | TIMESTAMPTZ | ✓ | NULL | NULL = unread |
| `deleted_at` | TIMESTAMPTZ | ✓ | NULL | User-deleted |
| `related_load_id` | UUID → loads | ✓ | NULL | Load reference |
| `related_trip_id` | UUID → trips | ✓ | NULL | Trip reference |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

### T20 — `notification_logs`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `notification_id` | UUID → notifications | ✗ | — | Parent notification |
| `channel` | notification_channel ENUM | ✗ | — | Delivery channel |
| `status` | notif_delivery_status ENUM | ✗ | `PENDING` | Delivery status |
| `provider_message_id` | VARCHAR(255) | ✓ | NULL | FCM/SMS message ID |
| `attempt_number` | SMALLINT | ✗ | `1` | Retry count |
| `attempted_at` | TIMESTAMPTZ | ✗ | `NOW()` | Attempt time |
| `delivered_at` | TIMESTAMPTZ | ✓ | NULL | Delivery confirmation |
| `error_message` | TEXT | ✓ | NULL | Failure detail |

---

### T21 — `device_tokens`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `user_id` | UUID → users | ✗ | — | Token owner |
| `fcm_token` | TEXT | ✗ | — | Firebase token |
| `device_type` | VARCHAR(10) | ✗ | — | 'android' or 'ios' |
| `device_id` | VARCHAR(255) | ✓ | NULL | Device fingerprint |
| `app_version` | VARCHAR(20) | ✓ | NULL | App version |
| `is_active` | BOOLEAN | ✗ | `true` | Current token flag |
| `last_used_at` | TIMESTAMPTZ | ✓ | NULL | Last FCM use |
| `registered_at` | TIMESTAMPTZ | ✗ | `NOW()` | Registration time |

---

### T22 — `payments`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `trip_id` | UUID → trips | ✗ | — | Associated trip |
| `load_id` | UUID → loads | ✗ | — | Load reference (denorm) |
| `payer_id` | UUID → users | ✗ | — | Owner (payer) |
| `payee_id` | UUID → users | ✗ | — | Driver (payee) |
| `gross_amount` | DECIMAL(12,2) | ✗ | — | Total agreed amount |
| `platform_commission` | DECIMAL(12,2) | ✗ | `0.00` | Platform fee |
| `net_amount` | DECIMAL(12,2) | ✗ | — | Amount after commission |
| `commission_rate_pct` | DECIMAL(5,2) | ✗ | — | Commission % applied |
| `status` | payment_status ENUM | ✗ | `PENDING` | Payment state |
| `payment_mode` | VARCHAR(50) | ✓ | NULL | CASH / UPI / BANK_TRANSFER |
| `notes` | TEXT | ✓ | NULL | Notes |
| `settled_at` | TIMESTAMPTZ | ✓ | NULL | Settlement time |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

### T23 — `invoices`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `payment_id` | UUID → payments | ✗ | — | Parent payment (UNIQUE) |
| `invoice_number` | VARCHAR(50) | ✗ | — | RDA-2026-00001 (UNIQUE) |
| `s3_key` | TEXT | ✓ | NULL | PDF S3 key |
| `generated_at` | TIMESTAMPTZ | ✗ | `NOW()` | Generation time |
| `total_amount` | DECIMAL(12,2) | ✗ | — | Invoice total |
| `tax_amount` | DECIMAL(12,2) | ✗ | `0.00` | Tax component |

---

### T24 — `wallets`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `user_id` | UUID → users | ✗ | — | Owner (UNIQUE) |
| `balance` | DECIMAL(14,2) | ✗ | `0.00` | Current balance |
| `currency` | CHAR(3) | ✗ | `INR` | ISO 4217 |
| `is_active` | BOOLEAN | ✗ | `true` | Usable flag |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

### T25 — `wallet_transactions`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `wallet_id` | UUID → wallets | ✗ | — | Wallet |
| `type` | wallet_tx_type ENUM | ✗ | — | CREDIT / DEBIT / HOLD / RELEASE |
| `amount` | DECIMAL(12,2) | ✗ | — | Amount (must be > 0) |
| `balance_before` | DECIMAL(14,2) | ✗ | — | Pre-transaction balance |
| `balance_after` | DECIMAL(14,2) | ✗ | — | Post-transaction balance |
| `reference_type` | VARCHAR(50) | ✓ | NULL | 'payment', 'refund', 'commission' |
| `reference_id` | UUID | ✓ | NULL | Referenced entity ID |
| `description` | TEXT | ✓ | NULL | Human description |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

### T26 — `ratings`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `trip_id` | UUID → trips | ✗ | — | Rated trip |
| `rater_id` | UUID → users | ✗ | — | Rater |
| `ratee_id` | UUID → users | ✗ | — | Rated person |
| `rater_role` | rating_role ENUM | ✗ | — | OWNER_RATING_DRIVER / DRIVER_RATING_OWNER |
| `stars` | SMALLINT | ✗ | — | 1–5 (CHECK 1–5) |
| `window_expires_at` | TIMESTAMPTZ | ✗ | — | 48h after trip completion |
| `submitted_at` | TIMESTAMPTZ | ✓ | NULL | NULL = not yet submitted |
| `is_anonymous` | BOOLEAN | ✗ | `false` | Anonymous flag |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | Created at trip completion |

---

### T27 — `reviews`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `rating_id` | UUID → ratings | ✗ | — | Parent rating (UNIQUE) |
| `body` | VARCHAR(500) | ✗ | — | Review text |
| `is_flagged` | BOOLEAN | ✗ | `false` | Admin-flagged |
| `flagged_by` | UUID → users | ✓ | NULL | Admin who flagged |
| `flagged_at` | TIMESTAMPTZ | ✓ | NULL | Flag time |
| `removed_at` | TIMESTAMPTZ | ✓ | NULL | Admin removal |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

### T28 — `audit_logs`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `actor_id` | UUID → users | ✓ | NULL | NULL = system event |
| `actor_role` | VARCHAR(20) | ✓ | NULL | Role at time of action |
| `action` | VARCHAR(100) | ✗ | — | Event code (e.g., KYC_APPROVED) |
| `resource_type` | VARCHAR(50) | ✗ | — | Entity type |
| `resource_id` | UUID | ✓ | NULL | Entity ID |
| `previous_state` | JSONB | ✓ | NULL | Before-state snapshot |
| `new_state` | JSONB | ✓ | NULL | After-state snapshot |
| `ip_address_hash` | CHAR(64) | ✓ | NULL | SHA-256 hashed IP |
| `user_agent` | TEXT | ✓ | NULL | Client user-agent |
| `correlation_id` | UUID | ✓ | NULL | Request correlation ID |
| `created_at` | TIMESTAMPTZ | ✗ | `NOW()` | Event time (PARTITIONED) |

> **Append-only** — no UPDATE or DELETE permitted.

---

### T29 — `system_settings`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `key` | VARCHAR(100) | ✗ | — | Setting key (UNIQUE) |
| `value` | TEXT | ✗ | — | Setting value |
| `data_type` | VARCHAR(20) | ✗ | — | integer / decimal / boolean / string |
| `description` | TEXT | ✓ | NULL | Description |
| `updated_by` | UUID → users | ✓ | NULL | Last SUPER_ADMIN editor |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | Last change |

**Seed values:**

| Key | Value | Description |
|-----|-------|-------------|
| `prde.initial_radius_km` | `10` | Starting PRDE radius |
| `prde.radius_increment_km` | `10` | Expansion per cycle |
| `prde.max_radius_km` | `100` | Maximum PRDE radius |
| `prde.cycle_duration_minutes` | `10` | Timer per cycle |
| `platform.commission_rate_pct` | `8.00` | Platform commission |
| `rating.window_hours` | `48` | Rating submission window |
| `driver.deprioritisation_hours` | `2` | Cooldown duration |
| `driver.rejection_threshold_24h` | `3` | Rejections before cooldown |

---

### T30 — `app_configurations`

| Column | Type | Nullable | Default | Description |
|--------|------|:---:|---------|-------------|
| `id` | UUID | ✗ | `gen_random_uuid()` | Primary key |
| `environment` | VARCHAR(20) | ✗ | — | development / staging / production |
| `feature_flags` | JSONB | ✗ | `{}` | Feature toggles |
| `maintenance_mode` | BOOLEAN | ✗ | `false` | Platform maintenance flag |
| `maintenance_message` | TEXT | ✓ | NULL | Maintenance message |
| `min_app_version_driver` | VARCHAR(20) | ✓ | NULL | Minimum Driver app version |
| `min_app_version_owner` | VARCHAR(20) | ✓ | NULL | Minimum Owner app version |
| `updated_by` | UUID → users | ✓ | NULL | — |
| `updated_at` | TIMESTAMPTZ | ✗ | `NOW()` | — |

---

## Task 4: Relationships

### One-to-One

| Parent | Child | FK | Description |
|--------|-------|----|-------------|
| `users` | `drivers` | `drivers.user_id` | One user → one driver profile |
| `users` | `owners` | `owners.user_id` | One user → one owner profile |
| `users` | `wallets` | `wallets.user_id` | One user → one wallet |
| `loads` | `load_assignments` | `load_assignments.load_id` | One load → one assignment |
| `load_assignments` | `trips` | `trips.assignment_id` | One assignment → one trip |
| `trips` | `proof_of_deliveries` | `pod.trip_id` | One trip → one POD |
| `trips` | `trip_trajectories` | `trajectory.trip_id` | One trip → one trajectory |
| `drivers` | `driver_current_locations` | `dcl.driver_id` | One driver → one current location |
| `payments` | `invoices` | `invoices.payment_id` | One payment → one invoice |
| `ratings` | `reviews` | `reviews.rating_id` | One rating → one optional review |

### One-to-Many

| Parent | Child | FK | Description |
|--------|-------|----|-------------|
| `users` | `refresh_tokens` | `user_id` | Many sessions |
| `users` | `notifications` | `recipient_id` | Many notifications |
| `users` | `device_tokens` | `user_id` | Many devices |
| `users` | `audit_logs` | `actor_id` | Many audited actions |
| `drivers` | `vehicles` | `driver_id` | Many vehicles |
| `drivers` | `kyc_verifications` | `driver_id` | Up to 2 KYC attempts |
| `drivers` | `driver_location_history` | `driver_id` | Many GPS points |
| `owners` | `loads` | `owner_id` | Many loads posted |
| `loads` | `dispatch_cycles` | `load_id` | Many cycles |
| `dispatch_cycles` | `dispatch_notifications` | `cycle_id` | Many driver notifications |
| `trips` | `payments` | `trip_id` | Payment records |
| `wallets` | `wallet_transactions` | `wallet_id` | Many transactions |
| `proof_of_deliveries` | `pod_photos` | `pod_id` | 1–5 photos |
| `notifications` | `notification_logs` | `notification_id` | Many delivery attempts |
| `vehicle_types` | `vehicles` | `type_id` | Many vehicles of that type |

### Many-to-Many (via junction tables)

| Entities | Junction | Notes |
|----------|----------|-------|
| trips ↔ users | `ratings` | 2 ratings per trip (bidirectional) |
| dispatch_cycles ↔ drivers | `dispatch_notifications` | Many drivers per cycle |

---

## Task 5: Constraints

### Primary Keys
- All tables: UUID via `gen_random_uuid()`
- `driver_current_locations`: `driver_id` IS the PK (1 row per driver)
- `driver_location_history`: `BIGSERIAL` (high-volume insert performance)

### Foreign Key ON DELETE Rules

| Relationship | ON DELETE |
|---|---|
| users → drivers/owners | RESTRICT |
| loads → dispatch_cycles | CASCADE |
| dispatch_cycles → notifications | CASCADE |
| trips → pod, trajectory | CASCADE |
| users → audit_logs | SET NULL |
| wallet → transactions | RESTRICT |

### Unique Constraints

| Table | Unique Columns |
|---|---|
| `users` | `(phone)` |
| `users` | `(email)` WHERE NOT NULL |
| `drivers` | `(user_id)` |
| `owners` | `(user_id)` |
| `vehicles` | `(registration_number)` |
| `wallets` | `(user_id)` |
| `load_assignments` | `(load_id)` |
| `invoices` | `(invoice_number)` |
| `ratings` | `(trip_id, rater_id)` |
| `dispatch_notifications` | `(cycle_id, driver_id)` |
| `kyc_verifications` | `(driver_id, attempt_number)` |
| `system_settings` | `(key)` |

### Check Constraints

| Table | Constraint | Rule |
|---|---|---|
| `loads` | `chk_weight_positive` | `weight_kg > 0` |
| `loads` | `chk_price_positive` | `offered_price > 0` |
| `ratings` | `chk_stars_range` | `stars BETWEEN 1 AND 5` |
| `vehicles` | `chk_year_valid` | `year BETWEEN 1980 AND YEAR(NOW())+1` |
| `wallet_transactions` | `chk_amount_positive` | `amount > 0` |
| `payments` | `chk_commission_valid` | `platform_commission <= gross_amount` |
| `kyc_verifications` | `chk_attempt_limit` | `attempt_number BETWEEN 1 AND 2` |
| `pod_photos` | `chk_sort_order` | `sort_order BETWEEN 1 AND 5` |
| `dispatch_cycles` | `chk_radius_positive` | `radius_km > 0` |

---

## Task 6: Enums

| Enum Name | Values |
|---|---|
| `user_role` | DRIVER, LOAD_OWNER, BROKER, ADMIN, SUPER_ADMIN |
| `user_status` | PENDING_VERIFICATION, ACTIVE, INACTIVE, SUSPENDED, DELETED |
| `driver_status` | PENDING_KYC, ACTIVE, INACTIVE, SUSPENDED, BANNED |
| `driver_kyc_status` | PENDING, PENDING_REVIEW, APPROVED, REJECTED, SUSPENDED |
| `driver_availability` | AVAILABLE, UNAVAILABLE, ON_TRIP |
| `vehicle_status` | ACTIVE, INACTIVE, UNDER_MAINTENANCE, DEREGISTERED |
| `load_status` | DRAFT, POSTED, DISPATCHING, ASSIGNED, IN_TRANSIT, DELIVERED, COMPLETED, CANCELLED, EXPIRED, FAILED |
| `trip_status` | PENDING, EN_ROUTE_TO_PICKUP, PICKED_UP, IN_TRANSIT, AT_DELIVERY, DELIVERED, CONFIRMED, DISPUTED, CANCELLED |
| `payment_status` | PENDING, PROCESSING, SETTLED, DISPUTED, REFUNDED, FAILED |
| `dispatch_cycle_status` | ACTIVE, COMPLETED, CANCELLED, FAILED |
| `dispatch_outcome` | ACCEPTED, EXPIRED, MAX_RADIUS_REACHED, MANUALLY_OVERRIDDEN, CANCELLED |
| `dispatch_notif_status` | SENT, DELIVERED, ACCEPTED, REJECTED, EXPIRED, CANCELLED, FAILED |
| `notification_type` | LOAD_AVAILABLE, LOAD_ACCEPTED, LOAD_ASSIGNED, LOAD_EXPIRED, LOAD_CANCELLED, PICKUP_CONFIRMED, IN_TRANSIT, DELIVERY_CONFIRMED, POD_SUBMITTED, KYC_SUBMITTED, KYC_APPROVED, KYC_REJECTED, ACCOUNT_VERIFIED, ACCOUNT_SUSPENDED, RATING_REQUEST, DISPATCH_RADIUS_EXPANDED, PAYMENT_SETTLED, DISPUTE_FILED, DISPUTE_RESOLVED, TRACKING_INTERRUPTED, DOCUMENT_EXPIRY_ALERT, SYSTEM_MAINTENANCE |
| `notification_channel` | PUSH, IN_APP, SMS, EMAIL |
| `notif_delivery_status` | PENDING, SENT, DELIVERED, READ, FAILED, BOUNCED |
| `document_type` | DRIVING_LICENCE, VEHICLE_RC, AADHAAR, PAN, VEHICLE_INSURANCE, VEHICLE_FITNESS, GOODS_PERMIT, PROFILE_PHOTO, POD_PHOTO |
| `document_status` | PENDING, UNDER_REVIEW, APPROVED, REJECTED, EXPIRED, SUPERSEDED |
| `kyc_status` | PENDING, UNDER_REVIEW, APPROVED, REJECTED |
| `assignment_method` | PRDE, MANUAL_ADMIN |
| `rating_role` | OWNER_RATING_DRIVER, DRIVER_RATING_OWNER |
| `wallet_tx_type` | CREDIT, DEBIT, HOLD, RELEASE, COMMISSION_DEDUCTION, REFUND |

---

## Task 7: PostGIS Implementation

### Geometry Columns

| Table | Column | Type | SRID | Description |
|---|---|---|---|---|
| `loads` | `pickup_location` | `GEOMETRY(Point,4326)` | WGS84 | Pickup point |
| `loads` | `delivery_location` | `GEOMETRY(Point,4326)` | WGS84 | Delivery point |
| `driver_current_locations` | `location` | `GEOMETRY(Point,4326)` | WGS84 | Current driver position |
| `driver_location_history` | `location` | `GEOMETRY(Point,4326)` | WGS84 | Historical GPS point |
| `proof_of_deliveries` | `delivery_location` | `GEOMETRY(Point,4326)` | WGS84 | GPS at POD submission |
| `trip_trajectories` | `trajectory` | `GEOMETRY(LineString,4326)` | WGS84 | Assembled trip route |

### GIST Spatial Indexes

| Table | Index | Column |
|---|---|---|
| `driver_current_locations` | `idx_dcl_location_gist` | `location` |
| `driver_location_history` | `idx_dlh_location_gist` | `location` |
| `loads` | `idx_loads_pickup_gist` | `pickup_location` |
| `loads` | `idx_loads_delivery_gist` | `delivery_location` |
| `trip_trajectories` | `idx_trip_traj_gist` | `trajectory` |

### PRDE Radius Query Design

```
Input:
  $origin_lng, $origin_lat  — pickup coordinate
  $radius_m                 — radius in metres (10000, 20000…)
  $vehicle_type_ids         — required vehicle type UUIDs
  $excluded_driver_ids      — already notified in prior cycles

Logic (sequence):
  1. Filter driver_current_locations WHERE ST_DWithin(
       geography(location),
       geography(ST_MakePoint($origin_lng, $origin_lat)),
       $radius_m
     )
  2. JOIN drivers WHERE availability='AVAILABLE'
                    AND status='ACTIVE'
                    AND kyc_status='APPROVED'
                    AND (deprioritised_until IS NULL OR deprioritised_until < NOW())
                    AND id NOT IN $excluded_driver_ids
  3. JOIN vehicles WHERE type_id = ANY($vehicle_type_ids) AND status='ACTIVE'
  4. Compute ST_Distance for admin display (not for notification order)
  5. Result: driver IDs + FCM tokens for batch notification

Performance target with GIST index:
  10K drivers  → < 10ms
  100K drivers → < 50ms
```

---

## Task 8: PRDE Dispatch Tables

### Design Principles

```
dispatch_cycles:
  One row per PRDE timer cycle per load
  Tracks: radius, cycle number, timer expiry, outcome
  BullMQ job IDs stored for cancellation capability

dispatch_notifications:
  One row per driver notified per cycle
  UNIQUE(cycle_id, driver_id) — no re-notification within a cycle
  UNIQUE(load_id, driver_id) — no re-notification across cycles for same load
  (enforced via index on load_id + driver_id, filtered WHERE status NOT IN EXPIRED/CANCELLED)

Acceptance Lock:
  Layer 1: Redis SETNX key=dispatch:lock:{loadId} TTL=30s (network-speed rejection)
  Layer 2: PostgreSQL SELECT FOR UPDATE on loads WHERE status='DISPATCHING'
  No separate dispatch_locks table — prevents deadlock between tables
  First committer wins; subsequent transactions find status='ASSIGNED' and abort
```

### PRDE Query Patterns

```
Check for active dispatch (prevent re-trigger):
  SELECT id FROM dispatch_cycles
  WHERE load_id = $1 AND status = 'ACTIVE' LIMIT 1

All notified drivers across all cycles (deduplication):
  SELECT DISTINCT driver_id FROM dispatch_notifications
  WHERE load_id = $1

Analytics — acceptance by radius:
  SELECT radius_km,
         COUNT(*) FILTER (WHERE outcome='ACCEPTED') AS accepted,
         AVG(EXTRACT(EPOCH FROM completed_at - started_at)/60) AS avg_minutes
  FROM dispatch_cycles
  WHERE load_id = $1
  GROUP BY radius_km ORDER BY radius_km
```

---

## Task 9: Notification Tables

### Notification Flow

```
Create in-app record (notifications table)
       ↓
Enqueue FCM job (BullMQ)
       ↓
FCM Worker sends → INSERT notification_logs (attempt 1)
       ↓
Receipt DELIVERED → UPDATE notification_logs.status
Receipt FAILED → Retry (attempt 2, 3) with exponential backoff
       ↓
After 3 failures → status=FAILED, SMS fallback for critical types
```

### Deduplication

```
PRDE dispatch offers: UNIQUE(cycle_id, driver_id) on dispatch_notifications
In-app notifications: No hard dedup — frontend handles display idempotency
Push notifications: Idempotency via BullMQ jobId = notif:{userId}:{type}:{resourceId}
```

### Retention

```
In-app notifications: 90 days from created_at (soft delete + physical cleanup cron)
notification_logs: 90 days then partition drop
device_tokens: Cleaned if last_used_at > 30 days
```

---

## Task 10: GPS History Strategy

### Two-Table Design

```
driver_current_locations (HOT):
  Purpose: Instant lookup for PRDE radius queries
  Size: 1 row per driver → always small
  Write: UPSERT on every GPS update
  Read: PRDE ST_DWithin query, owner live tracking
  Retention: Permanent (updated in place)

driver_location_history (COLD):
  Purpose: Full historical audit trail, trajectory assembly, disputes
  Size: Millions of rows (high write volume)
  Write: INSERT only (async via BullMQ worker)
  Read: Trip trajectory assembly, dispute resolution, analytics
  Retention: 90 days rolling (partition drop)
  Partitioning: RANGE by recorded_at (monthly partitions)
```

### GPS Write Path

```
Every GPS update:
  STEP 1 (synchronous): UPSERT driver_current_locations
  STEP 2 (async BullMQ): INSERT driver_location_history (correct partition)
  STEP 3 (if load active): Push to owner SSE connection
```

### Retention Strategy

| Data | Primary Retention | Archive Destination |
|---|---|---|
| `driver_current_locations` | Permanent | N/A |
| `driver_location_history` | 90 days (partition drop) | S3 Glacier (Parquet) |
| `trip_trajectories` | 1 year | Archive table |
| Dispute-flagged trip data | Indefinite | Primary DB (admin flag) |

---

## Task 11: Audit Logging

### Principles

```
1. APPEND-ONLY — No UPDATE or DELETE ever
2. ACTOR NULLABLE — System events have actor_id = NULL
3. JSONB STATE — Before/after snapshots stored as JSON
4. IP HASHING — IP stored as SHA-256 (DPDPA compliance)
5. PARTITION — Monthly RANGE partition for performance + archival
6. INDEXED — actor_id, action, resource_type, resource_id, created_at
```

### Event Catalogue (25 events)

| Event Code | Actor | Trigger |
|---|---|---|
| `USER_REGISTERED` | System | OTP verified, account created |
| `USER_LOGIN` | User | Token issued |
| `USER_LOGIN_FAILED` | System | Bad OTP |
| `USER_ACCOUNT_LOCKED` | System | 5 failed attempts |
| `USER_LOGOUT` | User | Token revoked |
| `USER_LOGOUT_ALL` | User | All tokens revoked |
| `TOKEN_REUSE_DETECTED` | System | Revoked token presented |
| `DRIVER_KYC_SUBMITTED` | Driver | Documents uploaded |
| `DRIVER_KYC_APPROVED` | Admin | KYC approved |
| `DRIVER_KYC_REJECTED` | Admin | KYC rejected |
| `OWNER_VERIFIED` | Admin | Owner account verified |
| `ACCOUNT_SUSPENDED` | Admin | Account suspended |
| `ACCOUNT_REINSTATED` | Admin | Account reinstated |
| `LOAD_CREATED` | Owner | Load posted |
| `LOAD_CANCELLED` | Owner/Admin | Load cancelled |
| `LOAD_MANUALLY_ASSIGNED` | Admin | PRDE bypassed |
| `LOAD_FORCE_CANCELLED` | Admin | Force cancel |
| `LOAD_EXPIRED` | System | PRDE max radius |
| `DRIVER_DEPRIORITISED` | System | 3 rejections in 24h |
| `DISPUTE_FILED` | User | Dispute submitted |
| `DISPUTE_RESOLVED` | Admin | Dispute closed |
| `CONFIG_CHANGED` | SuperAdmin | Platform config updated |
| `RATING_REMOVED` | Admin | Policy violation |
| `DOCUMENT_ACCESSED` | Admin/System | KYC/POD viewed |
| `WALLET_TRANSACTION` | System | Wallet credited/debited |

---

## Task 12: Soft Delete Strategy

### Pattern

```
Column: deleted_at TIMESTAMPTZ DEFAULT NULL
Delete: UPDATE {table} SET deleted_at = NOW() WHERE id = $1
Query:  All standard queries must include WHERE deleted_at IS NULL
Index:  Partial index on active rows only:
        CREATE INDEX idx_{table}_active ON {table}(id) WHERE deleted_at IS NULL
```

### Tables With Soft Delete

| Table | Reason |
|---|---|
| `users` | DPDPA right-to-erasure compliance |
| `drivers` | Preserve trip history on deactivation |
| `owners` | Preserve load history |
| `vehicles` | Preserve trip audit trail |
| `loads` | Retain for payment/dispute |
| `notifications` | User-deleted from notification centre |
| `reviews` | Admin removal of policy violations |

### Tables WITHOUT Soft Delete

| Table | Reason |
|---|---|
| `audit_logs` | Immutable — never deleted |
| `wallet_transactions` | Financial ledger — never deleted |
| `payments` | Financial record — never deleted |
| `driver_location_history` | Partition drop handles cleanup |
| `dispatch_cycles` | System record |

---

## Task 13: Timestamp Strategy

### Standard Columns

| Column | Type | Default | Updatable | Rule |
|---|---|---|---|---|
| `created_at` | TIMESTAMPTZ | `NOW()` | ✗ Never | Set once at insert |
| `updated_at` | TIMESTAMPTZ | `NOW()` | ✓ Via trigger | Auto-updated on every UPDATE |
| `deleted_at` | TIMESTAMPTZ | NULL | ✓ On soft delete | Set when soft-deleted |

### Rules

```
ALL timestamps stored in UTC (TIMESTAMPTZ enforces this)
Database server timezone = UTC (postgresql.conf: timezone = 'UTC')
Application layer converts to user's local timezone for display only
No TIMESTAMP WITHOUT TIME ZONE columns permitted anywhere in the schema
All date comparisons use NOW() which returns UTC

Auto-update trigger:
  Function set_updated_at() sets NEW.updated_at = NOW() on every UPDATE
  Applied to: users, drivers, owners, vehicles, loads, trips,
              notifications, payments, wallets, system_settings
```

---

## Task 14: Partitioning Strategy

### Tables Requiring Partitioning

#### `driver_location_history` — RANGE by `recorded_at` (Monthly)

```
Why: Millions of rows/day; queries are always time-bounded;
     partition drop is instantaneous (no row-level delete vacuuming)

Partitions:
  driver_location_history_2026_08  ← Aug 2026
  driver_location_history_2026_09  ← Sep 2026
  ... auto-created monthly by cron job

Maintenance:
  Create next month's partition: last day of current month
  Drop partitions older than 90 days: monthly cron (returns storage instantly)
```

#### `audit_logs` — RANGE by `created_at` (Monthly)

```
Why: Append-only, grows indefinitely; admin queries always date-bounded;
     3-year compliance retention manageable via partition archival
Archive: Monthly partitions older than 3 years exported to S3 then dropped
```

#### `notification_logs` — RANGE by `attempted_at` (Monthly)

```
Why: High volume (many delivery attempts); queries always recent data;
     old partitions dropped after 90 days without impacting active data
```

---

## Task 15: Indexing Strategy

### Identity Indexes

| Table | Index | Columns | Type | Purpose |
|---|---|---|---|---|
| `users` | `idx_users_phone` | `(phone)` | UNIQUE B-tree | Login lookup |
| `users` | `idx_users_role_status` | `(role, status)` | B-tree | Role filtering |
| `drivers` | `idx_drivers_user_id` | `(user_id)` | B-tree | User→driver |
| `drivers` | `idx_drivers_availability` | `(availability, status, kyc_status)` | Composite | PRDE pool |
| `drivers` | `idx_drivers_deprioritised` | `(deprioritised_until)` WHERE NOT NULL | Partial | Cooldown check |
| `owners` | `idx_owners_user_id` | `(user_id)` | B-tree | User→owner |
| `refresh_tokens` | `idx_rt_token_hash` | `(token_hash)` | B-tree | Token lookup |
| `refresh_tokens` | `idx_rt_user_active` | `(user_id)` WHERE revoked=false | Partial | Active sessions |

### Geospatial GIST Indexes

| Table | Index | Column | Purpose |
|---|---|---|---|
| `driver_current_locations` | `idx_dcl_location_gist` | `location` | PRDE radius query |
| `driver_location_history` | `idx_dlh_location_gist` | `location` | Historical geo |
| `loads` | `idx_loads_pickup_gist` | `pickup_location` | Pickup proximity |
| `loads` | `idx_loads_delivery_gist` | `delivery_location` | Delivery proximity |

### Load & Dispatch Indexes

| Table | Index | Columns | Purpose |
|---|---|---|---|
| `loads` | `idx_loads_owner_status` | `(owner_id, status)` | Owner's load list |
| `loads` | `idx_loads_status_created` | `(status, created_at DESC)` | Admin table |
| `dispatch_cycles` | `idx_dc_load_id` | `(load_id)` | Load dispatch history |
| `dispatch_cycles` | `idx_dc_active` | `(status)` WHERE ACTIVE | Monitoring |
| `dispatch_notifications` | `idx_dn_cycle_driver` | `(cycle_id, driver_id)` | Dedup |
| `dispatch_notifications` | `idx_dn_load_driver` | `(load_id, driver_id)` | Already-notified |

### Trip & GPS Indexes

| Table | Index | Columns | Purpose |
|---|---|---|---|
| `trips` | `idx_trips_driver_status` | `(driver_id, status)` | Driver active trip |
| `trips` | `idx_trips_owner` | `(owner_id, created_at DESC)` | Owner history |
| `driver_location_history` | `idx_dlh_driver_time` | `(driver_id, recorded_at DESC)` | Per-driver history |
| `driver_location_history` | `idx_dlh_load_time` | `(load_id, recorded_at)` WHERE load_id IS NOT NULL | Trip trajectory |

### Notification & Payment Indexes

| Table | Index | Columns | Purpose |
|---|---|---|---|
| `notifications` | `idx_notifs_recipient_unread` | `(recipient_id, created_at DESC)` WHERE read_at IS NULL | Notification centre |
| `notification_logs` | `idx_nl_status_retry` | `(status, attempt_number)` WHERE FAILED | Retry queue |
| `payments` | `idx_payments_driver` | `(payee_id, status)` | Driver earnings |
| `wallet_transactions` | `idx_wt_wallet_time` | `(wallet_id, created_at DESC)` | Wallet statement |

### Audit Indexes

| Table | Index | Columns | Purpose |
|---|---|---|---|
| `audit_logs` | `idx_al_actor_time` | `(actor_id, created_at DESC)` | User activity |
| `audit_logs` | `idx_al_action` | `(action, created_at DESC)` | Action reporting |
| `audit_logs` | `idx_al_resource` | `(resource_type, resource_id)` | Entity audit |

---

## Task 16: Archival Strategy

| Table | Primary Retention | Archive Trigger | Destination | Delete? |
|---|---|---|---|---|
| `driver_location_history` | 90 days (partitions) | Monthly cron | S3 Glacier (Parquet) | Yes — partition drop |
| `audit_logs` | 3 years (partitions) | Quarterly | S3 Standard (compliance) | After confirm |
| `notification_logs` | 90 days | Monthly | S3 Glacier | Yes — partition drop |
| `notifications` | 90 days (soft-deleted) | Monthly cleanup | None | Yes — physical delete |
| `trips` | 2 years | Bi-annual | `trips_archive` table | After confirm |
| `dispatch_cycles` | 1 year | Annual | Cold archive table | After confirm |
| `payments` / `invoices` | 7 years (legal) | Annual | S3 Standard + versioned | **Never** |
| `wallet_transactions` | 7 years (legal) | Annual | S3 Standard + versioned | **Never** |

### S3 Archive Structure

```
s3://{bucket}/archives/
  ├── gps/{year}/{month}/driver_location_history.parquet
  ├── audit/{year}/{quarter}/audit_logs.parquet
  ├── trips/{year}/trips.parquet
  └── financial/{year}/payments_invoices_wallets.parquet
```

---

## Task 17: Backup & Recovery Strategy

### Backup Layers

```
LAYER 1 — Continuous WAL Archiving
  WAL streamed continuously to S3
  Enables PITR to any second within 7-day window
  RPO: ~0 seconds | RTO: ~30 minutes

LAYER 2 — Daily Full Backups
  Schedule: 1:00 AM IST daily
  Method: pg_basebackup / managed snapshot
  Retention: 30 daily snapshots
  Storage: S3 (cross-region)

LAYER 3 — Weekly pg_dump
  Schedule: Sunday 2:00 AM IST
  Format: Custom compressed
  Retention: 52 weeks

LAYER 4 — Streaming Read Replicas (Hot Standby)
  Replica 1: Synchronous — zero data loss failover
  Replica 2: Asynchronous — analytics isolation
  Failover: Promote Replica 1 in < 30 seconds
```

### Recovery Scenarios

| Scenario | Method | RTO | RPO |
|---|---|---|---|
| Accidental table truncation | PITR restore to T-1 second | 1–2 hours | ~0 |
| Complete DB server failure | Promote read replica | < 5 minutes | ~0 |
| Data corruption / silent bug | PITR to pre-corruption point | 2–4 hours | ~0 to seconds |
| Ransomware / total loss | Restore from S3 weekly dump | 4–8 hours | Up to 7 days |

### Backup Verification

```
Monthly automated test:
  1. Restore latest backup to ephemeral PostgreSQL instance
  2. Validate schema (all tables, indexes, extensions present)
  3. Run FK integrity checks
  4. Run application smoke tests
  5. Log result to monitoring
  6. Alert if verification fails
```

---

## Task 18: Performance Strategy

### Slow Query Prevention

```
Index rules:
  All FK columns have B-tree indexes
  All frequent WHERE columns indexed
  All ORDER BY + pagination columns indexed
  EXPLAIN ANALYZE run on every query before production merge

Query rules:
  Always paginate (LIMIT + OFFSET or cursor)
  Never SELECT * — specify columns explicitly
  No N+1 patterns — use JOINs in repositories
  Cache system_settings in Redis (TTL 10 min)

Timeouts:
  statement_timeout = 30s
  lock_timeout = 5s
  idle_in_transaction_session_timeout = 60s

Connection management:
  PgBouncer in transaction mode
  Max pool: 100 connections
  Per API instance: 20 connections max
```

### Deadlock Prevention

```
Lock acquisition order (always in this sequence):
  1. users → 2. drivers → 3. loads → 4. trips

PRDE acceptance sequence:
  Redis SETNX → DB SELECT FOR UPDATE (never reversed)
  No external API calls inside transactions
  Commit as quickly as possible

Monitoring:
  Alert: deadlock count > 0 per 10 minutes
  Alert: lock wait > 5 seconds
  Alert: idle transaction > 60 seconds
```

### Duplicate Data Prevention

```
Database-level: Unique constraints on all business keys
PRDE: SELECT FOR UPDATE ensures single winner
Application: Idempotency keys stored in Redis (TTL 60s)
             Key = hash(userId + endpoint + requestBody)
             Second call with same key returns cached response
```

### Storage Growth Control

```
GPS data (largest volume):
  ~500 bytes/row × 120 updates/hour/driver
  Strategy: 90-day partition drop (returns storage instantly)
  Archive: Parquet to S3 Glacier (10x compression)

Autovacuum tuning:
  autovacuum_vacuum_scale_factor = 0.01   (trigger at 1% dead rows)
  autovacuum_analyze_scale_factor = 0.005
  REINDEX if index bloat > 30% (monthly check with pg_bloat_check)

JSONB column size limits:
  audit_logs.previous_state / new_state: 64 KB max
  notifications.data: 10 KB max
  Monitor with pg_column_size()
```

### Read Scaling

```
Read Replica 2 → Standard API reads (load lists, profiles, history)
Read Replica 1 → Analytics & reporting (long-running, isolated)
Primary         → All writes + PRDE queries (must be fresh)

Redis cache:
  Driver location  → TTL 5 min  (eliminates PRDE DB reads)
  system_settings  → TTL 10 min (eliminates config DB reads)
  User profile     → TTL 5 min  (reduces per-request DB hits)
  vehicle_types    → TTL 1 hour (rarely changes)
```

---

## Database Dictionary

### 30 Tables Summary

| # | Table | Domain | Est. Rows/Day | Partitioned |
|---|---|---|---|---|
| 1 | users | Identity | 10–100 | No |
| 2 | drivers | Identity | 5–50 | No |
| 3 | owners | Identity | 5–50 | No |
| 4 | refresh_tokens | Identity | 100–1,000 | No |
| 5 | vehicle_types | Vehicle | ~0 (static) | No |
| 6 | vehicles | Vehicle | 5–50 | No |
| 7 | documents | Document | 20–200 | No |
| 8 | kyc_verifications | Document | 5–50 | No |
| 9 | loads | Load | 50–500 | No |
| 10 | load_assignments | Load | 40–400 | No |
| 11 | dispatch_cycles | Dispatch | 100–1,000 | No |
| 12 | dispatch_notifications | Dispatch | 500–5,000 | No |
| 13 | trips | Trip | 40–400 | No |
| 14 | proof_of_deliveries | Trip | 40–400 | No |
| 15 | pod_photos | Trip | 150–1,500 | No |
| 16 | trip_trajectories | Trip | 40–400 | No |
| 17 | trip_waypoints | Trip | 500–5,000 | No |
| 18 | driver_current_locations | GPS | ~10K updates (UPSERT) | No |
| 19 | driver_location_history | GPS | 500K–5M | **Yes (monthly)** |
| 20 | notifications | Notification | 500–5,000 | No |
| 21 | notification_logs | Notification | 1,000–10,000 | **Yes (monthly)** |
| 22 | device_tokens | Notification | 10–100 | No |
| 23 | payments | Financial | 40–400 | No |
| 24 | invoices | Financial | 40–400 | No |
| 25 | wallets | Financial | 10–100 | No |
| 26 | wallet_transactions | Financial | 100–1,000 | No |
| 27 | ratings | Social | 80–800 | No |
| 28 | reviews | Social | 40–400 | No |
| 29 | audit_logs | System | 500–5,000 | **Yes (monthly)** |
| 30 | system_settings | System | ~0 | No |
| + | app_configurations | System | ~0 | No |

---

*RDA-DB-2026-003 v1.0.0 | Phase 3 Database Design Blueprint — Complete*
*Next: Phase 4 — UI/UX Design System*
