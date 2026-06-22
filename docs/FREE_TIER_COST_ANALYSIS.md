# Free-Tier Cost and Sustainability Analysis

## Assumptions (Student/Demo Scale)

- 150 daily active users
- 30 API calls/user/day average
- 20% write operations
- 500 MB media uploads/month
- 15 days active usage per month

## Estimated Monthly Usage

- API invocations: ~675,000/month
- Data egress (API JSON): ~12-18 GB/month
- File storage growth: ~0.5-1.0 GB/month
- Log events: sampled to <= 1 GB/month ingest

## Free-Tier Envelope (Practical)

- Azure Functions Consumption: very low cost at this traffic profile.
- Cosmos DB free tier/serverless: acceptable if queries are indexed and paginated.
- Blob Storage: free/near-free at low media footprint.
- App Insights: must enable sampling and cap verbose logs.

## Risk Warnings

1. Burst chat traffic can exceed free execution/DB throughput.
2. Large uncompressed image uploads can exceed free storage/egress envelope.
3. Debug-level logs in production can consume App Insights allowance quickly.

## Guardrails Implemented/Required

- Pagination defaults and max page size caps.
- Rate limits by endpoint category.
- Client retry policy with max 3 attempts and exponential backoff.
- Upload size constraints + compression before upload.
- Log sampling + redact sensitive fields.

## Sustainability Verdict

For classroom, portfolio, and pilot usage, this architecture is sustainable in Azure for Students free limits. For commercial scale, migrate to budgeted paid SKUs with alert-driven spend caps.
