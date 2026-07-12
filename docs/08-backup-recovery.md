# PostgreSQL Backup & Disaster Recovery

## Automated Backups (Recommended)

In production environments, managed PostgreSQL services (such as Supabase, AWS RDS, or standard VPS cron setups) should be configured with:
- **Automated backups**: Set up daily backups with a minimum 7-day retention policy.
- **Geo-redundant backup**: Keep backup archives in a different region or cloud provider.
- **Point-in-time restore (PITR)**: Enable write-ahead logging (WAL) archiving to support restore capabilities to any specific timestamp.

## Scheduled Snapshots (Logical)

A logical backup script should be run nightly via a cron job or automation runner, uploading the archive to Cloudinary or a secure private storage bucket (e.g. AWS S3-compatible):

```bash
# Generate a compressed backup file
pg_dump "$DATABASE_URL" -Fc -f loadmatch_$(date +%F).dump

# Upload the dump to your secure storage bucket
aws s3 cp loadmatch_$(date +%F).dump s3://your-logistics-backups/database/
```

## Rollback & Restore Procedure

In the event of a disaster recovery or database corruption:

1. **Stop client connections**: Stop the application server (e.g. `docker compose down` or stop VPS process) to prevent partial writes.
2. **Restore database**:
   ```bash
   # Recreate clean database schema
   pg_restore -d "$DATABASE_URL" --clean --no-owner loadmatch_backup.dump
   ```
3. **Verify schema**: Run `npx prisma db validate` to check configuration alignment.
4. **Update connection settings**: If restoring to a new database host, update the `DATABASE_URL` environment variable.
5. **Restart application**: Start the API server and monitor the `/api/health` endpoint.

## RTO / RPO Targets

| Tier | Recovery Point Objective (RPO) | Recovery Time Objective (RTO) |
|------|-----|-----|
| Production | 1 hour | 4 hours |
| Staging | 24 hours | 8 hours |

## Verification & Testing

Quarterly: Restore a nightly backup to a local development or staging environment and run manual verification checks (user login, active booking checks, wallet status).
