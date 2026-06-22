# API Error Handling Matrix

| Scenario | Expected Status | Current handling | Client strategy |
|---|---:|---|---|
| Missing token | 401 | Auth middleware rejects | Redirect login, clear stale token |
| Expired token | 401 | JWT verify fails | Silent refresh (if available) else relogin |
| Invalid input | 400 | Validation middleware/controller checks | Show field-level errors |
| Malformed JSON | 400 | Express JSON parser error path | Retry with sanitized payload |
| Unauthorized role | 403 | `authorize()` middleware | Hide forbidden action, show permission error |
| Not found route | 404 | Global route handler | Show retry + support link |
| Rate limit exceeded | 429 | Express rate limiter | Backoff with jitter |
| DB unavailable | 503/500 | Health + controller error handler | Offline queue, retry later |
| Storage upload failure | 500 | Upload middleware/controller error | Preserve local draft and retry |
| Timeout upstream | 504/500 | Gateway/app timeout fallback | Retry up to 3 times |
| Corrupted response | client parse error | Client guard/parsing fallback | Show safe generic error |
| Invalid headers | 400 | Input validation | Rebuild request headers |
| Version mismatch | 400/426 | Version guard (recommended) | Prompt app update |
| Server unavailable | 503 | Health check failure | Read-only/offline mode |
| Network disconnected | client error | Fetch/Axios exception | Queue request and replay |

## Required Negative Tests

- Auth: missing, malformed, expired, revoked tokens.
- Input: empty fields, oversized payload, invalid enum/date/range.
- Protocol: malformed JSON, unsupported content-type.
- Capacity: rate limit and concurrent requests.
- Fault injection: DB/storage unavailable, forced timeout.
