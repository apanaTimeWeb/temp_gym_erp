---
role: superadmin
domain: superadmin-gyms
submodule: gyms-directory
database: MASTER_DB
status: IMPLEMENTED_WAVE_2A_AUDITED_UNIT_20
version: 1.1.0
---

# gyms-directory — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `MASTER_DB.platform_gyms`, append-only `MASTER_DB.platform_gym_lifecycle_events`, Wave 1 deferred FK `FK_auth_utm_plat_gyms_gym_id`, tenant CRUD, active plan dropdown reads (`platform_saas_plans`), stats, owner-email outbox queueing, and `Rule 39` provisioning state transitions. Non-scope: detail overview (`gyms-detail`), live PostgreSQL DDL runner / CSV export worker / ghost-login impersonation token minting (Wave 2D).

## 2. Sub-Module Directory & Component Inventory
`directory-{constants,types,exceptions,dto,domain,repositories,migrations,mappers,services,controllers,locales,tests}/`, `directory-adapters/.gitkeep`, `directory-jobs/.gitkeep`, `contracts/`, `gyms-directory.module.ts`. Zero `exports:` on the module or domain aggregator.

## 3. Controller & Endpoint Inventory
- `SuperadminGymsQueryController` (`/api/v1/superadmin/gyms`):
  - `GET /` (paginated, `search`, `plan`, `status`, `sortBy`, `?format=rag`)
  - `GET /plans` (static route declared BEFORE `/:gymId`; returns `SuperadminGymPlanOptionWire[]`)
  - `GET /stats` (`GymStatsSchema`)
  - `GET /export` (documented `Rule 81` stub with `X-Stub-Response: true`)
  - `GET /:gymId` (`ParseUUIDPipe`, `?format=rag`)
- `SuperadminGymsCommandController` (`/api/v1/superadmin/gyms`):
  - `POST /` (`@Idempotent()`, `IdempotencyService.executeOnce`)
  - `POST /provision` (`Rule 39` state machine)
  - `POST /:gymId/email` (`@Idempotent()`, queues `SUPERADMIN.GYM.OWNER_EMAIL_REQUESTED` outbox event — never fakes SMTP)
  - `PATCH /:gymId`
  - `PATCH /:gymId/status` (supports combined FE `status` OR explicit `accessStatus`/`subscriptionState`)
  - `POST /:gymId/impersonate` (documented `Rule 81` stub with `X-Stub-Response: true`)
  - `DELETE /:gymId` (soft-delete, returns `{}`)

## 4. Frozen API Contract
### Request Shapes
`SuperadminGymsListQueryDto` (`plan?`, `sortBy` incl. `monthlyRevenue`), `SuperadminGymCreateDto`, `SuperadminGymUpdateDto`, `SuperadminGymStatusDto` (combined `status?` or explicit axes), `SuperadminGymProvisionDto`, `SuperadminGymEmailOwnerDto`.
### Response Shapes
Matches `TenantSchema` (null optional strings omitted; `gstin` emitted alongside `gstNumber`), `SuperadminGymsPlanOptionSchema` (`ANNUAL / 12`), `GymStatsSchema`, `SuperadminGymsEmptyResponseSchema` (`{}`), and canonical `ApiSuccess<T>`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Maps explicit DB axes (`access_status`, `subscription_state`, `provisioning_status`) to frontend `Tenant` & `TenantSchema` fields; omits null optional strings so Zod `optional()` never rejects; scrubs `aadhaar_encrypted`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP` -> `JwtAuthGuard` -> `RolesGuard(SUPERADMIN)` -> `@CurrentUser()` `401` guard -> `IdempotencyService` (on `POST /` and `POST /:gymId/email`) -> `UnitOfWork` (`platform_gyms` + `platform_gym_lifecycle_events` + `events_outbox` + `audit_logs` with `ctx?.client.ipAddress`).

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)` with `@ApiBearerAuth('jwt')` and explicit `@CurrentUser()` `401` checks; `PLATFORM_SCOPED` on `MASTER_DB`.

## 8. Data and State Architecture
`platform_gyms` (`PK_platform_gyms`, partial unique `code`/`slug`/`db_name`, `CHK_plat_gyms_db_name_fmt`, `CHK_plat_gyms_counts_nn`), `platform_gym_lifecycle_events` (append-only `BaseImmutableEntity`), plus `FK_auth_utm_plat_gyms_gym_id`. Zero new DDL in Unit 20.

## 9. Repository Layer & Query Methods
- Read: `listGyms` (with `ESCAPE '\\'` wildcard escaping, `plan` filter, `monthlyRevenue` sort), `findActiveById`, `listPlans` (same-DB read on `platform_saas_plans`, `ANNUAL/12`), `existsByUniqueIdentifiers`, `getStats` (`trial` checks `access_status = 'ACTIVE' AND subscription_state = 'TRIAL'`).
- Write: `createGym`, `updateGymFields`, `softDeleteGym`, `appendLifecycleEvent`, `recordEventAndAudit` (captures `ipAddress`).

