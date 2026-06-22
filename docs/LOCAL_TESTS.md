# Local backend test and validation

Prerequisites:
- Use Node 18 LTS for backend tests (nvm recommended).
- Install PostgreSQL or use the GitHub Actions local service settings for CI.

Example with `nvm`:

```bash
nvm install 18
nvm use 18
cd backend
npm ci
npm test

# Start the API and verify health
PORT=5002 DATABASE_URL=postgresql://postgres:postgres@localhost:5432/lorrybook npm start &
curl -sf http://localhost:5002/api/health
```

If you see engine warnings (Node >18), switch to Node 18 first. The project `backend/package.json` declares `"engines": { "node": ">=18 <19" }`.
