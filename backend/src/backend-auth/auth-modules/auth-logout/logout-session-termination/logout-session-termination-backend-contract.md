# logout-session-termination — API & Event Contract

- **Endpoint:** `POST /api/v1/auth/logout` (`@Public()`, `@Idempotent()`, `PUBLIC_AUTH_REFRESH`)
- **Request:** Optional `{ refreshToken? }` + Bearer / cookie + UUIDv4 `Idempotency-Key`
- **Success (`200`):** `{ success: true, message: 'Logged out successfully.', data: null, requestId }`
- **Event:** `AUTH.SESSION.REVOKED` (`events_outbox`)
