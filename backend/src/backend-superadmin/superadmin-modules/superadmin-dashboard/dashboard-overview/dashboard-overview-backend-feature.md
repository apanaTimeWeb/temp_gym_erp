---
feature: 'superadmin-dashboard-overview'
owner_role: 'superadmin'
module_version: '1.0.0'
api_contract_source: 'dashboard-overview-backend-contract.md'
last_verified_date: '2026-12-23'
last_verified_commit: 'HEAD'
documentation_status: 'COMPLETE'
portability_score: '10/10'
---

# Superadmin Dashboard Overview — Backend Feature Map

## 1. Scope and Non-Scope

- **In-Scope**:
  - Owns read-only platform overview (`GET /api/v1/superadmin/dashboard`) and static metrics endpoint (`GET /api/v1/superadmin/dashboard/metrics`) serving real `MASTER_DB` KPIs, monthly revenue & gym-growth series, tier & geography breakdowns, and latest 6 recent tenant onboards.
  - Supports all 8 FE time-range presets (`this_month`, `last_month`, `last_3_months`, `last_6_months`, `this_year`, `monthly`, `yearly`, `custom`) and PII-free `?format=rag`.
- **Non-Scope / Delegated**:
  - Zero owned tables or DDL mutations; reads approved `MASTER_DB` tables (`platform_gyms`, `platform_saas_subscriptions`, `platform_saas_plans`, `platform_saas_invoices`) directly with parameterized SQL.
  - Deep revenue analytics (`analytics-dashboard`), health reports (`analytics-reports-health`), and invoice workflows (`billing-invoices-management`) remain autonomous in their own domains.

## 2. Sub-Module Directory & Component Inventory

| Directory / File                                                                  | Type          | Responsibility                                             |
| --------------------------------------------------------------------------------- | ------------- | ---------------------------------------------------------- |
| `dashboard-overview.module.ts`                                                    | NestJS Module | Registers controller & providers (zero `exports`)          |
| `overview-controllers/superadmin-dashboard-overview-query.controller.ts`          | Controller    | `GET /superadmin/dashboard` & `/metrics`                   |
| `overview-services/superadmin-dashboard-overview-query.service.ts`                | Service       | Window resolution, parallel SQL reads, domain mapping      |
| `overview-repositories/superadmin-dashboard-overview-{read,series}.repository.ts` | Repositories  | Counts/window MRR/onboards + fan-out-free `LATERAL` series |
| `overview-dto/superadmin-dashboard-overview-query.dto.ts`                         | DTO           | Validates `range`, `startDate`, `endDate`, `format`        |
| `overview-domain/superadmin-dashboard-overview{,-window.utils}.ts`                | Domain Rules  | Status mapping, deltas, health score, UTC windows          |
| `overview-mappers/superadmin-dashboard-overview{,-tenant,-rag}.mapper.ts`         | Mappers       | Row→Domain→Wire + PII-free `?format=rag` markdown          |
| `overview-constants/superadmin-dashboard-overview.constants.ts`                   | Constants     | Error codes, presets, limits, health score weights         |
| `overview-exceptions/superadmin-dashboard-overview.exceptions.ts`                 | Exceptions    | Typed `HttpException` with `messageKey`                    |
| `overview-locales/{en,hi}/superadmin-dashboard-overview-{errors,messages}.json`   | Locales       | Active `en` + `hi` namespaced JSON files                   |
| `overview-tests/`                                                                 | Tests         | Unit, contract, 8-state fixtures, harness, idempotent seed |

## 3. Controller & Endpoint Inventory

| Controller                                          | Method | Path                                   | Purpose                                               | Status Codes       | Auth Guards                              |
| --------------------------------------------------- | ------ | -------------------------------------- | ----------------------------------------------------- | ------------------ | ---------------------------------------- |
| `superadmin-dashboard-overview-query.controller.ts` | `GET`  | `/api/v1/superadmin/dashboard/metrics` | Static metrics snapshot (`?format=rag`)               | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |
| `superadmin-dashboard-overview-query.controller.ts` | `GET`  | `/api/v1/superadmin/dashboard`         | Range-filtered KPIs, charts, onboards (`?format=rag`) | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |

