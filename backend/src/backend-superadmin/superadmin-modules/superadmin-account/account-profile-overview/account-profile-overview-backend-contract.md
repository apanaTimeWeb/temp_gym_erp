# account-profile-overview — Frozen API & Event Contract

## Public HTTP Endpoints (all `@Roles(UserRole.SUPERADMIN)`)

### 1. `GET /api/v1/superadmin/profile`
- Rate limit: `AUTHENTICATED_READ` | SLA: `TIER_1_REAL_TIME` | Supports `?format=rag` (PII-masked markdown)
- Response (`200 OK`): `{ success: true, message, data: { id, name, email, phone?, timezone?, language?, role: 'SUPERADMIN', avatarUrl?, lastLoginAt, createdAt, twoFactorEnabled }, requestId }`

### 2. `PATCH /api/v1/superadmin/profile`
- Headers: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (mandatory; `X-Cache: IDEMPOTENCY_HIT` on replay; `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payload)
- Rate limit: `AUTHENTICATED_WRITE` | SLA: `TIER_2_STANDARD_CRUD`
- Request DTO: `{ name: string (2..120), phone: string (max 24, 10..15 digits), timezone?: enum, language?: 'en' | 'hi' }`
- Response (`200 OK`): `{ success: true, message: 'Profile updated', data: SuperadminAccountProfileWireData, requestId }`

### 3. `POST /api/v1/superadmin/export-data`
- Headers: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (mandatory; `X-Cache: IDEMPOTENCY_HIT` on replay)
- Rate limit: `AUTHENTICATED_WRITE` | SLA: `TIER_4_ASYNC_BACKGROUND`
- Response (`202 Accepted`): `{ success: true, message, data: null, requestId }`
- Note: Enqueues `SUPERADMIN.ACCOUNT_EXPORT.REQUESTED` in `events_outbox`. Downstream BullMQ/S3 worker emitting `EXPORT.DATA.COMPLETED` is pending implementation.

## Emitted / Expected Domain Events
- `SUPERADMIN.ACCOUNT_PROFILE.UPDATED` (`events_outbox` + redacted `audit_logs` with `oldValue` & `newValue`)
- `SUPERADMIN.ACCOUNT_EXPORT.REQUESTED` (`events_outbox` + redacted `audit_logs`)
- `EXPORT.DATA.COMPLETED` (expected completion event consumed by frontend socket listener)

## Table Ownership
- Owns: `MASTER_DB.platform_superadmin_profiles` (`PK_platform_superadmin_profiles`, `FK_plat_sa_prof_users_uid`, `UQ_plat_sa_prof_user_active`, `CHK_plat_sa_prof_lang`).
- Reads/updates `MASTER_DB.users` (`full_name`, `phone` only) via parameterized SQL guarded by active `SUPERADMIN` membership (zero cross-role imports; DDL owned by `backend-auth/auth-login`).
