# auth-session — Master Domain Contract

| Method | Path | Owner Sub-Module | Auth | Rate Limit Tier | Status |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/v1/auth/me` | `session-status-refresh-and-restore` | Bearer JWT | `AUTHENTICATED_READ` | Active |
| `POST` | `/api/v1/auth/refresh` | `session-status-refresh-and-restore` | `@Public()` + Refresh JWT | `PUBLIC_AUTH_REFRESH` | Active |
| `POST` | `/api/v1/auth/set-cookie` / `set_cookie` | `session-status-refresh-and-restore` | `@Public()` | Default | `410 Gone` |
| `POST` | `/api/v1/auth/exit-ghost-login` / `exit_ghost_login` | `session-ghost-restoration` | Bearer JWT + UUIDv4 Idempotency-Key | `AUTHENTICATED_WRITE` | Stub (`Rule 81`) |
