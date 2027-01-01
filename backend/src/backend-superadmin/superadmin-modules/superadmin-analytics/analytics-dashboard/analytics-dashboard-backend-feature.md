---
role: superadmin
domain: superadmin-analytics
submodule: analytics-dashboard
route_prefix: /api/v1/superadmin/analytics
database: MASTER_DB
owned_tables: []
external_dependency_budget: 4/7
status: IMPLEMENTED_AND_VERIFIED_WITH_LIVE_PG
---

# analytics-dashboard — Backend Feature Specification

## 1. Identity & Ownership

- Role: `backend-superadmin`, Domain: `superadmin-analytics`, Submodule: `analytics-dashboard`.
- Paired frontend: `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_dashboard`.

## 2. Business Scope

Computes live SaaS revenue intelligence (MRR, ARR, ARPU, churn, LTV, CAC, active gyms, deltas, monthly series, and plan revenue breakdown) directly from `MASTER_DB`.

## 3. Strict 1:1 Route Ownership

Owns strictly `GET /api/v1/superadmin/analytics`. Report siblings (`analytics-reports-*`) remain separate pending approval.

## 4. Architecture & Layering

Thin `SuperadminAnalyticsDashboardQueryController` -> `SuperadminAnalyticsDashboardQueryService` -> `resolveAnalyticsUtcWindow` + `ReadRepository` -> `SuperadminAnalyticsDashboardMapper` + RAG mapper.

## 5. Module Isolation & Rule 0I 5-Gate Assessment

- Route/tab: Yes (`analytics_dashboard`).
- Lifecycle: Cohesive read-only SaaS revenue analytics endpoint.
- Source file count: `12` TS source files (excluding tests/contracts/docs/locales), within Goldilocks `5–20` target — **NO SPLIT**.
- Standalone tests: Yes (`unit`, `integration`, `harness`, `fixtures`).
- DI isolation: Zero sibling imports, zero `exports:`.

## 6. Database Schema & Migrations

No new DDL owned; performs authorized read-only queries against `MASTER_DB.platform_saas_subscriptions` and `MASTER_DB.platform_saas_plans`.

## 7. Security & RBAC

`@Roles(UserRole.SUPERADMIN)` + global JWT guard + explicit `actor` check (`401`).

## 8. PII Masking & Privacy

Returns aggregate metrics only; zero tenant PII, emails, or bank fields queried or returned.

## 9. Validation & Query Safety

`SuperadminAnalyticsQueryDto` enforces preset allowlist, `YYYY-MM-DD` format, `forbidNonWhitelisted`; real UTC calendar date and `customStart <= customEnd` enforced in window resolver.

## 10. Error Handling & Envelope

Typed exceptions using `ERROR_CATEGORIES.*`, `errorCode`, `messageKey`, and `requestId`. Success responses omit `statusCode`.

## 11. Date Windowing & Bounds

UTC half-open `[start, end)` intervals prevent DST drift; `yearly` capped at `60` months to prevent unbounded `generate_series` exhaustion.

## 12. RAG Projection (Rule 117)

Supports `?format=rag` via local `mapAnalyticsDashboardToRag` (zero PII).

## 13. Fan-Out Prevention

`getMonthlySeries` uses separate `LATERAL` subqueries for active overlap and cancelled counts so rows are never multiplied.

## 14. Idempotency Classification (Rule 103)

Read-only `GET`; `Idempotency-Key` intentionally NOT required.

## 15. Monetary Precision & Currency Safety (Rule 122)

Integer minor units (`BIGINT` casts), dominant single currency scoping (`INR` fallback) avoiding cross-currency sum corruption.

## 16. Events & Outbox

Read-only submodule; emits/consumes `0` events.

## 17. Cross-Sibling Dependency Contract

Zero TS/entity imports from `superadmin-billing`; strictly authorized same-DB read-only SQL joins.

## 18. Localization (Rule 107)

`dashboard-locales/{en,hi}/superadmin-analytics-dashboard-messages.json` provide 100% EN/HI parity.

## 19. Host Core Budget (Rule 0A.2)

`4 / 7` approved slots recorded in `contracts/required-core-contracts.json`.

## 20. Standalone Tests & 8-State Mocks

Includes all 8 states, DI harness, seed plan descriptors, unit tests, and contract tests.

## 21. Verification Evidence

Verified with static isolation audit, `type-check`, `build`, `lint`, `format:check`, `test:sql-parity`, `test:encoding`, `locales:merge`, `jest --runInBand`, FE Vitest/ESLint, and live disposable PostgreSQL 19 proof. Redis remains disabled locally (`REDIS_ENABLED=false`).

## 22. Known Constraints & Honest Gaps

1. `cac` returns `0` until a platform marketing-spend data source is added.
2. Multi-currency SaaS billing requires an FX conversion table; currently scopes to dominant active currency.
3. FE `arrDeltaPercent` label reads `from_last_year` while BE computes equal-period delta (documented for future label/YoY alignment).