## 4. Frozen API Contract

- Exact payload matches FE `SuperadminDashboardApiDataSchema` (`{ metrics, revenue, growth }`), with ALL monetary amounts expressed in **integer minor units** (`BIGINT` serialized safely as JS number).
- `platformHealthScore` is omitted (`undefined`) when `totalGyms === 0` so UI renders `'—'` truthfully.

## 5. UI-Required Fields Mapping (Rule 82A Parity)

- **KPI Grid (10 cards)**: `monthlyRecurringRevenue`, `mrrDeltaPercent`, `arrDeltaPercent`, `totalGyms`, `activeGyms`, `totalEndUsers`, `arpu`, `trialGyms`, `overdueInvoicesCount`, `pendingRevenue`, `platformHealthScore`, `trialsExpiringIn7Days`, `currency`.
- **Charts**: `revenue[]` (`month`, `mrr`, `currency`), `growth[]` (`month`, `gyms`), `revenueByTier[]` (`plan`, `amount`, `currency`, `tenantCount`), `revenueByGeography[]` (`region`, `revenue`, `currency`).
- **Recent Onboards (`LIMIT 6`)**: `id`, `name`, `ownerName`, `adminEmail`, `phone`, `status`, `plan`, `createdAt`, `memberCount`, `monthlyRevenue`, `currency`, `databaseVersion`, optional `city`, `state`, `gstin`, `trialEndsAt`.

## 6. Query & Mutation Flow / Key Sequences

1. Fetch `getCountsAndMeta()` for dominant active currency (fallback `INR`), earliest subscription timestamp, gym counts, trial expiry count (`NOW()` to `+7 days`), overdue invoice count, and unpaid pending receivables (`DRAFT`, `ISSUED`, `OVERDUE`).
2. Resolve half-open UTC `[rangeStart, rangeEnd)` and equal-length `[prevStart, prevEnd)` windows via `resolveDashboardUtcWindow()`.
3. Execute parallel `LATERAL` queries for window MRR, tier breakdown, geography breakdown, monthly MRR series, monthly new-gym growth series, and latest 6 recent onboards (`deleted_at IS NULL` everywhere).

## 7. Permissions, RBAC & Tenant Isolation Rules

| Endpoint             | Required Role         | Database Scope                                                      |
| -------------------- | --------------------- | ------------------------------------------------------------------- |
| Both `GET` endpoints | `UserRole.SUPERADMIN` | `PLATFORM_SCOPED` (`MASTER_DB` only via `MasterDataSourceProvider`) |

## 8. Data and State Architecture

- Owned tables: **None** (pure read-only aggregation module).
- Authorized same-DB read tables: `platform_gyms`, `platform_saas_subscriptions`, `platform_saas_plans`, `platform_saas_invoices`.
- Soft-delete policy: `deleted_at IS NULL` enforced on every query (`Rule 29`).

## 9. Repository Layer & Query Methods

- Split `read` and `series` repositories using fan-out-free `LEFT JOIN LATERAL` subqueries and 100% parameterized SQL (`Rule 92`).

## 10. Caching Strategy & Redis Key Registry

- Read-through `GET` caching disabled (`NOT_APPLICABLE`); Redis host runtime offline locally (`DEFERRED_TO_HOST_RUNTIME`).

## 11. Event Emitter & Consumer Registry

- Read-only module: zero emitted or consumed events.

## 12. Background Jobs & Distributed Queue Tasks

