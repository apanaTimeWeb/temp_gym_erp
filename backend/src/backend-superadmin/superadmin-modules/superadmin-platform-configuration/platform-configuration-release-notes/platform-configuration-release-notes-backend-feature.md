---
role: superadmin
domain: superadmin-platform-configuration
submodule: platform-configuration-release-notes
database: MASTER_DB
status: IMPLEMENTED_WAVE_2C_AUDITED_UNIT_23
version: 1.0.0
---

# platform-configuration-release-notes — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns `MASTER_DB.platform_release_notes` CRUD, version uniqueness (`UQ_plat_rel_notes_ver_active`), draft/published state (`published_at`), and read-only `flags` projection for FE's combined `GET /superadmin/release-notes` contract. Non-scope: writing `platform_feature_flags` (owned by sibling Unit 21).

## 2. Sub-Module Directory & Component Inventory
`release-notes-{constants,types,exceptions,dto,domain,repositories,migrations,mappers,services,controllers,locales,tests}/`, `contracts/`, `platform-configuration-release-notes.module.ts`, `AI_REPAIR_SCOPE.md`. Zero `exports:`.

## 3. Controller & Endpoint Inventory
- `SuperadminReleaseNotesQueryController`: `GET /api/v1/superadmin/release-notes` (`@RagResponse`).
- `SuperadminReleaseNotesCommandController`: `POST /` (`@Idempotent()`, `201`), `PATCH /:id` (`@Idempotent()`, `200`), `DELETE /:id` (`@Idempotent()`, `200`, `data: null`).

## 4. Frozen API Contract
`SuperadminReleaseNoteCreateDto` (`version`, `title`, `content`, `date?`, `isPublished?`), `SuperadminReleaseNoteUpdateDto`. Matches `ReleaseNoteSchema`, `SuperadminPlatformConfigurationFeaturesListDataSchema`, and `SuperadminPlatformConfigurationFeaturesDeleteDataSchema` (`z.null()`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
`body` -> `content`; `published_at !== null` -> `isPublished`; `COALESCE(published_at, created_at)` -> `date`.

## 6. Query & Mutation Flow / Key Sequences
`HTTP` -> `JwtAuthGuard` -> `RolesGuard(SUPERADMIN)` -> `@CurrentUser()` `401` guard -> `IdempotencyService.executeOnce` -> `UnitOfWork` (`FOR UPDATE`, `events_outbox` + `audit_logs` with `ipAddress`).

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, `@CurrentUser()` `401` guards; `PLATFORM_SCOPED` on `MASTER_DB`.

## 8. Data and State Architecture
Reuses existing `platform_release_notes` migration `1766477920000` (zero new DDL) with `UQ_plat_rel_notes_ver_active` (`WHERE deleted_at IS NULL`).

## 9. Repository Layer & Query Methods
- Read: `listNotes`, `findActiveById`, `existsActiveVersion`, `listFlagsProjection` (read-only same-DB join).
- Write: `createNote`, `lockActiveById`, `updateNote`, `softDeleteNote`, `recordEventAndAudit`.

## 10. Caching Strategy & Redis Key Registry
Idempotency lock key for all 3 mutations; live Redis deferred (`REDIS_ENABLED=false`).

## 11. Event Emitter & Consumer Registry
Emits `SUPERADMIN.RELEASE_NOTE.{CREATED,UPDATED,DELETED}`.

## 12. Background Jobs & Distributed Queue Tasks
No background worker required; outbox relay dispatches committed events asynchronously.

## 13. Concurrency, Locks & Idempotency Rules
All 3 write endpoints enforce durable PG `IdempotencyService.executeOnce` (`Rule 103`), `SELECT ... FOR UPDATE`, and race-safe PG `23505 -> 409`.

## 14. Error & Exception Registry
- `401 SUPERADMIN.RELEASE_NOTE.UNAUTHENTICATED`
- `404 SUPERADMIN.RELEASE_NOTE.NOT_FOUND`
- `409 SUPERADMIN.RELEASE_NOTE.DUPLICATE_VERSION`

## 15. Security, PII & Audit Logging Requirements
Audit logs record `version`, `titleLength`, and `isPublished` (zero raw markdown bodies) plus `ipAddress`. RAG output escapes `|`/`\n` and omits tenant IDs (`Rule 117`).

## 16. Approved External & Infrastructure Dependencies
`ApiResponse`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `MasterDataSourceProvider`, `RateLimitGuard`, `RolesGuard` (`7 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- ADR: Kept `{ flags, notes }` combined GET payload so existing FE `SuperadminPlatformConfigurationFeaturesListDataSchema` validates with zero breaking change; `flags` is strictly a read-only same-DB projection.
- Gap: Legacy unused `createReleaseNote`/`updateReleaseNote`/`deleteReleaseNote` helpers inside sibling `features_management` still call `/superadmin/features/notes` (noted in Unit 21).

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, zero module exports, `@/` imports, `HttpStatus.*`, `ERROR_CATEGORIES.*`, `MasterDataSourceProvider`, `extractReturningRows<T>()`, `Rule 89` domain model, `Rule 103` idempotency, `Rule 107` split locales + `messageKey`, `Rule 115` `@Column({ comment })`, `Rule 117` escaped RAG, 8-state mocks.

## 20. Standalone Run, Mock & Test Harness
`npm test -- superadmin-release-notes --runInBand`.

## 21. Module Portability & Host Integration Guide
Registered in `master-entities.registry.ts`, `master-runtime-migrations.registry.ts`, `SuperadminPlatformConfigurationModule` (`3/5`), `EVENT_REGISTRY`, and `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Version Changelog
- `1.0.0` (2026-12-23): Wave 2C initial implementation & Unit 23 combined audit complete.
- `1.0.1` (2026-12-28): Unit 23 re-audit added `ResponseInterceptor` JSON + PII-free `?format=rag` contract test confirming `{ flags, notes }` parity with FE `ListDataSchema`.
