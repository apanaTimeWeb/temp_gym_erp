# session-ghost-restoration — API & Event Contract

- **Endpoints:** `POST /api/v1/auth/exit-ghost-login` & `POST /api/v1/auth/exit_ghost_login`
- **Auth:** Bearer JWT + UUIDv4 `Idempotency-Key`
- **Response (`200`):** `X-Stub-Response: true`, `{ success: true, message, data: null, requestId }`
- **Errors documented:** `400` (missing/invalid `Idempotency-Key`), `401` (auth required), `429` (rate limit exceeded)
- **Reserved Event (Wave 2):** `AUTH.GHOST_SESSION.RESTORED`

## Unit 4 Audit & Fix Note — 2026-12-28

- Added `@ApiResponse(HttpStatus.TOO_MANY_REQUESTS)` and aligned stale JSDoc route prefix to `/api/v1/auth/...` in `auth-ghost-command.controller.ts`.
- Added OpenAPI `maxLength: 200` on `AuthGhostRestoreRequestDto.reason`.
- Confirmed FE restoration stays cookie-only until Wave 2 impersonation audit table lands (Rule 81, zero fake upstream API).
