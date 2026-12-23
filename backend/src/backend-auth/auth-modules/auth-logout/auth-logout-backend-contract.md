# auth-logout — Master Domain Contract

| Method | Path | Owner Sub-Module | Auth | Idempotency | Rate Limit Tier | SLA Tier |
| --- | --- | --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/logout` | `logout-session-termination` | `@Public()` (signature-verified bearer/refresh) | UUIDv4 required | `PUBLIC_AUTH_REFRESH` | `TIER_2_STANDARD_CRUD` (200ms) |

Emitted Events: `AUTH.SESSION.REVOKED`.
