# Domain Contract — `auth-password-reset`

| Method | Path | Plane | Auth |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/password-reset/request` | `MASTER_DB` | `@Public()` + `PUBLIC_AUTH` rate limit |
| `POST` | `/api/v1/auth/password-reset/verify` | `MASTER_DB` | `@Public()` + `PUBLIC_AUTH` rate limit |
| `POST` | `/api/v1/auth/password-reset/confirm` | `MASTER_DB` | `@Public()` + `PUBLIC_AUTH` rate limit |

- **Emitted Events:** `AUTH.PASSWORD.RESET_COMPLETED`
- **Owned Tables:** `MASTER_DB.auth_password_reset_challenges`
