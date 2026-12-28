# login-credentials-and-demo-access — API & Event Contract

- **Endpoint:** `POST /api/v1/auth/login` (`@Public()`, `@Idempotent()`, `PUBLIC_AUTH`, `TIER_2_STANDARD_CRUD`)
- **Headers:** `Idempotency-Key` (required RFC-4122 UUIDv4; accepts `X-Idempotency-Key` fallback). Replays emit `X-Cache: IDEMPOTENCY_HIT`.
- **Request:** `{ email, password }` (`email` trimmed/lowercased max 254; `password` never trimmed, min 6, max 128)
- **Success (`200`):** `{ success: true, message, data: { accessToken, refreshToken, user }, requestId }` (omits `statusCode` and `meta` per `AuthBackendLoginResponseSchema`)
- **Errors:** `400` validation / missing or invalid `Idempotency-Key`, `401 AUTH.LOGIN.BACKEND_REJECTED`, `403 AUTH.LOGIN.ACCOUNT_INACTIVE`, `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`, `429 AUTH.ACCOUNT.LOCKED`
- **Secret Hygiene:** `idempotency_keys.request_hash` hashes `{ email, credentialDigest }` (SHA-256 of `email + '\0' + password` matching frontend `AuthIdempotencyFingerprintUtilities.forLogin`); `idempotency_keys.response_body` stores **only** `{ sessionId, user }` — zero raw `accessToken` or `refreshToken` persisted in PostgreSQL (Rule 52).
- **Demo Login Boundary:** `POST /frontend_auth/auth/demo_login` is a development-only Next.js BFF mock gate (`404 AUTH.DEMO.DISABLED` when off). Backend intentionally exposes **zero** demo-login backdoor endpoint (Rule 0G-B).
- **Frontend Gateway Note (Updated 2026-12-28):** `AuthLoginCredentialsAndDemoAccessSessionRouteHandler.ts` now calls `/api/v1/auth/login`, preserves `400 validationErrors[]`, `401`, `403 AUTH.LOGIN.ACCOUNT_INACTIVE`, `409 AUTH.REQUEST.IDEMPOTENCY_CONFLICT`, `429 AUTH.ACCOUNT.LOCKED` / `SYSTEM.RATE_LIMIT.EXCEEDED`, and forwards `X-Cache: IDEMPOTENCY_HIT`. Backend OpenAPI `@ApiResponse` now also documents `403 FORBIDDEN`.
- **Events:** `AUTH.SESSION.CREATED`, `AUTH.ACCOUNT.LOCKED` (`events_outbox` + redacted `audit_logs`)
- **Tables Owned:** `MASTER_DB.users`, `MASTER_DB.auth_user_tenant_memberships`
