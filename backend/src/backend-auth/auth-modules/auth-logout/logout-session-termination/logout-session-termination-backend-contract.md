# logout-session-termination — API & Event Contract

- **Endpoint:** `POST /api/v1/auth/logout` (`@Public()`, `@Idempotent()`, `PUBLIC_AUTH_REFRESH`)
- **Request:** Optional `{ refreshToken? }` (`10..2048` chars) + Bearer / cookie + UUIDv4 `Idempotency-Key`
- **Success (`200`):** `{ success: true, message: 'Logged out successfully.', data: null, requestId }` (`X-Cache: IDEMPOTENCY_HIT` on replay)
- **Errors documented:** `400` (missing/invalid `Idempotency-Key`), `409` (idempotency payload mismatch), `429` (rate limit exceeded)
- **Event:** `AUTH.SESSION.REVOKED` (`events_outbox`, emitted strictly once via `revoked_at IS NULL` + `extractReturningRows()`)

## Unit 2 Audit & Fix Note — 2026-12-28

- Fixed P0 TypeORM `0.3.31` `UPDATE ... RETURNING` tuple bug in `auth-logout-write.repository.ts` using central `extractReturningRows<{ id: string }>()` (Rule 70; previously `raw.length === 2` on `[[], 0]` skipped zero-row exit).
- Added `AND "revoked_at" IS NULL` on `auth_device_sessions` revocation to prevent duplicate `AUTH.SESSION.REVOKED` outbox/audit rows.
- Added `AND "user_id" = $3` actor scoping on `auth_push_devices` deactivation.
- Added `@ApiResponse(HttpStatus.TOO_MANY_REQUESTS)` and aligned stale JSDoc path to `/api/v1/auth/logout` in `auth-logout-command.controller.ts`.
- Verified live `smart_gym_master` columns for `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`, `events_outbox`, and `audit_logs` + TypeORM `0.3.31` `[[], 0]` tuple shape.
