# Contract — `manager-dashboard/profile-and-security`

## 1. HTTP Endpoints (1:1 Frontend Parity)
| Method | Path | Auth & Guard | Idempotency | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/profile` | JWT + `@Roles(UserRole.MANAGER)` | None | `{ id, name, email, phone, role, branchName, joinedAt, avatarInitial }` (`?format=rag` -> PII-masked Markdown) |
| `PATCH` | `/api/v1/manager/profile` | JWT + `@Roles(UserRole.MANAGER)` | `Idempotency-Key: UUIDv4` (required) | `{ id, name, email, phone, role, branchName, joinedAt, avatarInitial }` |
| `PATCH` | `/api/v1/manager/profile/password` | JWT + `@Roles(UserRole.MANAGER)` | `Idempotency-Key: UUIDv4` (required) | `{ updated: true, revokedOtherSessions: number }` |

## 2. Database Separation (Rules 39A, 39B)
- **`MASTER_DB` (owned by `backend-auth`):**
  - Read/Update `users` (`full_name`, `phone`, `password_hash` only; scoped to active `MANAGER` membership matching `gym_id` and `branch_id OR NULL`).
  - Revoke other `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices` on password rotation.
  - Durable `idempotency_keys` (SHA-256 digests only for password mutations).
  - Atomic `events_outbox` and redacted `audit_logs`.
- **`TENANT_DB` (owned by `admin-gyms`):**
  - Read-only lookup on `branches` (`name`) scoped to `(id = branchId, gym_id = gymId, deleted_at IS NULL)`.
- **Zero cross-DB physical FKs or cross-DB transactions.**

## 3. Outbox Events (Registered in `EVENT_REGISTRY.MANAGER`)
- `PROFILE.ACCOUNT.UPDATED` (`fieldsChanged: ['name', 'phone']`, zero raw phone)
- `PROFILE.PASSWORD.UPDATED` (`revokedOtherSessions`, zero passwords/hashes)

## 4. Documented Conflicts & Notes
- `SOURCE_CONFLICT` (`role`): FE mock uses `'Branch Manager'`; backend emits canonical enum `UserRole.MANAGER` (`'MANAGER'`) matching `superadmin-account-profile-overview` and Rule 95.
- `SOURCE_CONFLICT` (`phone`): FE form permits 7–32 raw chars (formatted); `MASTER_DB.users.phone` is `varchar(20)`. Backend normalizes digits (+ optional leading `+`) and rejects normalized values `<7` digits or `>20` chars with `400 PROFILE.ACCOUNT.INVALID_PHONE`.
- `DEFERRED_TO_HOST_RUNTIME`: Live PostgreSQL (`MASTER_DB` + `TENANT_DB`) and Redis runtime checks.
