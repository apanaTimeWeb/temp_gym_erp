---
module_id: admin-finance/finance-branch-profit-and-loss
role: admin
domain: admin-finance
status: verified_offline_and_pg
db_ownership: consumer_read_only_tenant
migrations_added: 0
external_dependency_budget: 7
external_dependencies_used: 3
emitted_events: []
routes:
  - GET /api/v1/admin/finance/branch-pnl
mock_scenarios_count: 8
last_updated: 2026-12-29
---

# `admin-finance/finance-branch-profit-and-loss` — Backend Feature Spec

## 1. Purpose & Ownership
Read-only per-branch Profit & Loss analytics with real revenue and expense breakdowns under Rule 118 P&L parity. Zero sibling module coupling.

## 2. Database Placement (`TENANT_DB` Read-Only)
Reads from `branches`, `tenant_settings`, `payments`, `payment_refunds`, `expenses`, `member_subscriptions`, `pt_assignments`, `store_orders`. Zero writes, `0` migrations added.

## 3. Exact Route & Verb
| Method | Path | Controller | Status | Idempotent |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/admin/finance/branch-pnl` | `AdminFinanceBranchProfitAndLossQueryController.fetchBranchPnl` | `HttpStatus.OK` | N/A (read-only) |

## 4. Auth, RBAC & Tenant Isolation
- Global `JwtAuthGuard` + `@Roles(UserRole.ADMIN)` + explicit `BranchPnlUnauthenticatedException` (`401`).
- Every SQL subquery scopes by `gym_id = $1::uuid` and `branch_id = b."id"`.

## 5. Request Validation (DTO)
- `BranchPnlQueryDto`: `period` (`THIS_MONTH|LAST_MONTH|Q1|Q2|Q3|Q4|THIS_YEAR`), `status` (`ALL|PROFITABLE|BREAKEVEN|LOSS`), `sortKey` (`branchName|revenue|expenses|netProfit|marginPct`), `sortDir` (`asc|desc`), `format` (`json|rag`).

## 6. Business Rules & Domain Helpers
- `resolveBranchPnlWindow`: calendar bounds in tenant `business_timezone` + equal-span prior comparison window.
- `computeMarginPct`: clamped `[-100, 100]`; `revenue <= 0` returns `-100` if `expenses > 0`, else `0`.
- `classifyPnlStatus`: `PROFITABLE | BREAKEVEN | LOSS`.
- `momDelta`: `currentMarginPct - prevMarginPct` (1 decimal).

## 7. Rule 118 P&L Parity & Breakdown Provenance
- **Net Revenue (`revenueMinor`):** `payments.status IN ('PAID','COMPLETED','SETTLED')` minus `payment_refunds.status IN ('PROCESSED','DISBURSED')`.
- **Revenue Breakdown:** `memberships` (`member_subscriptions.paid_minor`), `ptSessions` (`pt_assignments.price_minor`), `products` (`store_orders.total_minor` where `status = 'PAID'`), `other` (`max(0, netRevenue - sum)`).
- **Expenses (`expensesMinor`):** `expenses.status = 'APPROVED'` **ONLY** (never `status <> 'REJECTED'`).
- **Expense Breakdown:** `expenses.category` keyword bucketing (`RENT`, `SALAR/PAYROLL`, `UTIL/ELECTRIC/WATER/INTERNET`, `MAINT/REPAIR/EQUIP`, `MARKET/PROMO/ADVERT`) restricted to `APPROVED` rows.
- **Minor Units (Rule 109):** Emits `*Minor` `BIGINT` strings + ISO-4217 `currency` + safe integer mirrors.

## 8. Caching Strategy (Rule 106)
- Redis key `admin_branch_pnl:{gymId}:period:{period}`, TTL `45s`, safely unwrapping `CacheLookupResult<T>`. Filtering and sorting apply post-cache so all filter combinations reuse the same entry.

## 9. Idempotency & Concurrency
- Read-only `GET`; `idempotencyRequired: false` (Rule 103).

## 10. Outbox Events & Audit Logs
- Read-only module; emits `0` events (`emittedEvents: []`).

## 11. Local RAG Projection (Rule 117 & Gate 13)
- Dedicated local mapper `branch-profit-and-loss-mappers/admin-finance-branch-profit-and-loss-rag.mapper.ts` renders `text/markdown; charset=utf-8` on `?format=rag`.

## 12. Error Taxonomy (Gate 7 `HttpStatus` Enums)
- `BRANCH_PNL.AUTH.UNAUTHENTICATED` (`401`), `BRANCH_PNL.QUERY.FAILED` (`500`).

## 13. Timeouts & Resource Safety
- Every `QueryRunner` enforces `SET/RESET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}` and releases in `finally`.

## 14. SLA Registry & Rate Limiting
- `GET /api/v1/admin/finance/branch-pnl`: `TIER_3_COMPLEX_SYNC` (`500ms`), `AUTHENTICATED_READ`, `idempotencyRequired: false`.

## 15. Internationalization (EN/HI Parity)
- 1:1 key parity across `branch-profit-and-loss-locales/{en,hi}/admin-finance-branch-profit-and-loss-{messages,errors}.json`.

## 16. Core Contract Budget (Gate 10)
- `3 / 7` approved slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 17. Mock Scenario Catalog (Gate 9)
- 8 canonical states in `BRANCH_PNL_MOCK_SCENARIOS`.

## 18. Security & Privacy Hygiene
- Zero raw SQL/stack leaks, `Cache-Control: no-store`, zero fake multipliers.

## 19. Frontend Contract Drift (`FCR-*`)
- `FCR-117`..`FCR-119` logged in `backend/FRONTEND_CHANGE_REQUIRED.md` (zero FE edits).

## 20. Verification Evidence (Disposable PostgreSQL + Static + Unit)
- `2026-12-29` Unit 15 parity pass: replaced raw HTTP status literals in `admin-finance-branch-profit-and-loss-mock-scenarios.ts` with `HttpStatus.*` and added `class-validator` DTO validation test to `admin-finance-branch-profit-and-loss.service.spec.ts`.
- `npm run type-check` -> exit `0`
- Scoped `eslint` -> exit `0`
- `npm run build` -> exit `0`
- `jest --runInBand src/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/` -> `2/2` suites, `6/6` tests passed
- `npm run test:sql-parity` -> `125` migrations / `106` entity files / `102` tables PASSED
- `npm run test:encoding` -> `4471` files clean UTF-8 without BOM
- `npm run locales:merge` -> `244` EN + `244` HI locale files merged
- Disposable PostgreSQL (`smart_gym_tenant_audit_disposable`, `BEGIN ... ROLLBACK`, IST month window): `rowCount=2`, `crossTenantLeaked=false`, `currency=INR`, `grossRevenueMinor=100000`, `refundsMinor=10000`, `netRevenueMinor=90000`, `expensesMinor=50000` (`PENDING`/`REJECTED` excluded), `netProfitMinor=40000`, `membershipMinor=50000`, `ptMinor=15000`, `productsMinor=8000`, `rentMinor=25000`, `salariesMinor=15000`, `utilitiesMinor=3000`, `maintenanceMinor=2000`, `marketingMinor=5000`

## 21. Known Environment Limits
- Local Redis `6379` offline (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip host-deferred; zero Selenium/E2E/API testing per user rule.

## 22. Rollback & Ownership Safety
- Additive mount inside `AdminFinanceModule`; zero edits to base migrations or sibling modules.
