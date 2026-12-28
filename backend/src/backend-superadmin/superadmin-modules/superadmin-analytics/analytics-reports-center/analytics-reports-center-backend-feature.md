---
module: analytics-reports-center
role: superadmin
domain: superadmin-analytics
version: 1.0.0
database: MASTER_DB
apiPrefix: /api/v1/superadmin/reports
ownedTables: []
externalDependencySlots: 4
---

# analytics-reports-center — Backend Feature Specification

## 1. Purpose & Business Scope
Provides the Superadmin Reports Center monthly SaaS revenue trend and period breakdown (`GET /api/v1/superadmin/reports/revenue`). Async export, cancellations summary, and health summary are NOT duplicated here; the frontend calls their approved owning endpoints over HTTP.

## 2. Owned Route & HTTP Contract
- `GET /api/v1/superadmin/reports/revenue` — `@Roles(UserRole.SUPERADMIN)`, `@RateLimitTier(AUTHENTICATED_READ)`, `@RagResponse(mapRevenueReportToRag)`, no `@Idempotent()`.

## 3. Frontend 1:1 Mapping
- FE leaf: `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/`
- Revenue config: `SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.REVENUE = '/api/v1/superadmin/reports/revenue'`
- Export config fix: `SUPERADMIN_ANALYTICS_REPORTS_CENTER_API.EXPORT = '/api/v1/superadmin/export-data'` (points to Unit 01 owner).

## 4. Database Placement & Ownership
`MASTER_DB` read-only. Zero owned tables or DDL migrations. Same-DB read-only joins over `platform_saas_subscriptions` and `platform_saas_plans`.

## 5. Multi-Tenancy & Isolation
Platform-scoped Superadmin read across gyms inside `MASTER_DB`; client headers/query never override identity or currency selection. Dominant active currency selected server-side (`INR` fallback) so multi-currency amounts are never mixed.

## 6. Request Validation
`SuperadminReportsRevenueQueryDto` with strict `ValidationPipe` (`transform: true`, `whitelist: true`, `forbidNonWhitelisted: true`):
- `preset` (optional enum `THIS_MONTH | LAST_MONTH | LAST_3_MONTHS | LAST_6_MONTHS | THIS_YEAR | CUSTOM`, default `THIS_MONTH`)
- `startDate`, `endDate` (optional `YYYY-MM-DD`, validated as real UTC calendar dates, `startDate <= endDate`)

## 7. Response Envelope & Fields
Standard `ApiSuccess<RevenueRowWire[]>` (no `statusCode` on success):
`{ month: string, mrr: int, newRevenue: int, cancelledRevenue: int, netRevenue: int, tenantCount: int }`.

## 8. Financial Precision & Calculations
- All monetary values are integer currency minor units (`Rule 122`).
- `ANNUAL` plans normalized via `ROUND(amount_minor / 12)`.
- `newRevenue` excludes `TRIAL` rows; `cancelledRevenue` counts `CANCELLED` rows updated inside each UTC month; `netRevenue = newRevenue - cancelledRevenue` (signed integer, never clamped).

## 9. Empty, Zero & Error Semantics
- Returns `[]` when zero revenue activity and zero active tenants exist in the requested window.
- Retains contiguous zero-filled quiet months when at least one month in the window has activity (including free active tenants with `tenantCount > 0`).
- Invalid/inverted/impossible custom dates return `400 SUPERADMIN.REPORTS_CENTER.INVALID_DATE_RANGE`.

## 10. Fan-Out-Free SQL & Resource Protection
Uses UTC `generate_series` capped at `REPORTS_MAX_SERIES_MONTHS = 60` with three separate `LATERAL` subqueries (`act`, `nw`, `can`) so rows never multiply across joins.

## 11. Security & Privacy
`@Roles(UserRole.SUPERADMIN)`, explicit `actor` guard (`401`), parameterized SQL, zero PII fields in JSON or `?format=rag` markdown.

## 12. Localization (`en` / `hi`)
`reports-center-locales/{en,hi}/superadmin-analytics-reports-center-messages.json` merged via `npm run locales:merge`.

## 13. Events & Outbox
None emitted or consumed (read-only). Async export outbox `SUPERADMIN.ACCOUNT_EXPORT.REQUESTED` stays owned by Unit 01 (`account-profile-overview`).

## 14. Adapters & Jobs
`reports-center-adapters/` and `reports-center-jobs/` remain intentionally empty (`.gitkeep` retained) because async export execution is centralized under Unit 01.

## 15. SLA Registration
Registered in `backend/src/core/config/endpoint-sla.registry.ts` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`).

## 16. Core Dependency Slots (`4 / 7`)
`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`.

## 17. Module Isolation (`Rule 0A.2` & `Rule 0I`)
- Zero sibling imports, zero `exports:`, zero barrels, zero relative imports.
- `18` TypeScript files (`12` production source files — inside `5–20` target; no split required).

## 18. Standalone Testing Harness
`reports-center-tests/harness/analytics-reports-center.harness.ts` compiles `AnalyticsReportsCenterModule` in isolation using `@Global()` stub `MasterDataSourceProvider`.

## 19. Mock Scenarios (8-State Catalog)
`reports-center-tests/fixtures/superadmin-analytics-reports-center-mock-scenarios.ts` provides `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT` (`validationErrors` as `{ field, message }[]`).

## 20. Verification Commands
- `node scratch/audit-superadmin-submodule.js backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center`
- `npm run type-check`, `npm run build`, `npm run lint`, `npm run format:check`, `npm run test:sql-parity`, `npm run test:encoding`, `npm run locales:merge`, `npx jest --runInBand`
- Live disposable PostgreSQL 19 proof script against `smart_gym_master_disposable_verify`.

## 21. Known Non-Scope Items
- `GET /api/v1/superadmin/reports/health` belongs to Unit 08 (`analytics-reports-health`, pending).
- Multi-currency FX conversion table is not yet defined; query scopes to dominant active currency (`INR` fallback).
- Live Redis runtime checks deferred (`REDIS_ENABLED=false`).

## 22. Change Log
- `2026-12-23` (`Unit 07`): Initial read-only NestJS implementation, FE `EXPORT` URL alignment, SLA registration, unit/contract specs, and disposable PG 19 verification.
