# Day 1 Production Launch Checklist

## Objective
Complete security freeze and secrets rotation for production launch readiness.

## Owners
- Security Engineer: secrets rotation lead and verification
- Backend Lead: API and auth validation after secret updates
- DevOps Engineer: deployment secret store and CI secret updates
- QA Lead: smoke-test sign-off after rotation
- Product Manager: go/no-go decision log for Day 1 completion

## Tasks
1. Freeze non-launch changes for 24 hours.
2. Rotate all sensitive credentials:
   - JWT secret
   - database credentials (all environments)
   - Stripe key
   - Gemini key
   - SMTP password
   - OAuth client credentials (if compromised)
   - admin bootstrap password
3. Update secret stores:
   - local env files
   - CI/CD secret settings
   - deployment platform secret manager
4. Invalidate old credentials and verify they no longer work.
5. Run post-rotation validation:
   - backend starts successfully
   - frontend loads and can authenticate
   - booking and payment critical APIs respond correctly
6. Record evidence (screenshots/log links) in release notes.

## Acceptance Criteria
- No active credentials appear in repository files.
- All rotated credentials are stored only in environment secret stores.
- Old credentials are revoked and rejected by providers.
- Backend health endpoint returns healthy after restart.
- Critical user journey smoke tests pass:
  - login/logout
  - create booking
  - confirm/start/complete booking
  - create checkout session
- Day 1 completion signed by Security Engineer and QA Lead.

## Command Checklist
```powershell
# Backend boot check
cd backend
npm run dev

# Frontend build check
cd ../frontend
npm run build
```

## Day 1 Exit Gate
Proceed to Day 2 only if all acceptance criteria are met and evidence is attached.