# PostgreSQL on Azure and Prisma migration

This document explains how to run the project on PostgreSQL locally (Docker) and how to provision and connect an Azure Database for PostgreSQL for production.

Local (docker-compose)
- A `postgres` service has been added to `docker-compose.yml` for local development. It creates a database `lorrydb` with user `postgres` / password `postgres` and exposes port `5432`.
- The backend `DATABASE_URL` now falls back to `postgresql://postgres:postgres@postgres:5432/lorrydb?schema=public` when `DATABASE_URL` is not set.

Azure setup (summary)
1. Provision an Azure Database for PostgreSQL (Flexible Server recommended).
   - Choose region, performance tier, and enable Public access / VNet as appropriate.
   - Configure firewall rules to allow your app or CI runner to connect.
2. Create a database user and database name (for example: `app_user` / `app_db`).
3. Obtain the connection string. Azure will provide a format like:

   postgres://<user>@<server>:<password>@<host>:5432/<database>

4. Construct `DATABASE_URL` for Prisma/Node with required options (include SSL for Azure):

   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public&sslmode=require"

   If your environment or hosting requires a different SSL handling, adjust accordingly.

5. Set `DIRECT_URL` (if used) to the same connection string without `schema` query or as your deployment requires.

6. In your App Service / container settings / Azure Web App configuration, add the environment variables:
   - `DATABASE_URL` (the connection string above)
   - `DIRECT_URL` (optional; match your Prisma settings)
   - Other required env vars: `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, etc.

Deploying Prisma migrations on Azure
- For production, run:

  npx prisma migrate deploy

  This applies all migrations to the production database.

- If you don't use migrations and prefer schema push (not recommended for production), you can run:

  npx prisma db push

Seeding data
- After migrations, run the seed script (if needed):

  cd backend
  npm run seed

Data migration from MongoDB (if applicable)
- If you have existing data in MongoDB, you must migrate it to PostgreSQL. High-level options:
  - Write a Node script that reads from MongoDB (using the existing Mongoose models or `mongodb` driver) and writes into Postgres via Prisma client.
  - Use ETL tools (e.g., migrate via a temporary transforms service or third-party tools).
- Steps for a simple Node-based migration:
  1. Add a script `scripts/migrate-mongo-to-postgres.js` that connects to Mongo and to Prisma.
  2. For each collection, map fields to Prisma models and insert using `prisma.<model>.create()`.
  3. Run the script once and verify data integrity.

Cleanup
- Remove `mongoose` if fully unused: uninstall and remove from `backend/package.json` and update `package-lock.json` (`npm prune` / `npm install`). Only do this after confirming no code relies on Mongoose.

Notes and troubleshooting
- Azure enforces SSL for connections by default; ensure `sslmode=require` or proper SSL options are present in the connection string.
- For automated deployment (CI/CD), run `npx prisma migrate deploy` during the release pipeline.
- If you need help writing a migration script from MongoDB to PostgreSQL, I can scaffold one for your collections.

