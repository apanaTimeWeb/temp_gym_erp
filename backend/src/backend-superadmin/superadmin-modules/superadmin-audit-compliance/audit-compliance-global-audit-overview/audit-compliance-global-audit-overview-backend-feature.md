---
module: audit-compliance-global-audit-overview
role: superadmin
domain: superadmin-audit-compliance
version: 1.0.0
database: MASTER_DB
apiPrefix: /api/v1/superadmin
ownedTables: []
externalDependencySlots: 4
---

# audit-compliance-global-audit-overview — Backend Feature Specification

## 1. Purpose & Business Scope
Provides paginated, filterable browsing of the immutable `MASTER_DB.audit_logs` trail (`GET /api/v1/superadmin/audit-logs`). Async export is NOT duplicated here; FE calls live owner `POST /api/v1/superadmin/export-data` (Unit 01).

## 2. Owned Route & HTTP Contract
- `GET /api/v1/superadmin/audit-logs` — `@Roles(UserRole.SUPERADMIN)`, `@RateLimitTier(AUTHENTICATED_READ)`, `@RagResponse(mapGlobalAuditToRag)`, no `@Idempotent()`.

## 3. Frontend 1:1 Mapping
- FE leaf: `frontend/src/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/`
- `BASE = '/api/v1/superadmin/audit-logs'`
- `EXPORT = '/api/v1/superadmin/export-data'` (aligned to Unit 01 owner).

## 4. Database Placement & Ownership
`MASTER_DB` immutable read-only over `audit_logs` (`BaseImmutableEntity` — NO `deleted_at` column!), `LEFT JOIN users` (`u.id::text = a.actor_id` preventing `22P02` on non-UUID system actor IDs), `LEFT JOIN platform_gyms`.

## 5. Multi-Tenancy & Isolation
Platform-scoped Superadmin audit view across master & tenant-tagged events.

## 6. Request Validation
`SuperadminGlobalAuditQueryDto` (`transform`, `whitelist`, `forbidNonWhitelisted`): `page` (int ≥ 1), `limit` (int `1..100`), `search` (max 200), `severity` (`ALL|INFO|WARNING|CRITICAL`), `actorType` (`ALL|SUPERADMIN|SYSTEM|TENANT`), `format` (optional `json|rag`).

## 7. Response Envelope & Pagination Meta
`ApiSuccess<GlobalAuditLogWire[]>` with `meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage }` where `totalPages >= 1` and `page <= totalPages` (strictly matches FE `SuperadminAuditComplianceGlobalAuditListMetaSchema`).

## 8. Role, ActorType & Severity Derivation
- `actorRole`: `MANAGER | TRAINER | STAFF` → `STAFF`, `SUPERADMIN` → `SUPERADMIN`, `ADMIN` → `ADMIN`, `MEMBER` → `MEMBER`, `SYSTEM`/unknown → omitted.
- `actorType` and `severity` computed identically inside `ENRICHED_AUDIT_CTE` so `COUNT(*)` and paginated `SELECT` never drift.

## 9. Empty, Zero & Secret-Safe Details
- Empty DB returns `data: []` with `meta: { total: 0, page: 1, limit, totalPages: 1, hasNextPage: false, hasPrevPage: false }`.
- `details` emits safe structured summary (`"${action} on ${entity_type} (${entity_id})"`) — never dumps raw `old_value` / `new_value` JSON secrets/PII.

## 10. Resource Protection
`limit` capped at `100`, escaped `ILIKE` wildcards (`ESCAPE '\'`), stable ordering (`created_at DESC, id ASC`).

## 11. Security & Privacy
`@Roles(UserRole.SUPERADMIN)`, explicit `actor` guard (`401`), zero `users.email` selected, zero IP addresses or raw JSON payloads in `?format=rag`.

## 12. Localization (`en` / `hi`)
`global-audit-overview-locales/{en,hi}/superadmin-audit-compliance-global-audit-overview-messages.json` merged via `npm run locales:merge`.

## 13. Events & Outbox
None emitted or consumed (read-only).

## 14. Adapters & Jobs
None (async export worker owned by Unit 01).

## 15. SLA Registration
Registered in `backend/src/core/config/endpoint-sla.registry.ts` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`).

## 16. Core Dependency Slots (`4 / 7`)
`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`.

## 17. Module Isolation (`Rule 0A.2` & `Rule 0I`)
Zero sibling imports, zero `exports:`, zero barrels, zero relative imports. `17` TS files (`11` prod source files — inside `5–20` target; no split required).

## 18. Standalone Testing Harness
`global-audit-overview-tests/harness/audit-compliance-global-audit-overview.harness.ts` compiles `AuditComplianceGlobalAuditOverviewModule` in isolation.

## 19. Mock Scenarios (8-State Catalog)
`global-audit-overview-tests/fixtures/superadmin-audit-compliance-global-audit-overview-mock-scenarios.ts` provides all 8 canonical scenarios (`EMPTY.meta.totalPages = 1`).

## 20. Verification Commands
- `node scratch/audit-superadmin-submodule.js backend/src/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview`
- `npm run locales:merge`, `type-check`, `build`, `lint`, `format:check`, `test:sql-parity`, `test:encoding`, `npx jest --runInBand`
- Live disposable PostgreSQL 19 proof script against `smart_gym_master_disposable_verify`.

## 21. Known Non-Scope Items
- Shared `core/utils/pagination.utils.ts` still emits `totalPages: 0` when `total === 0` (logged cross-unit note; local mapper matches FE Zod `totalPages >= 1`).
- Live Redis (`REDIS_ENABLED=false`) and browser/Playwright runtime checks deferred.

## 22. Change Log
- `2026-12-23` (`Unit 10`): Initial immutable read-only NestJS implementation, FE `EXPORT` URL alignment (`/superadmin/export-data`), SLA registration, unit/contract specs, and live disposable PG 19 proof.
