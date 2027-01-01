---
module_id: admin-finance/finance-profit-and-loss-report
role: admin
domain: admin-finance
status: verified_offline_and_pg
db_ownership: consumer_read_only_tenant
migrations_added: 0
external_dependency_budget: 7
external_dependencies_used: 3
emitted_events: []
routes:
  - GET /api/v1/admin/reports/pnl
  - GET /api/v1/admin/reports/pnl/branch-references
mock_scenarios_count: 8
last_updated: 2026-12-29
---

# `admin-finance/finance-profit-and-loss-report` — Backend Feature Spec

## 1. Purpose & Ownership
Read-only Profit & Loss report statement with KPI rollups and local branch filter references (`11/13` in `admin-finance`). Zero sibling module coupling.

## 2. Database Placement (`TENANT_DB` Read-Only)
Reads from `branches`, `tenant_settings`, `payments`, `payment_refunds`, `member_subscriptions`, `store_orders`, `payrolls`, `expenses`. Zero writes, `0` migrations added.

## 3. Exact Routes & Verbs
| Method | Path | Controller | Status | Idempotent |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/admin/reports/pnl` | `AdminFinanceProfitAndLossReportQueryController.fetchPnLReport` | `HttpStatus.OK` | N/A |
| `GET` | `/api/v1/admin/reports/pnl/branch-references` | `AdminFinanceProfitAndLossReportQueryController.listBranchReferences` | `HttpStatus.OK` | N/A |

## 4. Auth, RBAC & Tenant Isolation
- `@Roles(UserRole.ADMIN)` + explicit `PnLReportUnauthenticatedException` (`401`).
- Every SQL query scopes by `gym_id = $1::uuid` and optional verified `branch_id` (`404` when absent).

## 5. Request Validation (DTO)
- `PnLReportQueryDto`: required `from`, `to` (`YYYY-MM-DD`, max `366d`), optional UUIDv4 `branchId`, optional `format` (`json|rag`).

## 6. Business Rules & Domain Helpers
- `validatePnLDateRange`: rejects invalid dates, `from > to`, or span `> 366` days (`400`).
- `computeProfitMargin`: clamped `[-100, 100]` rounded to 1 decimal.

## 7. Rule 118 P&L Parity & Minor Units (Rule 109)
- **Recognized Revenue:** `payments.status IN ('PAID','COMPLETED','SETTLED')` minus `payment_refunds.status IN ('PROCESSED','DISBURSED')`.
- **Operational Cost:** `expenses.status = 'APPROVED'` **ONLY** (never `status <> 'REJECTED'`).
- **Staff Cost:** `payrolls.paid_minor` within `period_month` bounds.
- Emits `BIGINT` `*Minor` strings + ISO-4217 `currency` + safe integer mirrors.

## 8. Caching Strategy (Rule 106)
- Redis key `admin_pnl_report:{gymId}:{branchId|ALL}:{from}:{to}`, TTL `45s`, safely unwrapping `CacheLookupResult<T>`.

## 9. Idempotency & Concurrency
- Read-only `GET` routes; `idempotencyRequired: false` (Rule 103).

## 10. Outbox Events & Audit Logs
- Read-only; emits `0` events (`emittedEvents: []`).

## 11. Local RAG Projection (Rule 117 & Gate 13)
- Dedicated local mapper `profit-and-loss-report-mappers/admin-finance-profit-and-loss-report-rag.mapper.ts` renders `text/markdown; charset=utf-8`.

## 12. Error Taxonomy (Gate 7 `HttpStatus` Enums)
- `PNL_REPORT.AUTH.UNAUTHENTICATED` (`401`), `PNL_REPORT.RANGE.INVALID` (`400`), `PNL_REPORT.BRANCH.NOT_FOUND` (`404`), `PNL_REPORT.QUERY.FAILED` (`500`).

## 13. Timeouts & Resource Safety
- `SET/RESET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}` with `finally` release.

## 14. SLA Registry & Rate Limiting
- `GET /api/v1/admin/reports/pnl`: `TIER_3_COMPLEX_SYNC` (`500ms`), `AUTHENTICATED_READ`.
- `GET /api/v1/admin/reports/pnl/branch-references`: `TIER_2_STANDARD_CRUD` (`200ms`), `AUTHENTICATED_READ`.

## 15. Internationalization (EN/HI Parity)
- 1:1 key parity across `profit-and-loss-report-locales/{en,hi}/admin-finance-profit-and-loss-report-{messages,errors}.json`.

## 16. Core Contract Budget (Gate 10)
- `3 / 7` approved slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 17. Mock Scenario Catalog (Gate 9)
- 8 canonical states in `PNL_REPORT_MOCK_SCENARIOS`.

## 18. Security & Privacy Hygiene
- Zero raw SQL/stack leaks, `Cache-Control: no-store`, zero fake rows.

## 19. Frontend Contract Drift (`FCR-*`)
- `FCR-127`..`FCR-130` logged in `backend/FRONTEND_CHANGE_REQUIRED.md` (zero FE edits).

## 20. Verification Evidence (Disposable PostgreSQL + Static + Unit)
- `PROD_TS_COUNT=12`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`, `BAD_EXP_FILTER=0`
- `npm run type-check` -> exit `0`
- Scoped `eslint` -> exit `0`
- `npm run build` -> exit `0`
- `jest --runInBand src/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/` -> `2/2` suites, `5/5` tests passed
- `npm run test:sql-parity` -> `102` migrations / `101` entity files / `97` tables PASSED
- `npm run test:encoding` -> `2501` files clean UTF-8 without BOM
- `npm run locales:merge` -> `124` EN + `124` HI locale files merged
- Disposable PostgreSQL (`pg-verify-pnl-report.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `BR_OK=true`, `BR_OTHER=false`, `REFS=1`, `ROWS=1`, `GROSS=200000`, `REF=20000`, `MEM=120000`, `STORE=60000`, `STAFF=40000`, `OPS=50000`, `PG_VERIFY_PNL_REPORT_OK=true`, `CLEANED_DISPOSABLE_DBS=true`
- `FRONTEND_CLEAN=True`

## 21. Known Environment Limits
- Local Redis `6379` offline (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip host-deferred; zero Selenium/E2E/API testing per user rule.

## 22. Rollback & Ownership Safety
- Additive mount inside `AdminFinanceModule`; zero edits to base migrations or sibling modules.

- `2026-12-29` — Unit 22 parity audit: replaced raw numeric HTTP status codes in `mock-scenarios.ts` with `HttpStatus.*`; added `class-validator` DTO test covering `PnLReportQueryDto` (`forbidNonWhitelisted`).
