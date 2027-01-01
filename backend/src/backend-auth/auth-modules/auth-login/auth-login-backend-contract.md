# auth-login — Master Domain Contract

| Method | Path | Owner Sub-Module | Auth | Rate Limit Tier | SLA Tier |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/login` | `login-credentials-and-demo-access` | `@Public()` | `PUBLIC_AUTH` (5/min) | `TIER_2_STANDARD_CRUD` (200ms) |

Emitted Events: `AUTH.SESSION.CREATED`, `AUTH.ACCOUNT.LOCKED`.
