---
feature: "finance-summary"
owner_role: "admin"
owner_domain: "admin-finance"
module_version: 1
api_version: "v1"
route_count: 1
read_only: true
core_infra_slots: "3/7"
emitted_events: []
consumed_events: []
owned_tables: []
last_verified_date: "2026-12-29"
documentation_status: "current"
---

# Admin Finance Summary — Backend Feature Specification

## 1. Scope and Non-Scope
Owns strictly `GET /api/v1/admin/finance/summary` under `AdminFinanceModule` (`13/13` domain leaf). Out of scope: payments list/detail (`finance-payments`), expenses list (`finance-expenses`), pending dues (`sales-pending-payments`), binary exports (`data-export-requests`).

## 2. Owned Endpoint Inventory
- `GET /api/v1/admin/finance/summary` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`, `?branchId&range&startDate&endDate&format=json|rag`).

## 3. Navigation & Ownership Mapping
1:1 autonomous backend counterpart for `frontend/src/app/frontend_admin/admin_finance/finance_summary`.

## 4. API Request & Response Contract
See `finance-summary-backend-contract.md`. Preserves `totalRevenue`, `monthlyRevenue`, `pendingAmount`, `totalPayments`, `totalExpenses`, `netProfit`, `revenueByMethod` (`UPI`, `Cash`, `Card`, `NetBanking` mapped strictly from `BANK_TRANSFER`), `monthlyData`, plus Rule 109/118 additions: `currency`, `*Minor`, `approvedExpensesMinor`, `totalPayrollMinor`, `periodExpensesMinor`, `periodPayrollMinor`, `periodNetProfitMinor`, `otherMethodsMinor`, and full 6-enum `revenueByMethodBreakdown`.

## 5. Authentication & Authorization
`@Roles(UserRole.ADMIN)` + explicit actor check throwing `FinanceSummaryUnauthenticatedException` (`401`).

## 6. Multi-Tenancy & Branch Isolation
Reads `TenantContextService.getGymId()` only. `branchId='all'` or omitted queries all gym branches; UUID `branchId` checks `branches` ownership (`404 FIN_SUMMARY.BRANCH.NOT_FOUND` on foreign/missing branch).

## 7. Database Ownership & Read-Only Tables
Zero owned migrations/entities. Reads `TENANT_DB.{tenant_settings,branches,payments,payment_refunds,expenses,payrolls}`.

## 8. Rule 118 Financial Accuracy & P&L Parity
- Gross revenue: `payments.status IN ('PAID', 'COMPLETED', 'SETTLED')`.
- Refunds deducted: `payment_refunds.status IN ('PROCESSED', 'DISBURSED')`.
- Expenses: **`expenses.status = 'APPROVED'`** ONLY + `payrolls.paid_minor`.
- Payment methods: `GROUP BY p."method"` keeping all 6 enum values (`CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE`, `ONLINE_GATEWAY`) separate. `CHEQUE` + `ONLINE_GATEWAY` are surfaced in `revenueByMethodBreakdown` and `otherMethodsMinor`, never lumped into `NetBanking`.
- Reconciliations: `netProfitMinor = totalRevenueMinor - totalExpensesMinor`; `periodNetProfitMinor = monthlyRevenueMinor - periodExpensesMinor`.

## 9. Timezone & Date Range Boundaries
Reads `tenant_settings.business_timezone` (fallback `Asia/Kolkata`). Supports `this_month`, `last_month`, `last_3_months`, `last_6_months`, `this_year`, `monthly`, `yearly`, and `custom` (`startDate <= endDate`, `<=366d`).

## 10. Caching Strategy
Redis versioned cache (`admin_finance_summary`, `TTL=45s`), scoped by `gymId`, `branchId|ALL`, `range`, `periodStart|ALL`, `periodEnd|ALL`. Unwraps `CacheLookupResult` (`status === 'HIT'`).

## 11. RAG Projection
Local `summary-mappers/admin-finance-summary-rag.mapper.ts` renders token-optimized Markdown with `Content-Type: text/markdown; charset=utf-8` when `?format=rag`.

## 12. Validation & Error Codes
`FinanceSummaryQueryDto` (`class-validator` + `class-transformer`). Stable codes: `FIN_SUMMARY.AUTH.UNAUTHENTICATED` (`401`), `FIN_SUMMARY.RANGE.INVALID` (`400`), `FIN_SUMMARY.BRANCH.NOT_FOUND` (`404`), `FIN_SUMMARY.QUERY.FAILED` (`500`). Zero raw SQL/stack leaks.

## 13. Security & PII Rules
No member email/phone/PII fields returned. Parameterized SQL only. `SET/RESET statement_timeout` enforced with `finally` QueryRunner release.

## 14. SLA Registry Entry
Registered in `backend/src/core/config/endpoint-sla.registry.ts` as `TIER_3_COMPLEX_SYNC` (`500ms`, `idempotencyRequired: false`).

## 15. Concurrency & Idempotency
Read-only `GET` endpoint; Rule 103 forbids requiring `Idempotency-Key`.

## 16. Events & Outbox
Zero mutations, zero emitted/consumed events (`emittedEvents: []`).

## 17. Internationalization (EN/HI)
1:1 nested EN/HI locale parity in `summary-locales/{en,hi}/admin-finance-summary-{messages,errors}.json`.

## 18. Repository Split (Rule 7)
Concern-split into `admin-finance-summary-read.repository.ts` (timezone, branch check, headline totals) and `admin-finance-summary-breakdown.repository.ts` (per-method breakdown, time series).

## 19. Core Dependency Budget
Uses `3/7` approved core slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 20. Verification Evidence
- `PROD_TS_COUNT=13`, `HYGIENE_SIBLING=0` (1 comment match at `finance-summary.module.ts:1` confirmed false positive), `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`, `BAD_EXP_FILTER=0`, `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `10/10` tests), `sp=0` (`102/101/97`), `en=0` (`2557` UTF-8 files), `lm=0` (`128/128` EN/HI locales).
- Disposable PG (`pg=0`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `OWN_BR=true`, `FOR_BR=false`, `TOTAL_REV=180000`, `PERIOD_REV=180000`, `PENDING=25000`, `PAY_CNT=6`, `EXP=50000`, `PAYROLL=30000`, `TOT_EXP=80000`, `NET=100000`, `OTHER_METH=15000`, `METHODS=6`, `MONTHS=1`, `YEARS=1`, `PG_VERIFY_FINANCE_SUMMARY_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- Local Redis `6379` unavailable (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip deferred (zero Selenium/E2E/API testing per user instruction).

## 21. Known Frontend Contract Deltas
Logged as `FCR-135`..`FCR-138` in `backend/FRONTEND_CHANGE_REQUIRED.md`.

## 22. Rollback & Maintenance
Revert `finance-summary/` folder, `AdminFinanceModule` mount, and `endpoint-sla.registry.ts` entry; no DB schema rollback required (`0` owned migrations).

- `2026-12-29` — Unit 27 parity audit: added `class-validator` DTO test covering `FinanceSummaryQueryDto` (`branchId`, `range`, `startDate`, `format`, `forbidNonWhitelisted`).
