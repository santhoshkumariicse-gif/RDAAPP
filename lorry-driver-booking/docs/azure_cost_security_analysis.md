# Azure Cost & Security Analysis

## Cost Optimization (Free Tier Compliance)
This architecture has been designed strictly around **Microsoft Azure for Students** and free-tier limits:

1. **Azure App Service (Backend)**: Uses `F1 (Free)` tier. 60 CPU minutes/day.
   - *Optimization*: Added `apicache` to serve lightweight requests instantly without hitting Prisma/PostgreSQL.
2. **Azure Static Web Apps (Frontend)**: Uses `Free` tier. Includes global hosting and SSL.
   - *Optimization*: Vite build configured with `esbuild` minification and 500kb chunk limits.
3. **Azure Database for PostgreSQL**: Uses `Standard_B1ms` Flexible Server. (Free for 12 months with Azure Free Account/Students).
   - *Optimization*: Added `connection_limit=5` to prevent exhausting connection pools on the burstable instance.
4. **Application Insights**: 5GB/month free ingestion.

**Estimated Monthly Cost:** $0.00

## Security Audit Summary
1. **Infrastructure**: PostgreSQL is firewalled. SSL is enforced on App Service and Static Web Apps.
2. **Backend**: `helmet`, `cors`, and `express-rate-limit` implemented. Prisma prevents SQL injection.
3. **Mobile**: Offline caching uses safe headers. ProGuard configured to obscure release code.
4. **CI/CD**: Uses GitHub Actions with explicit secrets injection. No hardcoded `.env` files in the repository.
