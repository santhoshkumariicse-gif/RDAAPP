# PostgreSQL Backup & Disaster Recovery

## Azure Flexible Server (recommended)

- **Automated backups**: Enabled by default (7–35 day retention configurable)
- **Geo-redundant backup**: Enable for production DR
- **Point-in-time restore**: Any moment within retention window

```bash
az postgres flexible-server restore \
  --resource-group loadmatch-rg \
  --name loadmatch-pg-restored \
  --source-server loadmatch-pg \
  --restore-time "2026-05-19T10:00:00Z"
```

## Scheduled snapshots (logical)

Nightly `pg_dump` to Azure Blob Storage via GitHub Actions or Azure Automation:

```bash
pg_dump "$DATABASE_URL" -Fc -f loadmatch_$(date +%F).dump
az storage blob upload -f loadmatch_$(date +%F).dump -c backups -n loadmatch/
```

## Rollback procedure

1. Stop App Service to prevent writes
2. Restore database to new server or PITR instance
3. Update `DATABASE_URL` in App Service configuration
4. Run `npm run migrate` if schema drift
5. Restart App Service and verify `/api/health`

## RTO / RPO targets

| Tier | RPO | RTO |
|------|-----|-----|
| Production | 1 hour | 4 hours |
| Staging | 24 hours | 8 hours |

## Test restores

Quarterly: restore backup to staging and run smoke tests (login, list loads, tracking).
