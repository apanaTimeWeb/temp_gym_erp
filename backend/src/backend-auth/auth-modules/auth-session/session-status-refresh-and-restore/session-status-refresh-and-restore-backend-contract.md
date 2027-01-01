# session-status-refresh-and-restore — API & Event Contract

- `GET /api/v1/auth/me` -> `{ id, name, email, role, tenantId? }` (supports `?format=rag`)
- `POST /api/v1/auth/refresh` (`@Public()`, `@Idempotent()`) -> accepts refresh token from body (`refreshToken`), `Authorization: Bearer <refreshToken>` (primary `frontend_auth` BFF wire contract), or `gymsmart_refresh_token` HttpOnly cookie -> `{ accessToken, refreshToken }`
  - `Idempotency-Key` (UUIDv4, accepts `X-Idempotency-Key` fallback); replays emit `X-Cache: IDEMPOTENCY_HIT` and do **not** trigger false reuse revocation
  - `idempotency_keys.request_hash` hashes `{ tokenHash }` only; `idempotency_keys.response_body` stores `{ sessionId, userId }` only (zero raw tokens in PostgreSQL — Rule 52)
  - Reuse of an already-rotated token with a **new** `Idempotency-Key` revokes the entire `auth_device_sessions` row, deactivates `auth_push_devices`, and emits `AUTH.REFRESH.REUSE_DETECTED`
- `POST /api/v1/auth/set-cookie` & `set_cookie` -> `410 Gone` (`AUTH.SESSION.SET_COOKIE_RETIRED`)
- Frontend Gateway Note: Fixed 2026-12-28 — `AuthSessionStatusRefreshAndRestoreRefreshRouteHandler.ts` now calls `/api/v1/auth/refresh`, preserves `400`/`401`/`409`/`429`, and forwards `X-Cache: IDEMPOTENCY_HIT`; `auth-session-write.repository.ts` uses `extractReturningRows()` (Rule 70), `rotatedAt: IsNull()` concurrency guard on `rotateRefreshToken`, and `userId` scoping on `revokeOnTokenReuse`; `auth-session-command.controller.ts` documents `@ApiResponse(HttpStatus.TOO_MANY_REQUESTS)`.
- Event: `AUTH.REFRESH.REUSE_DETECTED`
- Tables Owned: `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`
