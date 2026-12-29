---
module_id: admin-finance/finance-payroll-report
role: admin
domain: admin-finance
status: verified_offline_and_pg
db_ownership: consumer_read_only_tenant
migrations_added: 0
external_dependency_budget: 7
external_dependencies_used: 3
emitted_events: []
routes:
  - GET /api/v1/admin/reports/payroll
  - GET /api/v1/admin/reports/payroll/branch-references
mock_scenarios_count: 8
last_updated: 2026-12-29
---

# `admin-finance/finance-payroll-report` — Backend Feature Spec

## 1. Purpose & Ownership
Read-only branch-wise payroll summary report and local branch lookup references (`9/13` in `admin-finance`). Zero sibling module coupling.

## 2. Database Placement (`TENANT_DB` Read-Only)
Reads from `branches`, `tenant_settings`, `staff`, `payrolls`, `salary_advances`. Zero writes, `0` migrations added.

## 3. Exact Routes & Verbs
| Method | Path | Controller | Status | Idempotent |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/admin/reports/payroll` | `AdminFinancePayrollReportQueryController.fetchPayrollReport` | `HttpStatus.OK` | N/A |
| `GET` | `/api/v1/admin/reports/payroll/branch-references` | `AdminFinancePayrollReportQueryController.listBranchReferences` | `HttpStatus.OK` | N/A |

## 4. Auth, RBAC & Tenant Isolation
- `@Roles(UserRole.ADMIN)` + explicit `PayrollReportUnauthenticatedException` (`401`).
- Every SQL subquery scopes by `gym_id = $1::uuid` and optional verified `branch_id` (`404` when absent).

## 5. Request Validation (DTO)
- `PayrollReportQueryDto`: required `from`, `to` (`YYYY-MM-DD`, max `366d`), optional UUIDv4 `branchId`, optional `format` (`json|rag`).

## 6. Business Rules & Domain Helpers
- `validatePayrollDateRange`: rejects malformed dates, `from > to`, or span `> 366` days (`400`).
- Maps `from`/`to` into `YYYY-MM` bounds for `payrolls.period_month`.

## 7. Data Provenance & Rule 109 Precision
- `totalStaff`: active `staff` (`status = 'ACTIVE'`).
- `totalPayrollMinor` / `paidMinor` / `pendingMinor`: summed directly from `payrolls`.
- `advancesMinor`: summed from `salary_advances` with `status IN ('APPROVED', 'DISBURSED')` only (excludes `PENDING`, `REJECTED`, `RECOVERED`).
- Emits `BIGINT` `*Minor` strings + ISO-4217 `currency` + safe integer FE mirrors.

## 8. Caching Strategy (Rule 106)
- Redis key `admin_payroll_report:{gymId}:{branchId|ALL}:{from}:{to}`, TTL `45s`, safely unwrapping `CacheLookupResult<T>`.

## 9. Idempotency & Concurrency
- Read-only `GET` routes; `idempotencyRequired: false` (Rule 103).

## 10. Outbox Events & Audit Logs
- Read-only; emits `0` events (`emittedEvents: []`).

## 11. Local RAG Projection (Rule 117 & Gate 13)
- Dedicated local mapper `payroll-report-mappers/admin-finance-payroll-report-rag.mapper.ts` renders `text/markdown; charset=utf-8`.

## 12. Error Taxonomy (Gate 7 `HttpStatus` Enums)
- `PAYROLL_REPORT.AUTH.UNAUTHENTICATED` (`401`), `PAYROLL_REPORT.RANGE.INVALID` (`400`), `PAYROLL_REPORT.BRANCH.NOT_FOUND` (`404`), `PAYROLL_REPORT.QUERY.FAILED` (`500`).

## 13. Timeouts & Resource Safety
- Every `QueryRunner` enforces `SET/RESET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}` and releases in `finally`.

## 14. SLA Registry & Rate Limiting
- `GET /api/v1/admin/reports/payroll`: `TIER_3_COMPLEX_SYNC` (`500ms`), `AUTHENTICATED_READ`.
- `GET /api/v1/admin/reports/payroll/branch-references`: `TIER_2_STANDARD_CRUD` (`200ms`), `AUTHENTICATED_READ`.

## 15. Internationalization (EN/HI Parity)
- 1:1 key parity across `payroll-report-locales/{en,hi}/admin-finance-payroll-report-{messages,errors}.json`.

## 16. Core Contract Budget (Gate 10)
- `3 / 7` approved slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 17. Mock Scenario Catalog (Gate 9)
- 8 canonical states in `PAYROLL_REPORT_MOCK_SCENARIOS`.

## 18. Security & Privacy Hygiene
- Zero raw SQL/stack leaks, `Cache-Control: no-store`, zero fake rows.

## 19. Frontend Contract Drift (`FCR-*`)
- `FCR-120`..`FCR-123` logged in `backend/FRONTEND_CHANGE_REQUIRED.md` (zero FE edits).

## 20. Verification Evidence (Disposable PostgreSQL + Static + Unit)
- `PROD_TS_COUNT=12`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`
- `npm run type-check` -> exit `0` (fixed `EndpointSlaTier.TIER_1_FAST_READ` -> `TIER_2_STANDARD_CRUD`)
- Scoped `eslint` -> exit `0`
- `npm run build` -> exit `0`
- `jest --runInBand src/backend-admin/admin-modules/admin-finance/finance-payroll-report/` -> `2/2` suites, `5/5` tests passed
- `npm run test:sql-parity` -> `102` migrations / `101` entity files / `97` tables PASSED
- `npm run test:encoding` -> `2447` files clean UTF-8 without BOM
- `npm run locales:merge` -> `120` EN + `120` HI locale files merged
- Disposable PostgreSQL (`pg-verify-payroll-report.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `BR_OK=true`, `BR_OTHER=false`, `REFS=1`, `ROWS=1`, `STAFF=1`, `TOT=50000`, `PAID=30000`, `PEND=20000`, `ADV=15000`, `PG_VERIFY_PAYROLL_REPORT_OK=true`, `CLEANED_DISPOSABLE_DBS=true`
- `FRONTEND_CLEAN=True`

## 21. Known Environment Limits
- Local Redis `6379` offline (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip host-deferred; zero Selenium/E2E/API testing per user rule.

## 22. Rollback & Ownership Safety
- Additive mount inside `AdminFinanceModule`; zero edits to base migrations or sibling modules.
- `2026-12-29` — Unit 20 parity audit: replaced raw numeric HTTP status codes in `mock-scenarios.ts` with `HttpStatus.*`; added `class-validator` DTO test covering `PayrollReportQueryDto` (`forbidNonWhitelisted`).
