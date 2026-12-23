# account-security — API & Event Contract

- `GET /api/v1/superadmin/profile` — shared read-only contract owned by `account-profile-overview` (NOT duplicated here; documented FE `CONTRACT_GAP` pending dedicated `/superadmin/profile/security`).
- `PATCH /api/v1/superadmin/profile/password` (`@Roles(SUPERADMIN)`, `@Idempotent()`, `AUTHENTICATED_WRITE`, `TIER_2_STANDARD_CRUD`) -> `{ currentPassword (1..128), newPassword (8..128) }` -> `200 OK` `{ success: true, message, data: null, requestId }` (`X-Cache: IDEMPOTENCY_HIT` on replay). Revokes all other active device sessions, refresh tokens, and push devices.
- `PATCH /api/v1/superadmin/profile/2fa` (`@Roles(SUPERADMIN)`, `@Idempotent()`, `AUTHENTICATED_WRITE`, `TIER_2_STANDARD_CRUD`) -> `{ enabled: boolean, password (1..128) }` -> `200 OK` `{ success: true, message, data: SuperadminSecurityProfileWireData, requestId }` (`X-Cache: IDEMPOTENCY_HIT` on replay).
- **Secret Hygiene:** Zero plaintext passwords, hashes, or TOTP secrets in `idempotency_keys`, `events_outbox`, `audit_logs`, or responses.
- **Events:** `SUPERADMIN.ACCOUNT_PASSWORD.UPDATED`, `SUPERADMIN.ACCOUNT_TWO_FACTOR.UPDATED` (`events_outbox` + redacted `audit_logs`).
- **Tables Owned:** None (no duplicate DDL; local parameterized SQL only — Rule 39A).
