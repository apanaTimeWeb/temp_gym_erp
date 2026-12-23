# session-ghost-restoration — API & Event Contract

- **Endpoints:** `POST /api/v1/auth/exit-ghost-login` & `POST /api/v1/auth/exit_ghost_login`
- **Auth:** Bearer JWT + UUIDv4 `Idempotency-Key`
- **Response (`200`):** `X-Stub-Response: true`, `{ success: true, message, data: null, requestId }`
- **Reserved Event (Wave 2):** `AUTH.GHOST_SESSION.RESTORED`
