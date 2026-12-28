---
role: superadmin
domain: superadmin-platform-configuration
submodule: platform-configuration-features-management
database: MASTER_DB
status: IMPLEMENTED_WAVE_2C_AUDITED_UNIT_21
version: 1.0.0
---

# platform-configuration-features-management — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `MASTER_DB.platform_feature_flags` (global flags where `gym_id IS NULL` + per-gym canary override rows where `gym_id IS NOT NULL`), flag metadata/toggle/rollout mutations, flag audit history reads, and read-only same-DB projections for `notes` (`platform_release_notes`) and `tenants` (`platform_gyms`). Non-scope: writing `platform_release_notes` (owned by sibling Unit 23 `platform-configuration-release-notes`).

## 2. Sub-Module Directory & Component Inventory
`features-management-{constants,types,exceptions,dto,domain,repositories,migrations,mappers,services,controllers,locales,tests,seeds}/`, `contracts/`, `platform-configuration-features-management.module.ts`, `AI_REPAIR_SCOPE.md`. Zero `exports:`.

## 3. Controller & Endpoint Inventory
- `SuperadminFeaturesManagementQueryController` (`/api/v1/superadmin/features`):
  - `GET /` (`@RagResponse`, returns `{ flags, notes }`)
  - `GET /tenants` (static route returning `{ id, name, plan }[]`)
  - `GET /flags/:id/history` (`ParseUUIDPipe`, returns `{ id, action, user, timestamp }[]`)
- `SuperadminFeaturesManagementCommandController` (`/api/v1/superadmin/features`):
  - `POST /flags` (`@Idempotent()`, `201`)
  - `PATCH /flags/:id` (`@Idempotent()`, `200`)
  - `POST /flags/:id/toggle` (`@Idempotent()`, `200`)
  - `DELETE /flags/:id` (`@Idempotent()`, `200`, `data: null`)

## 4. Frozen API Contract
### Request Shapes
`SuperadminFeatureFlagCreateDto` (`name`, `flagKey?`, `description?`, `isGlobalEnabled?`, `enabledTenantIds?`), `SuperadminFeatureFlagUpdateDto` (partial update; unknown fields rejected by global `forbidNonWhitelisted`).
### Response Shapes
Matches `FeatureFlagSchema`, `ReleaseNoteSchema`, `SuperadminPlatformConfigurationFeaturesTenantSchema`, `SuperadminFeatureHistoryEntrySchema`, and `SuperadminPlatformConfigurationFeaturesDeleteDataSchema` (`z.null()`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Global row `is_enabled` -> `isGlobalEnabled`; `config_json.name` -> `name`; `description ?? ''` -> `description`; aggregated active override `gym_id`s -> `enabledTenantIds`. Release note `published_at !== null` -> `isPublished`; `body` -> `content`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP` -> `JwtAuthGuard` -> `RolesGuard(SUPERADMIN)` -> `@CurrentUser()` `401` guard -> `IdempotencyService.executeOnce` (all 4 mutations) -> `UnitOfWork` (`SELECT ... FOR UPDATE`, FK-validated overrides, `events_outbox` + `audit_logs` with `ipAddress`).

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)` with `@ApiBearerAuth('jwt')` and explicit `@CurrentUser()` `401` checks; `PLATFORM_SCOPED` on `MASTER_DB`.

## 8. Data and State Architecture
Uses existing `platform_feature_flags` migration `1766477800000` (zero new DDL) with dual partial unique indexes `UQ_plat_ff_key_global` and `UQ_plat_ff_key_gym_id` and `FK_plat_ff_gyms_gym_id`.

## 9. Repository Layer & Query Methods
- Read: `listFlagsWithOverrides`, `findGlobalFlagById`, `existsGlobalFlagKey`, `listReleaseNotesProjection`, `listActiveTenants`, `findActiveTenantIds`, `getFlagHistory`.
- Write: `createGlobalFlag`, `lockGlobalFlagById`, `updateGlobalFlag`, `syncTenantOverrides`, `softDeleteFlagAndOverrides`, `recordEventAndAudit`.

## 10. Caching Strategy & Redis Key Registry
Idempotency lock key for all 4 mutations; live Redis deferred (`REDIS_ENABLED=false`). No stale GET caching.

## 11. Event Emitter & Consumer Registry
Emits `SUPERADMIN.FEATURE_FLAG.{CREATED,UPDATED,TOGGLED,DELETED}`.

## 12. Background Jobs & Distributed Queue Tasks
No background worker required; outbox relay dispatches committed events asynchronously.

## 13. Concurrency, Locks & Idempotency Rules
All 4 write endpoints enforce durable PG `IdempotencyService.executeOnce` (`Rule 103`), `SELECT ... FOR UPDATE` row locking, and race-safe PG `23505 -> 409 Conflict`.

## 14. Error & Exception Registry
- `400 SUPERADMIN.FEATURE_FLAG.INVALID_TENANTS` / `INVALID_KEY` / `VALIDATION.DTO.FAILED`
- `401 SUPERADMIN.FEATURE_FLAG.UNAUTHENTICATED`
- `404 SUPERADMIN.FEATURE_FLAG.NOT_FOUND`
- `409 SUPERADMIN.FEATURE_FLAG.DUPLICATE_KEY`

## 15. Security, PII & Audit Logging Requirements
Zero owner emails/phones returned by `/tenants` or `/flags/:id/history` (`LEFT JOIN users` reads `full_name` only); audit logs capture `ipAddress` and omit raw flag config blobs; `?format=rag` strips tenant IDs and escapes `|`/`\n` (`Rule 117`).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `MasterDataSourceProvider`, `RateLimitGuard`, `RolesGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
Every TS file carries `// RESPONSIBILITY:` + `// FLOW:` headers and stays under `Rule 75` line ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- ADR: Canary overrides are stored as real `platform_feature_flags` rows (`gym_id IS NOT NULL`) enforcing `FK_plat_ff_gyms_gym_id` + `UQ_plat_ff_key_gym_id` instead of untyped JSONB UUID arrays.
- Gap: `POST/PATCH/DELETE /superadmin/features/notes` are intentionally NOT mounted here because `platform_release_notes` writes belong strictly to sibling `platform-configuration-release-notes` (Unit 23). Active `Main.tsx` already routes `NOTES` tab to `DESTINATION_1`.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, zero module exports, `@/` imports, `HttpStatus.*`, `ERROR_CATEGORIES.*`, `MasterDataSourceProvider`, `extractReturningRows<T>()`, `Rule 89` domain model, `Rule 103` idempotency on all 4 mutations, `Rule 107` split `en`/`hi` locales + `messageKey`, `Rule 115` `@Column({ comment })`, `Rule 117` escaped PII-free RAG, 8-state mocks.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- superadmin-features-management --runInBand`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
Registered in `master-entities.registry.ts`, `master-runtime-migrations.registry.ts`, `SuperadminPlatformConfigurationModule` -> `BackendSuperadminModule`, `EVENT_REGISTRY`, and `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; disposable PG 19 verification passed; live Redis/HTTP/browser checks: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 2C initial implementation & Unit 21 combined FE+BE audit complete.
- `1.0.1` (2026-12-28): Added `ResponseInterceptor` JSON (no `statusCode`) + PII-free `?format=rag` contract test; live PG/Redis remain `DEFERRED_TO_HOST_RUNTIME`.
