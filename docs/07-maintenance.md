# Maintenance Workflow

## Weekly

- Review application server logs and error rates
- Check dependency audit: `npm audit` in `backend/`, `flutter pub outdated` in `mobile/`
- Verify backup snapshots completed (see backup doc)

## Monthly

- Apply security patches to Docker container base images
- Rotate JWT secrets in the server configuration (staged: issue new secrets, deploy, revoke old)
- Review suspended users and audit logs (`GET /api/admin/all-data`)

## Automated dependency updates

Enable **Dependabot** on GitHub:

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: /backend
    schedule: { interval: weekly }
  - package-ecosystem: pub
    directory: /mobile
    schedule: { interval: weekly }
```

## Incident management

1. **Detect** — Alert fires or user report
2. **Triage** — Check `/api/health`, Winston/Morgan logs, Postgres metrics
3. **Mitigate** — Scale containers, rollback deployment image
4. **Resolve** — Hotfix branch $\rightarrow$ CI $\rightarrow$ deploy
5. **Post-mortem** — Document root cause within 48h

## Vulnerability scanning

- CI runs `npm audit --audit-level=high`
- Optional: Snyk or GitHub Advanced Security on push
