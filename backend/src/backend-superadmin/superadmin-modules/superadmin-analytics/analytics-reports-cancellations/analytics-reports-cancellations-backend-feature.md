---
role: superadmin
domain: superadmin-analytics
submodule: analytics-reports-cancellations
route_prefix: /api/v1/superadmin/reports/cancellations
database: MASTER_DB
owned_tables: []
external_dependency_budget: 4/7
status: IMPLEMENTED_AND_VERIFIED_WITH_LIVE_PG
---

# analytics-reports-cancellations — Backend Feature Specification

## 1. Identity & Ownership

- Role: `backend-superadmin`, Domain: `superadmin-analytics`, Submodule: `analytics-reports-cancellations`.
- Paired frontend: `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations`.

## 2. Business Scope

Returns churned SaaS gym subscriptions with plan tier, normalized lost MRR, days active, cancellation date, and latest lifecycle cancellation reason.

## 3. Strict 1:1 Route Ownership

Owns strictly `GET /api/v1/superadmin/reports/cancellations`.

## 4. Architecture & Layering

Thin `QueryController` -> `QueryService` -> UTC window resolver + `ReadRepository` -> `Mapper` + RAG mapper.

## 5. Module Isolation & Rule 0I 5-Gate Assessment

- Route/tab: Yes (`analytics_reports_cancellations`).
- Lifecycle: Cohesive read-only churn report.
- Source file count: `12` TS source files (excluding tests/contracts/docs/locales), within Goldilocks `5–20` target — **NO SPLIT**.
- Standalone tests: Yes (`unit`, `integration`, `harness`, `fixtures`).
- DI isolation: Zero sibling imports, zero `exports:`.

## 6. Database Schema & Migrations

No new DDL owned; read-only queries against `platform_saas_subscriptions`, `platform_gyms`, `platform_saas_plans`, and `platform_gym_lifecycle_events`.

## 7. Security & RBAC

`@Roles(UserRole.SUPERADMIN)` + global JWT guard + explicit `actor` check (`401`).

## 8. PII Masking & Privacy

Omits email, phone, Aadhaar, and bank details; RAG projection omits `ownerName` too.

## 9. Validation & Query Safety

`SuperadminCancellationsQueryDto` enforces preset allowlist, `YYYY-MM-DD`, max lengths, `forbidNonWhitelisted`; real UTC calendar dates & `startDate <= endDate` enforced.

## 10. Error Handling & Envelope

Typed exceptions using `ERROR_CATEGORIES.*`, `errorCode`, `messageKey`, and `requestId`. Success responses omit `statusCode`.

## 11. Date Windowing & Bounds

UTC half-open `[rangeStart, rangeEnd)` bounds; unpaginated report capped at `CANCELLATIONS_MAX_ROWS = 500`.

## 12. RAG Projection (Rule 117)

Supports `?format=rag` via local `mapCancellationsToRag` omitting owner PII.

## 13. Fan-Out Prevention

Uses `LEFT JOIN LATERAL (... LIMIT 1)` for latest cancellation reason so subscription rows are never duplicated.

## 14. Idempotency Classification (Rule 103)

Read-only `GET`; `Idempotency-Key` intentionally NOT required.

## 15. Monetary Precision (Rule 122)

Integer minor units (`::bigint::text`), `ANNUAL/12` normalization matching `analytics-dashboard`.

## 16. Events & Outbox

Read-only submodule; emits/consumes `0` events.

## 17. Cross-Sibling Dependency Contract

Zero TS/entity imports from `superadmin-gyms` or `superadmin-billing`.

## 18. Localization (Rule 107)

`reports-cancellations-locales/{en,hi}/superadmin-analytics-reports-cancellations-messages.json` provide 100% EN/HI parity.

## 19. Host Core Budget (Rule 0A.2)

`4 / 7` approved slots recorded in `contracts/required-core-contracts.json`.

## 20. Standalone Tests & 8-State Mocks

Complete 8-state mocks, DI harness, seed blueprint, unit spec, and contract spec.

## 21. Verification Evidence

Verified with static isolation audit, `type-check`, `build`, `lint`, `format:check`, `test:sql-parity`, `test:encoding`, `locales:merge`, `jest --runInBand`, FE Vitest/ESLint, and live disposable PostgreSQL 19 proof. Redis remains disabled locally (`REDIS_ENABLED=false`).

## 22. Known Constraints & Notes

1. Unpaginated response capped at `500` rows; consider server pagination if tenant churn exceeds `500`/period.
2. Cancellation `reason` reflects latest `platform_gym_lifecycle_events.reason` (`'Not specified'` fallback if no event exists).
3. FE shares `superadmin_analytics_reports` i18n namespace with sibling report tabs (coordinated rename needed later).
