---
role: superadmin
domain: superadmin-gyms
submodule: gyms-directory
database: MASTER_DB
status: IMPLEMENTED_WAVE_2A
version: 1.0.0
---

# gyms-directory — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `MASTER_DB.platform_gyms`, append-only `MASTER_DB.platform_gym_lifecycle_events`, Wave 1 deferred FK `FK_auth_utm_plat_gyms_gym_id`, tenant CRUD, stats, and `Rule 39` provisioning state transitions. Non-scope: detail overview (`gyms-detail`), live PostgreSQL DDL runner / CSV export worker (Wave 2D).

## 2. Sub-Module Directory & Component Inventory
`directory-{constants,types,exceptions,dto,domain,repositories,migrations,mappers,services,controllers,locales,tests}/`, `contracts/`, `gyms-directory.module.ts`.

## 3. Controller & Endpoint Inventory
- `SuperadminGymsQueryController`: `GET /superadmin/gyms`, `GET /superadmin/gyms/stats`, `GET /superadmin/gyms/export` (`Rule 81` stub), `GET /superadmin/gyms/:gymId`.
- `SuperadminGymsCommandController`: `POST /superadmin/gyms`, `POST /superadmin/gyms/provision`, `PATCH /superadmin/gyms/:gymId`, `PATCH /superadmin/gyms/:gymId/status`, `POST /superadmin/gyms/:gymId/impersonate` (`Rule 81` stub), `DELETE /superadmin/gyms/:gymId`.

## 4. Frozen API Contract
### Request Shapes
`SuperadminGymsListQueryDto`, `SuperadminGymCreateDto`, `SuperadminGymUpdateDto`, `SuperadminGymStatusDto`, `SuperadminGymProvisionDto`.
### Response Shapes
Matches `TenantSchema`, `GymStatsSchema`, and canonical `ApiSuccess<T>` (no `statusCode` on 2xx).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Maps explicit DB axes (`access_status`, `subscription_state`, `provisioning_status`) to frontend `Tenant` & `TenantSchema` fields; scrubs `aadhaar_encrypted`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP` -> `JwtAuthGuard` -> `RolesGuard(SUPERADMIN)` -> `IdempotencyService` (on `POST`) -> `UnitOfWork` (`platform_gyms` + `platform_gym_lifecycle_events` + `events_outbox` + `audit_logs`).

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)`; `PLATFORM_SCOPED` on `MASTER_DB`.

## 8. Data and State Architecture
`platform_gyms` (`PK_platform_gyms`, partial unique `code`/`slug`/`db_name`, `CHK_plat_gyms_db_name_fmt`, `CHK_plat_gyms_counts_nn`), `platform_gym_lifecycle_events` (append-only `BaseImmutableEntity`), plus `FK_auth_utm_plat_gyms_gym_id`.

## 9. Repository Layer & Query Methods
- Read: `listGyms`, `findActiveById`, `existsByUniqueIdentifiers`, `getStats`.
- Write: `createGym`, `updateGymFields`, `softDeleteGym`, `appendLifecycleEvent`, `recordEventAndAudit`.

## 10. Caching Strategy & Redis Key Registry
Idempotency lock key for `POST /superadmin/gyms`; no stale GET caching.

## 11. Event Emitter & Consumer Registry
Emits `SUPERADMIN.GYM.CREATED`, `UPDATED`, `STATUS_CHANGED`, `PROVISION_TRANSITIONED`, `DELETED`.

## 12. Background Jobs & Distributed Queue Tasks
Export & tenant DB DDL provisioning workers deferred to Wave 2D (`Rule 81` stub header emitted).

## 13. Concurrency, Locks & Idempotency Rules
Mandatory UUIDv4 `Idempotency-Key` on `POST /superadmin/gyms` (`Rule 103`); `ALLOWED_PROVISIONING_TRANSITIONS` prevents illegal concurrent jumps (`Rule 39`).

## 14. Error & Exception Registry
- `400 SUPERADMIN.GYM.INVALID_DB_NAME` / `VALIDATION.DTO.FAILED`
- `404 SUPERADMIN.GYM.NOT_FOUND`
- `409 SUPERADMIN.GYM.DUPLICATE_IDENTIFIER` / `SUPERADMIN.GYM.INVALID_PROVISION_TRANSITION`

## 15. Security, PII & Audit Logging Requirements
Aadhaar encrypted with `AesEncryptionService` (AES-256-GCM, `Rule 53`), redacted from idempotency payload hashes, API responses, and RAG markdown (`Rule 117`).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`, `RateLimitGuard`, `RolesGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: Split overloaded frontend `status` into 3 explicit DB axes; deferred Wave 1 `auth_user_tenant_memberships.gym_id` FK attached in `1766477140000`.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, `@/` imports, `HttpStatus.*`, `<= 63`-byte constraints, `Rule 53` encryption, `Rule 81` stubs, `en`/`hi` locales, 8-state mocks.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- superadmin-gyms-orchestrator --runInBand`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
Registered in `src/database/master-entities.registry.ts`, `src/database/master-runtime-migrations.registry.ts`, `BackendSuperadminModule`, and `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; live DB/Redis execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 2A complete.