## 10. Caching Strategy & Redis Key Registry
Idempotency lock key for `POST /superadmin/gyms` and `POST /superadmin/gyms/:gymId/email`; live Redis deferred (`REDIS_ENABLED=false`). No stale GET caching.

## 11. Event Emitter & Consumer Registry
Emits `SUPERADMIN.GYM.CREATED`, `UPDATED`, `STATUS_CHANGED`, `OWNER_EMAIL_REQUESTED`, `PROVISION_TRANSITIONED`, `DELETED`.

## 12. Background Jobs & Distributed Queue Tasks
Export, owner email SMTP delivery worker, and tenant DB DDL provisioning workers deferred to Wave 2D (`Rule 81` stub header emitted on `GET /export` and `POST /:gymId/impersonate`; outbox queue emitted on `POST /:gymId/email`).

## 13. Concurrency, Locks & Idempotency Rules
Mandatory UUIDv4 `Idempotency-Key` on `POST /superadmin/gyms` and `POST /superadmin/gyms/:gymId/email` (`Rule 103`); PG `23505` mapped to `409 Conflict` inside `createGym`; `ALLOWED_PROVISIONING_TRANSITIONS` prevents illegal concurrent jumps (`Rule 39`). Note: `PATCH /:gymId`, `PATCH /:gymId/status`, `POST /provision`, and `DELETE /:gymId` accept header passthrough without full durable replay yet.

## 14. Error & Exception Registry
- `400 SUPERADMIN.GYM.INVALID_DB_NAME` / `VALIDATION.DTO.FAILED`
- `401 SUPERADMIN.GYM.UNAUTHENTICATED`
- `404 SUPERADMIN.GYM.NOT_FOUND`
- `409 SUPERADMIN.GYM.DUPLICATE_IDENTIFIER` / `SUPERADMIN.GYM.INVALID_PROVISION_TRANSITION`

## 15. Security, PII & Audit Logging Requirements
Aadhaar encrypted with `AesEncryptionService` (AES-256-GCM, `Rule 53`), redacted from idempotency payload hashes, API responses, and RAG markdown (`Rule 117`). Owner email subjects/bodies are NOT stored in `audit_logs` or lifecycle notes (`subjectLength`/`messageLength` only).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`, `RateLimitGuard`, `RolesGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings (`SuperadminGymEmailOwnerDto` split cleanly from `superadmin-gym-mutations.dto.ts`).

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- ADR: Split overloaded frontend `status` into 3 explicit DB axes; deferred Wave 1 `auth_user_tenant_memberships.gym_id` FK attached in `1766477140000`.
- Gap: `GET /export` (`Rule 81` stub) & `POST /:gymId/impersonate` (`Rule 81` stub) do NOT return fake download URLs or fake JWTs; FE expects `{ downloadUrl }` / `{ token }` once Wave 2D ships.
- Gap: `PATCH /:gymId`, `PATCH /:gymId/status`, `POST /provision`, and `DELETE /:gymId` do not yet wire durable PG idempotency replay.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, zero module exports, `@/` imports, `HttpStatus.*`, `ERROR_CATEGORIES.*`, `MasterDataSourceProvider`, `extractReturningRows<T>()`, `ESCAPE '\\'`, `<= 63`-byte constraints, `Rule 53` encryption, `Rule 81` stubs, `Rule 103` durable idempotency, `Rule 107` split `en`/`hi` locales + `messageKey`, `Rule 115` `@Column({ comment })`, `Rule 117` escaped PII-free RAG, 8-state mocks.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- superadmin-gyms-orchestrator --runInBand`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
Registered in `src/database/master-entities.registry.ts`, `src/database/master-runtime-migrations.registry.ts`, `BackendSuperadminModule`, and `ENDPOINT_SLA_REGISTRY` (incl. `GET /plans` and `POST /:gymId/email`).

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; disposable PG 19 verification passed; live Redis/SMTP/export/DDL workers: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.1.0` (2026-12-23): Unit 20 audit — removed module exports, added `GET /plans` & `POST /:gymId/email`, fixed null-stripping mapper + `gstin`, `ESCAPE '\\'`, `23505 -> 409`, combined `status`, `@CurrentUser()` `401` guards, `messageKey`, split locales, `@Column({ comment })`, DTO split, RAG escaping, IP audit logging.
- `1.0.0` (2026-12-23): Wave 2A complete.
- `1.0.1` (2026-12-28): Added `ResponseInterceptor` JSON (no `statusCode`, preserves `meta`) + PII-free `?format=rag` contract test; live PG/Redis/export/impersonation ledger remain `DEFERRED_TO_HOST_RUNTIME`.
