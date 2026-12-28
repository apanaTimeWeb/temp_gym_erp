---
module: analytics-reports-health
role: superadmin
domain: superadmin-analytics
version: 1.0.0
database: MASTER_DB
apiPrefix: /api/v1/superadmin/reports
ownedTables: []
externalDependencySlots: 4
---

# analytics-reports-health — Backend Feature Specification

## 1. Purpose & Business Scope
Computes transparent, real-time tenant health scores (`0–100`, grade `A–F`) for all active/non-deleted gyms inside `MASTER_DB` so Superadmins spot churn and billing risks first.

## 2. Owned Route & HTTP Contract
- `GET /api/v1/superadmin/reports/health` — `@Roles(UserRole.SUPERADMIN)`, `@RateLimitTier(AUTHENTICATED_READ)`, `@RagResponse(mapHealthReportToRag)`, no `@Idempotent()`.

## 3. Frontend 1:1 Mapping
- FE leaf: `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/`
- Config: `SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API.REPORT = '/api/v1/superadmin/reports/health'`

## 4. Database Placement & Ownership
`MASTER_DB` read-only. Zero owned tables or DDL migrations. Authorized same-DB reads across `platform_gyms`, `platform_saas_subscriptions`, `platform_saas_plans`, `platform_saas_invoices`, `auth_user_tenant_memberships`, `auth_device_sessions`, `platform_support_tickets`, and `platform_usage_meters`.

## 5. Multi-Tenancy & Isolation
Platform-scoped Superadmin read across non-deleted `platform_gyms`. Zero client header/query authority override; no owner PII (`owner_email`, `phone`, `aadhaar_encrypted`) selected or returned.

## 6. Request Validation
`SuperadminHealthReportQueryDto` (`transform`, `whitelist`, `forbidNonWhitelisted`): `preset`, `startDate`, `endDate`, `search` (max 200), `plan` (max 60).

## 7. Response Envelope & Fields
`ApiSuccess<TenantHealthScoreWire[]>` (no `statusCode` on success): `id`, `gymName`, `plan`, `score`, `grade`, `memberCount`, `lastLogin`, `paymentHealth`, `featureUsage`, `supportTickets`.

## 8. Transparent Weighted Scoring Formula
- **Payment standing (`40` pts):** `GOOD = 40`, `AT_RISK = 20`, `OVERDUE = 0`.
  - `OVERDUE`: overdue invoice (`status='OVERDUE'` or `ISSUED` past `due_at`) OR `sub.status IN ('PAST_DUE','EXPIRED')` OR `gym.subscription_state='EXPIRED'`.
  - `AT_RISK`: `gym.access_status='INACTIVE'` OR `sub.status IN ('TRIAL','CANCELLED')` OR `gym.subscription_state IN ('TRIAL','CANCELLED')`.
  - `GOOD`: otherwise.
- **Feature usage (`25` pts):** `ROUND(featureUsage * 0.25)`, where `featureUsage = totalMetrics > 0 ? LEAST(100, ROUND(usedMetrics / totalMetrics * 100)) : 0` (scoped to `[startDate, endDate]`).
- **Support ticket load (`20` pts):** `GREATEST(0, 20 - openTickets * 2)` (`OPEN`, `IN_PROGRESS`, `WAITING`).
- **Member activity (`15` pts):** `LEAST(15, ROUND(LEAST(memberCount, 100) / 100 * 15))`.
- **Grades:** `>=90 A`, `>=80 B`, `>=65 C`, `>=50 D`, `<50 F`.

## 9. Empty, Zero & Dormant-Gym Preservation
- Empty `platform_gyms` returns genuine `[]`.
- Dormant gyms (never logged in: `lastLogin: ''`, zero usage meters: `featureUsage: 0`) remain visible so riskiest gyms surface first (`score ASC`). Date bounds scope `platform_usage_meters` rather than hiding dormant tenants.

## 10. Fan-Out-Free SQL & Resource Protection
Uses 5 independent `LATERAL` subqueries (`sub`, `inv`, `sess`, `tkt`, `usg`), escaped `ILIKE` wildcards (`ESCAPE '\'`), and `HEALTH_MAX_ROWS = 500`.

## 11. Security & Privacy
`@Roles(UserRole.SUPERADMIN)`, explicit `actor` guard (`401`), parameterized SQL, zero owner PII in JSON or `?format=rag`.

## 12. Localization (`en` / `hi`)
`reports-health-locales/{en,hi}/superadmin-analytics-reports-health-messages.json` merged via `npm run locales:merge`.

## 13. Events & Outbox
None emitted or consumed (read-only).

## 14. Adapters & Jobs
Not applicable for synchronous read-only scoring query.

## 15. SLA Registration
Registered in `backend/src/core/config/endpoint-sla.registry.ts` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`).

## 16. Core Dependency Slots (`4 / 7`)
`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`.

## 17. Module Isolation (`Rule 0A.2` & `Rule 0I`)
Zero sibling imports, zero `exports:`, zero barrels, zero relative imports. `18` TS files (`12` prod source files — inside `5–20` target; no split required).

## 18. Standalone Testing Harness
`reports-health-tests/harness/analytics-reports-health.harness.ts` compiles `AnalyticsReportsHealthModule` in isolation with `@Global()` stub `MasterDataSourceProvider`.

## 19. Mock Scenarios (8-State Catalog)
`reports-health-tests/fixtures/superadmin-analytics-reports-health-mock-scenarios.ts` provides `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`.

## 20. Verification Commands
- `node scratch/audit-superadmin-submodule.js backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health`
- `npm run locales:merge`, `type-check`, `build`, `lint`, `format:check`, `test:sql-parity`, `test:encoding`, `npx jest --runInBand`
- Live disposable PostgreSQL 19 proof script against `smart_gym_master_disposable_verify`.

## 21. Known Non-Scope Items
- Pagination beyond `HEALTH_MAX_ROWS = 500` not yet requested by FE contract.
- Live Redis (`REDIS_ENABLED=false`) and browser/Playwright runtime checks deferred.

## 22. Change Log
- `2026-12-23` (`Unit 08`): Initial read-only NestJS implementation, SLA registration, unit/contract specs, and live disposable PG 19 proof.
