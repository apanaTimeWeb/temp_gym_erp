---
module: platform-configuration-white-labeling-settings
role: superadmin
domain: superadmin-platform-configuration
database: MASTER_DB
tables_owned:
  - platform_custom_domains
routes:
  - GET /api/v1/superadmin/white-labeling/domains
  - PATCH /api/v1/superadmin/white-labeling/domains/:id/status
events:
  - SUPERADMIN.CUSTOM_DOMAIN.STATUS_UPDATED
exports: []
status: IMPLEMENTED_AND_PG19_VERIFIED
version: 1.0.0
---

# platform-configuration-white-labeling-settings — Backend Feature Specification

## 1. Purpose
Manages custom white-label tenant domains, wildcard-safe search/status filtering, and verification/SSL transitions for Superadmin.

## 2. Boundary & Ownership
Strict 1:1 owner for FE `platform_configuration_white_labeling_settings`. Zero `exports:`, zero sibling imports.

## 3. Endpoints
- `GET /api/v1/superadmin/white-labeling/domains` (`search`, `status`, `?format=rag`)
- `PATCH /api/v1/superadmin/white-labeling/domains/:id/status` (`@Idempotent()`, `FOR UPDATE`)

## 4. Database Schema
Reuses applied `1766478040000` plus forward additive `1766478940000` (`plat_domain_ssl_status_enum`, `ssl_status`, `logo_url`, `primary_color`, `IDX_plat_domains_gym_status`).

## 5. Cross-Table Reads
Read-only `INNER JOIN platform_gyms` strictly for `gym_name` and `deleted_at IS NULL` (zero owner PII).

## 6. Enum Parity
DB `VERIFIED <-> active`, `PENDING <-> pending`, `FAILED/DISABLED <-> failed`.

## 7. Security & RBAC
`@Roles(UserRole.SUPERADMIN)`, `@ApiBearerAuth('jwt')`, `@CurrentUser()` explicit `401` guards.

## 8. Validation
`ValidationPipe` strict DTOs (`SuperadminWhiteLabelListQueryDto`, `SuperadminWhiteLabelUpdateStatusDto`) + `ParseUUIDPipe`.

## 9. Search Safety
`escapeLikePattern()` with `ESCAPE '\\'` prevents `%`/`_`/`\` wildcard injection on `gym_name` & `domain`.

## 10. Transactions & Concurrency
`UnitOfWorkService.execute()` + `SELECT ... FOR UPDATE OF d` + atomic outbox & audit log inserts.

## 11. Idempotency
`IdempotencyService.executeOnce()` with `PLATFORM_SCOPED`, `X-Cache: IDEMPOTENCY_HIT` replay header, `409` on mismatch.

## 12. Events & Outbox
`SUPERADMIN.CUSTOM_DOMAIN.STATUS_UPDATED` emitted on every status transition (`gym_id = locked.gym_id`).

## 13. Audit Trail
Immutable `audit_logs` entry recording `ip_address`, `previousStatus`, `nextStatus`, and `sslStatus`.

## 14. RAG Support (Rule 117)
`mapWhiteLabelDomainsToRag()` outputs escaped PII-free Markdown table.

## 15. Error Handling & Localization
Typed exceptions with 3-part `errorCode` and `messageKey`; split `en`/`hi` JSON locales merged into `dist/locales/{en,hi}.json`.

## 16. Rate Limiting & SLA
Both routes registered in `endpoint-sla.registry.ts` (`TIER_2_STANDARD_CRUD`, `200ms`) with `@RateLimitTier`.

## 17. OpenAPI / Swagger
`@ApiTags`, `@ApiBearerAuth`, `@ApiHeader('Idempotency-Key')`, `@ApiOperation`, `@ApiResponse`.

## 18. Mocks, Harness & Seed
8-state mock catalog, standalone NestJS harness, deterministic idempotent `seedWhiteLabelDomainsPg`.

## 19. Unit & Contract Tests
Offline unit spec (`enum mapping`, `null omission`, `escape`, `RAG`, `transition`, `404`) and contract spec (`zero exports`, `401`).

## 20. Live Verification
Disposable PG 19 script verifies `36` migrations, `down/up`, empty DB, seed idempotency, wildcard `50%` escape, `DISABLED -> failed`, `active -> VERIFIED/ISSUED/verified_at`, replay/mismatch `409`, `404`, and audit/outbox rows.

## 21. Core Slots (`6/7`)
`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`, `AuditLogEntity`, `EventsOutboxEntity`.

## 22. Known Deferred Items
Live ACME/DNS verification worker (Wave 2D), dedicated FE `DISABLED` badge (currently maps to `'failed'`), live Redis (`6379` closed), `nestjs-i18n` global filter lookup, minor pre-existing `act(...)` stderr in `Drawer.test.tsx`, live NestJS/Next.js HTTP servers, browser/axe/CWV & Python E2E.
- `1.0.1` (2026-12-28): Unit 25 re-audit added `ResponseInterceptor` JSON + PII-free `?format=rag` contract test.