- Zero scheduled jobs or workers (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules

- Pure `GET` endpoints require no `Idempotency-Key` and perform zero mutations (`Rule 103`).

## 14. Error & Exception Registry

| Exception Class                                | Error Code                       | HTTP Status               | `messageKey`                                 |
| ---------------------------------------------- | -------------------------------- | ------------------------- | -------------------------------------------- |
| `SuperadminDashboardUnauthenticatedException`  | `DASHBOARD.AUTH.UNAUTHENTICATED` | `HttpStatus.UNAUTHORIZED` | `errors.dashboard_overview.unauthenticated`  |
| `SuperadminDashboardInvalidDateRangeException` | `DASHBOARD.DATE_RANGE.INVALID`   | `HttpStatus.BAD_REQUEST`  | `errors.dashboard_overview.invalidDateRange` |

## 15. Security, PII & Audit Logging Requirements

- `?format=rag` strips ALL owner names, emails, and phones (`Rule 35` / `Rule 117`).
- `recentOnboards` returns `ownerName`, `adminEmail`, `phone` strictly to authenticated `SUPERADMIN` callers to satisfy frozen FE `DashboardTenantSchema`.

## 16. Approved External & Infrastructure Dependencies

- Core slots (`4/7`): `ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`.
- Sibling dependencies: **NONE**.

## 17. File Responsibility Map & Architecture Exceptions

- Every `.ts` file starts with `// RESPONSIBILITY:` + `// FLOW:` (`Rules 76, 79`). Zero Rule 75 exceptions required.

## 18. ADR & Known Contract Gaps

- **ADR-001 (Composite Health Score)**: Uses transparent weighted formula when `totalGyms > 0`: `40% active ratio + 25% non-suspended + 25% invoice standing + 10% non-cancelled`. Returns `undefined` on empty platform.
- **ADR-002 (Minor-Unit Consistency)**: All money fields return integer minor units matching FE `SuperadminDashboardFormatCurrency(amountMinor, currency, locale)`.
- **Host Gap**: Multi-currency FX conversion table pending (scopes monetary totals to dominant active currency, `INR` fallback); global `ValidationExceptionFilter` passes `body.message` rather than translating `body.messageKey` via `nestjs-i18n` yet.

## 19. Rule Compliance Checklist

- [x] `Rule 0A.2` / `0I` / `0H`: Autonomous depth-1 sub-module, zero sibling imports, canonical doc trio
- [x] `Rule 75`: All files within hard line caps (mapper & repo split cleanly)
- [x] `Rule 80`: Full JSDoc annotations
- [x] `Rule 89`: `DashboardOverviewDomainModel` separation
- [x] `Rule 92`: Parameterized SQL, zero fan-out `LATERAL` aggregates
- [x] `Rule 103`: Zero `Idempotency-Key` on read-only `GET` endpoints
- [x] `Rule 107`: Active `en`/`hi` locales + `messageKey`
- [x] `Rule 113`: Truthful empty/zero/undefined outputs (never fakes metrics)
- [x] `Rule 117`: PII-free `?format=rag` markdown

## 20. Standalone Run, Mock & Test Harness

- Harness: `overview-tests/harness/superadmin-dashboard-overview.harness.ts`.
- Seed: `overview-tests/harness/dashboard-overview.seed.ts`.
- 8-state catalog: `overview-tests/fixtures/superadmin-dashboard-overview.mock-scenarios.ts`.
- Command: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/`

## 21. Module Portability & Host Integration Guide

1. Copy `dashboard-overview/` under `superadmin-dashboard/`.
2. Mount `DashboardOverviewModule` inside `superadmin-dashboard.module.ts` (zero `exports`).
3. Mount `SuperadminDashboardModule` inside `backend-superadmin.module.ts` (zero `exports`).
4. Register both `GET` routes in `endpoint-sla.registry.ts`.

## 22. Deliverables & Version History

| Version | Date         | Author      | Changes                                                                                                           |
| ------- | ------------ | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `1.0.0` | `2026-12-23` | Antigravity | Full Unit 18 implementation, `SuperadminDashboardModule` domain root, minor-unit parity, FE i18n/Devanagari fixes |
| `1.0.1` | `2026-12-28` | Antigravity | Added `ResponseInterceptor` JSON (no `statusCode`) + PII-free `?format=rag` contract test; live PG/Redis/FX remain `DEFERRED_TO_HOST_RUNTIME` |
