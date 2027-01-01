---
role: superadmin
domain: superadmin-account
submodule: account-security
database: MASTER_DB
status: IMPLEMENTED_WAVE_2B
version: 1.0.0
---

# account-security — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `GET /api/v1/superadmin/profile/security` (read 2FA/security status with `?format=rag`), `PATCH /api/v1/superadmin/profile/password` (current-password verification, scrypt rotation, other-session revocation), and `PATCH /api/v1/superadmin/profile/2fa` (password-confirmed `mfa_enabled` toggle returning updated profile). Non-scope: `GET/PATCH /api/v1/superadmin/profile` and `POST /api/v1/superadmin/export-data` (sibling `account-profile-overview/`), TOTP QR enrollment (not supplied in frontend contract).

## 2. Sub-Module Directory & Component Inventory
`security-{constants,types,exceptions,dto,domain,repositories,mappers,services,controllers,locales,tests}/`, `contracts/`, `account-security.module.ts` (zero migrations — owns 0 new tables).

## 3. Controller & Endpoint Inventory
- `SuperadminAccountSecurityQueryController`: `GET /api/v1/superadmin/profile/security` (`@Roles(SUPERADMIN)`, `@RagResponse`, `200`).
- `SuperadminAccountSecurityCommandController`: `PATCH /api/v1/superadmin/profile/password` (`@Roles(SUPERADMIN)`, `@Idempotent()`, `200`), `PATCH /api/v1/superadmin/profile/2fa` (`@Roles(SUPERADMIN)`, `@Idempotent()`, `200`).

## 4. Frozen API Contract
### Request Shapes
- Password: `{ currentPassword: string (1..128), newPassword: string (8..128) }` (untrimmed).
- 2FA: `{ enabled: boolean, password: string (1..128) }` (untrimmed).
### Response Shapes
- Password: `200 OK` `{ success: true, message, data: null, requestId }`.
- 2FA: `200 OK` `{ success: true, message, data: SuperadminSecurityProfileWireData, requestId }`. No `statusCode` on 2xx.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
1:1 match with `passwordSchema`, `SuperadminAccountProfilePasswordResponseDataSchema` (`z.null()`), `Toggle2FAPayload`, and `SuperadminAccountProfileDataSchema`.

## 6. Query & Mutation Flow / Key Sequences
- Password: `IdempotencyService` (salted SHA-256 digests only) -> `ReadRepo.findCredentialsByUserId()` -> timing-safe `scrypt` (`DUMMY_SECURITY_SCRYPT_HASH` when absent) -> reject `401` invalid / `400` unchanged -> hash new password -> `UnitOfWork` updates `users.password_hash`, revokes OTHER `auth_device_sessions`, unrotated `auth_refresh_tokens`, and `auth_push_devices`, writes `events_outbox` + redacted `audit_logs`.
- 2FA: `IdempotencyService` (non-secret `{ userId, twoFactorEnabled }` response cache) -> verify password -> `UnitOfWork` updates `mfa_enabled` (clears `mfa_secret_encrypted` when disabling) + `events_outbox` + `audit_logs` -> re-reads authoritative profile row.

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)` with SQL membership guard (`m.role = 'SUPERADMIN' AND m.is_active = true AND m.deleted_at IS NULL`).

## 8. Data and State Architecture
Owns **0** new tables (`Rule 39A`). Reads/updates `users`, revokes other `auth_device_sessions`/`auth_refresh_tokens`/`auth_push_devices`, and joins `platform_superadmin_profiles` strictly via local parameterized SQL.

## 9. Repository Layer & Query Methods
- Read: `findCredentialsByUserId()`, `findProfileByUserId()`.
- Write: `updatePasswordAndRevokeOtherSessions()`, `updateTwoFactorFlag()`.

## 10. Caching Strategy & Redis Key Registry
Idempotency distributed lock keys managed solely by host `IdempotencyService`.

## 11. Event Emitter & Consumer Registry
Emits `SUPERADMIN.ACCOUNT_PASSWORD.UPDATED` and `SUPERADMIN.ACCOUNT_TWO_FACTOR.UPDATED` via `events_outbox`.

## 12. Background Jobs & Distributed Queue Tasks
Outbox relay via host `OutboxRelayService`.

## 13. Concurrency, Locks & Idempotency Rules
Both mutations enforce durable PostgreSQL `idempotency_keys` + Redis SETNX locking (`Rule 103`), emitting `X-Cache: IDEMPOTENCY_HIT` on replay and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payloads.

## 14. Error & Exception Registry
- `400 VALIDATION.DTO.FAILED` / `SUPERADMIN.SECURITY.PASSWORD_UNCHANGED`
- `401 AUTH.TOKEN.MISSING` / `SUPERADMIN.SECURITY.INVALID_PASSWORD`
- `403 AUTH.ROLE.FORBIDDEN`
- `404 SUPERADMIN.PROFILE.NOT_FOUND`
- `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`

## 15. Security, PII & Audit Logging Requirements
Local `node:crypto` `scrypt` + 16-byte random salt + `timingSafeEqual`; dummy `scrypt` anti-timing-oracle; zero plaintext passwords, hashes, or TOTP secrets in `idempotency_keys`, `events_outbox`, `audit_logs`, or responses.

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `EventPublisher`, `RateLimitGuard`, `RolesGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- ADR: Dedicated `GET /api/v1/superadmin/profile/security` added inside `SuperadminAccountSecurityQueryController` (with PII-masked `?format=rag`) to close the former sibling HTTP `CONTRACT_GAP` (`account_security` no longer calls `account-profile-overview`).
- ADR: TOTP secret generation / QR enrollment / OTP verification is **not** declared in `frontend_superadmin/account_security` (`Toggle2FAPayload` carries only `{ enabled, password }`). Backend toggles `mfa_enabled` and clears `mfa_secret_encrypted` on disable without inventing fake TOTP secrets or endpoints.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, zero cross-module imports/exports, `@/` imports, `HttpStatus.*`, `ERROR_CATEGORIES.*`, `en`/`hi` locales, 8-state mocks, `Rule 103` idempotency, timing-safe `scrypt`, other-session revocation.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- superadmin-account-security --runInBand` using `security-tests/harness/account-security.harness.ts`.

## 21. Module Portability & Host Integration Guide
### 3-Step Host Monolith Integration
1. Import `AccountSecurityModule` via `SuperadminAccountModule`.
2. Register `PATCH /api/v1/superadmin/profile/password` and `PATCH /api/v1/superadmin/profile/2fa` in `ENDPOINT_SLA_REGISTRY`.
3. Register `SUPERADMIN.ACCOUNT_PASSWORD.UPDATED` and `SUPERADMIN.ACCOUNT_TWO_FACTOR.UPDATED` in `EVENT_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; live DB checks executed on disposable PostgreSQL DB; live Redis locking `DEFERRED_TO_HOST_RUNTIME` (`REDIS_ENABLED=false` locally).
### Version Changelog
- `1.0.0` (2026-12-23): Initial 1:1 implementation against `frontend_superadmin/superadmin_account/account_security`.
