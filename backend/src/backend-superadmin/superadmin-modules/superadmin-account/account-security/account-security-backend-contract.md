# account-security — Frozen API & Event Contract

## Public HTTP Endpoints (all `@Roles(UserRole.SUPERADMIN)`)

### 1. `GET /api/v1/superadmin/profile/security`
- Rate limit: `AUTHENTICATED_READ` | SLA: `TIER_1_REAL_TIME` | Supports `?format=rag` (PII-masked markdown)
- Response (`200 OK`): `{ success: true, message, data: SuperadminSecurityProfileWireData, requestId }`

### 2. `PATCH /api/v1/superadmin/profile/password`
- Headers: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (mandatory; `X-Cache: IDEMPOTENCY_HIT` on replay; `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payload)
- Rate limit: `AUTHENTICATED_WRITE` | SLA: `TIER_2_STANDARD_CRUD`
- Request DTO: `{ currentPassword (1..128, untrimmed), newPassword (8..128, untrimmed) }`
- Response (`200 OK`): `{ success: true, message, data: null, requestId }`. Revokes all other active device sessions, refresh tokens, and push devices.

### 3. `PATCH /api/v1/superadmin/profile/2fa`
- Headers: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (mandatory; `X-Cache: IDEMPOTENCY_HIT` on replay)
- Rate limit: `AUTHENTICATED_WRITE` | SLA: `TIER_2_STANDARD_CRUD`
- Request DTO: `{ enabled: boolean, password (1..128, untrimmed) }`
- Response (`200 OK`): `{ success: true, message, data: SuperadminSecurityProfileWireData, requestId }`

## Secret Hygiene & Events
- **Secret Hygiene:** Zero plaintext passwords, hashes, or TOTP secrets in `idempotency_keys`, `events_outbox`, `audit_logs`, RAG output, or responses.
- **Events:** `SUPERADMIN.ACCOUNT_PASSWORD.UPDATED`, `SUPERADMIN.ACCOUNT_TWO_FACTOR.UPDATED` (`events_outbox` + redacted `audit_logs` with `oldValue` & `newValue` on 2FA toggle).
- **Tables Owned:** None (zero duplicate DDL; local parameterized SQL only — Rule 39A).
