---
role: superadmin
domain: superadmin-account
submodule: account-profile-overview
database: MASTER_DB
status: IMPLEMENTED_WAVE_2B
version: 1.0.0
---

# account-profile-overview — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `GET /api/v1/superadmin/profile`, `PATCH /api/v1/superadmin/profile`, `POST /api/v1/superadmin/export-data` (`202 Accepted`), and `MASTER_DB.platform_superadmin_profiles`. Non-scope: password changes and 2FA toggle (sibling `account-security/`).

## 2. Sub-Module Directory & Component Inventory
`profile-overview-{constants,types,exceptions,dto,domain,repositories,migrations,mappers,services,controllers,locales,tests}/`, `contracts/`, `account-profile-overview.module.ts`.

## 3. Controller & Endpoint Inventory
- `SuperadminAccountProfileOverviewQueryController`: `GET /api/v1/superadmin/profile` (`@Roles(SUPERADMIN)`, `@RagResponse`).
- `SuperadminAccountProfileOverviewCommandController`: `PATCH /api/v1/superadmin/profile` (`@Idempotent()`, `200`), `POST /api/v1/superadmin/export-data` (`@Idempotent()`, `202 Accepted`).

## 4. Frozen API Contract
### Request Shapes
`PATCH`: `{ name: string (2..120), phone: string (max 24, 10..15 digits), timezone?: enum, language?: 'en' | 'hi' }`. `POST export-data`: empty body + `Idempotency-Key` UUIDv4.
### Response Shapes
`GET/PATCH`: `{ success: true, message, data: SuperadminAccountProfileWireData, requestId }`. `POST export-data`: `202 Accepted` `{ success: true, message, data: null, requestId }`. No `statusCode` on 2xx.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
1:1 match with `SuperadminAccountProfileDataSchema`, `personalSchema`, and `SuperadminDataExportResponseSchema` (`z.null()`).

## 6. Query & Mutation Flow / Key Sequences
`GET`: parameterized join across `users`, active `SUPERADMIN` membership, `platform_superadmin_profiles`, and latest `auth_device_sessions.created_at`. `PATCH`: sanitize -> normalized idempotency hash -> `UnitOfWork` updates `users` + upserts `platform_superadmin_profiles` + `events_outbox` + redacted `audit_logs`. `POST export-data`: idempotency -> `UnitOfWork` appends `SUPERADMIN.ACCOUNT_EXPORT.REQUESTED` + `audit_logs` -> `202`.

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)` with SQL membership guard (`m.role = 'SUPERADMIN' AND m.is_active = true`).

## 8. Data and State Architecture
Owns `MASTER_DB.platform_superadmin_profiles` (`PK_platform_superadmin_profiles`, `FK_plat_sa_prof_users_uid`, `UQ_plat_sa_prof_user_active`, `CHK_plat_sa_prof_lang`).

## 9. Repository Layer & Query Methods
- Read: `findProfileByUserId()`.
- Write: `updateProfile()`, `enqueueDataExportRequest()`.

## 10. Caching Strategy & Redis Key Registry
Idempotency distributed lock keys managed solely by host `IdempotencyService`.

## 11. Event Emitter & Consumer Registry
Emits `SUPERADMIN.ACCOUNT_PROFILE.UPDATED` and `SUPERADMIN.ACCOUNT_EXPORT.REQUESTED` via `events_outbox`. Canonical completion event in `EVENT_REGISTRY` is `EXPORT.DATA.COMPLETED` (aligned 1:1 with frontend `useSuperadminAccountProfileOverviewDataExportMutation` listener). Note: downstream BullMQ + S3 export worker consumer for `SUPERADMIN.ACCOUNT_EXPORT.REQUESTED` is NOT yet implemented in the repository (`CONTRACT_MISSING` / pending worker integration).

## 12. Background Jobs & Distributed Queue Tasks
Async export job decoupled via `events_outbox` (`OutboxRelayService`).

## 13. Concurrency, Locks & Idempotency Rules
Both `PATCH /profile` and `POST /export-data` enforce durable PostgreSQL `idempotency_keys` + Redis SETNX locking (`Rule 103`), emitting `X-Cache: IDEMPOTENCY_HIT` on replay and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payloads.

## 14. Error & Exception Registry
- `400 VALIDATION.DTO.FAILED` / `SUPERADMIN.PROFILE.INVALID_NAME` / `SUPERADMIN.PROFILE.INVALID_PHONE`
- `401 AUTH.TOKEN.MISSING`
- `403 AUTH.ROLE.FORBIDDEN`
- `404 SUPERADMIN.PROFILE.NOT_FOUND`
- `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`

## 15. Security, PII & Audit Logging Requirements
Zero password hashes or MFA secrets selected; `audit_logs` masks phone via `maskPhone()`; RAG markdown masks email and phone via `maskEmail()` / `maskPhone()`.

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `EventPublisher`, `RateLimitGuard`, `RolesGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: Dedicated `platform_superadmin_profiles` extension table avoids altering `MASTER_DB.users` DDL owned by `backend-auth/auth-login` (`Rule 39A`). Avatar binary upload endpoint is not declared by `frontend_superadmin/account_profile_overview` so none is invented.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, `@/` imports, `HttpStatus.*`, `ERROR_CATEGORIES.*`, `<= 63`-byte constraints, `en`/`hi` locales, 8-state mocks, zero unnecessary `exports`, RAG redaction, `Rule 103` idempotency.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- superadmin-account-profile-overview --runInBand` using `profile-overview-tests/harness/account-profile-overview.harness.ts`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Register `PlatformSuperadminProfileEntity` in `src/database/master-entities.registry.ts`.
2. Register `SuperadminAccountProfileCreateProfileTable1766478280000` in `src/database/master-runtime-migrations.registry.ts`.
3. Import `AccountProfileOverviewModule` via `SuperadminAccountModule` in `BackendSuperadminModule`.
4. Register `/api/v1/superadmin/profile` and `/api/v1/superadmin/export-data` in `ENDPOINT_SLA_REGISTRY` and events in `EVENT_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; live DB/Redis/outbox worker execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Initial 1:1 implementation against `frontend_superadmin/superadmin_account/account_profile_overview`.
