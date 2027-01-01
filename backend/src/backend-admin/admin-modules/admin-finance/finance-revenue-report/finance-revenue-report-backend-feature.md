---
module_id: admin-finance/finance-revenue-report
role: admin
domain: admin-finance
status: verified_offline_and_pg
db_ownership: consumer_read_only_tenant
migrations_added: 0
external_dependency_budget: 7
external_dependencies_used: 3
emitted_events: []
routes:
  - GET /api/v1/admin/reports/revenue
  - GET /api/v1/admin/reports/revenue/branch-references
mock_scenarios_count: 8
last_updated: 2026-12-29
---

# `admin-finance/finance-revenue-report` — Backend Feature Spec

## 1. Purpose & Ownership
Read-only revenue report with per-branch trends, **separate per-payment-method breakdown**, plan attribution, monthly series, and operational KPIs (`12/13` in `admin-finance`).

## 2. Database Placement (`TENANT_DB` Read-Only)
Reads from `branches`, `tenant_settings`, `payments`, `payment_refunds`, `expenses`, `payrolls`, `member_subscriptions`, `membership_plans`, `members`, `attendance_records`. Zero writes, `0` migrations added.

## 3. Exact Routes & Verbs
| Method | Path | Controller | Status | Idempotent |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/admin/reports/revenue` | `AdminFinanceRevenueReportQueryController.fetchRevenueReport` | `HttpStatus.OK` | N/A |
| `GET` | `/api/v1/admin/reports/revenue/branch-references` | `AdminFinanceRevenueReportQueryController.listBranchReferences` | `HttpStatus.OK` | N/A |

## 4. Auth, RBAC & Tenant Isolation
- `@Roles(UserRole.ADMIN)` + explicit `RevenueReportUnauthenticatedException` (`401`).
- Every SQL query scopes by `gym_id = $1::uuid` and optional verified `branch_id` (`404` when absent).

## 5. Request Validation (DTO)
- `RevenueReportQueryDto`: required `from`, `to` (`YYYY-MM-DD`, max `366d`), optional UUIDv4 `branchId`, optional `format` (`json|rag`).

## 6. Business Rules & Domain Helpers
- `buildRevenueDateWindow`: validates `from <= to`, `<= 366d`, computes exact prior comparison window.
- `computeRevenueTrend`: canonical uppercase `UP | DOWN | FLAT` + rounded `trendPercent`.

## 7. Rule 118 P&L Parity & Payment Methods
- **Settled Revenue:** `payments.status IN ('PAID','COMPLETED','SETTLED')` minus `payment_refunds.status IN ('PROCESSED','DISBURSED')` across top-level KPIs, `revenueByGym`, AND `monthlyRevenue`.
- **Payment Methods:** `GROUP BY p."method"` separately (never lumps non-cash into one bucket).
- **Expenses:** `expenses.status = 'APPROVED'` **ONLY** + `payrolls.paid_minor`.
- **Minor Units (Rule 109):** Emits `BIGINT` `*Minor` strings + ISO-4217 `currency` + safe integer mirrors.

## 8. Caching Strategy (Rule 106)
- Redis key `admin_revenue_report:{gymId}:{branchId|ALL}:{from}:{to}`, TTL `45s`, safely unwrapping `CacheLookupResult<T>`.

## 9. Idempotency & Concurrency
- Read-only `GET` routes; `idempotencyRequired: false` (Rule 103).

## 10. Outbox Events & Audit Logs
- Read-only; emits `0` events (`emittedEvents: []`).

## 11. Local RAG Projection (Rule 117 & Gate 13)
- Dedicated local mapper `revenue-report-mappers/admin-finance-revenue-report-rag.mapper.ts` renders `text/markdown; charset=utf-8`.

## 12. Error Taxonomy (Gate 7 `HttpStatus` Enums)
- `REV_REPORT.AUTH.UNAUTHENTICATED` (`401`), `REV_REPORT.RANGE.INVALID` (`400`), `REV_REPORT.BRANCH.NOT_FOUND` (`404`), `REV_REPORT.QUERY.FAILED` (`500`).

## 13. Timeouts & Resource Safety
- `SET/RESET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}` with `finally` release.

## 14. SLA Registry & Rate Limiting
- `GET /api/v1/admin/reports/revenue`: `TIER_3_COMPLEX_SYNC` (`500ms`), `AUTHENTICATED_READ`.
- `GET /api/v1/admin/reports/revenue/branch-references`: `TIER_2_STANDARD_CRUD` (`200ms`), `AUTHENTICATED_READ`.

## 15. Internationalization (EN/HI Parity)
- 1:1 key parity across `revenue-report-locales/{en,hi}/admin-finance-revenue-report-{messages,errors}.json`.

## 16. Core Contract Budget (Gate 10)
- `3 / 7` approved slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 17. Mock Scenario Catalog (Gate 9)
- 8 canonical states in `REVENUE_REPORT_MOCK_SCENARIOS`.

## 18. Security & Privacy Hygiene
- Zero raw SQL/stack leaks, `Cache-Control: no-store`, zero fake rows.

## 19. Frontend Contract Drift (`FCR-*`)
- `FCR-131`..`FCR-134` logged in `backend/FRONTEND_CHANGE_REQUIRED.md` (zero FE edits).

## 20. Verification Evidence (Disposable PostgreSQL + Static + Unit)
- `PROD_TS_COUNT=13`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`, `BAD_EXP_FILTER=0`
- `npm run type-check` -> exit `0`
- Scoped `eslint` -> exit `0`
- `npm run build` -> exit `0`
- `jest --runInBand src/backend-admin/admin-modules/admin-finance/finance-revenue-report/` -> `2/2` suites, `5/5` tests passed
- `npm run test:sql-parity` -> `102` migrations / `101` entity files / `97` tables PASSED
- `npm run test:encoding` -> `2529` files clean UTF-8 without BOM
- `npm run locales:merge` -> `126` EN + `126` HI locale files merged
- Disposable PostgreSQL (`pg-verify-revenue-report.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `GYMS=1`, `GROSS=200000`, `REF=20000`, `EXP=50000`, `PAY=30000`, `METHODS=UPI:120000,CASH:80000`, `PLANS=1`, `MONTHS=1`, `ATTEND_PCT=50`, `PG_VERIFY_REVENUE_REPORT_OK=true`, `CLEANED_DISPOSABLE_DBS=true`
- `FRONTEND_CLEAN=True`

## 21. Known Environment Limits
- Local Redis `6379` offline (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip host-deferred; zero Selenium/E2E/API testing per user rule.

## 22. Rollback & Ownership Safety
- Additive mount inside `AdminFinanceModule`; zero edits to base migrations or sibling modules.

- `2026-12-29` — Unit 23 parity audit: replaced raw numeric HTTP status codes in `mock-scenarios.ts` with `HttpStatus.*`; added `class-validator` DTO test covering `RevenueReportQueryDto` (`forbidNonWhitelisted`).
