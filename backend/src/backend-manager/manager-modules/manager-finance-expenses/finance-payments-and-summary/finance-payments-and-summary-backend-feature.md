---
role: manager
domain: manager-finance-expenses
submodule: finance-payments-and-summary
api_base: /api/v1/manager/finance
db_placement: TENANT_DB (read-only: payments, payment_refunds, expenses, members, member_subscriptions, membership_plans, tenant_settings)
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Finance Payments & Summary — Backend Feature Spec

## 1. Module Purpose
Read-only branch payments ledger, member payment history, Rule 118 net revenue summary, overdue defaulters list, and formula-safe CSV export (1:1 parity with `frontend_manager/manager_finance_expenses/finance_payments_and_summary`). Preserves legacy `POST /payments` failing closed with `409 CONTRACT_CONFLICT`.

## 2. Role Plane & Scope
Operational `MANAGER` role authenticated via JWT; strictly scoped to `(tenantContext.gymId, tenantContext.branchId)`.

## 3. Owned Entities & Tables
None (0 owned tables). Read-only same-DB queries across `payments`, `payment_refunds`, `expenses`, `members`, `member_subscriptions`, `membership_plans`, `tenant_settings`.

## 4. API Endpoints
`GET /payments`, `GET /payments/member/:memberId`, `GET /summary`, `GET /export`, and fail-closed `POST /payments` (`409 CONTRACT_CONFLICT`).

## 5. Request DTOs & Validation
`FinancePaymentsQueryDto`, `FinanceSummaryQueryDto`, `FinanceFormatQueryDto`, `FinanceExportQueryDto`, `CreateLegacyManagerPaymentDto`.

## 6. Response Envelopes
Standard `ApiSuccess<T>` / `ApiFailure`; list returns `{ payments, total }` + `meta: PaginationMeta`.

## 7. Security & Multi-Tenancy
Every SQL query binds `gym_id`, `branch_id`, and `deleted_at IS NULL` across joined tables.

## 8. Rule 118 Money & P&L Integrity
Settled payments (`PAID|COMPLETED|SETTLED`) minus processed refunds (`PROCESSED|DISBURSED`); expenses `status = 'APPROVED'` strictly; integer minor units everywhere (`taxableAmount = max(0, amount - gst)`).

## 9. Idempotency & Concurrency
Legacy `POST /payments` keeps `@Idempotent()` decorator while failing closed `409` pending owner resolution.

## 10. Transactions & Outbox
Read-only (no writes or outbox emissions).

## 11. Caching Strategy
No read cache on live financial aggregates (avoids stale revenue figures).

## 12. Background Jobs & Schedulers
None.

## 13. External Adapters & Circuit Breakers
None.

## 14. RAG Projection (`?format=rag`)
Supported on `GET /payments`, `GET /payments/member/:memberId`, and `GET /summary` with email/phone PII masked.

## 15. Localization (`en` / `hi`)
Co-located bundles in `finance-payments-and-summary-locales/{en,hi}/`.

## 16. Error Taxonomy
`FINANCE.AUTH.UNAUTHENTICATED` (401), `FINANCE.SUMMARY.INVALID_DATE_RANGE` (400), `FINANCE.EXPORT.PDF_UNAVAILABLE` (501), `FINANCE.PAYMENT.COLLECTION_CONTRACT_CONFLICT` (409), `FINANCE.QUERY.FAILED` (500).

## 17. Rule 75 File Ceilings & Exceptions
All source files verified against hard ceilings (`controller<=200`, `service<=300`, `repo<=200`, `dto<=150`, `module<=100`, `mapper<=120`).

## 18. Core Dependencies (`2/7`)
`TenantContextService`, `TenantDataSourceManagerService`.

## 19. Known Conflicts & Gaps
See `finance-payments-and-summary-backend-contract.md` §2 (`CONTRACT_CONFLICT` on `POST /payments`, `CONTRACT_MISSING` PDF renderer, `SOURCE_CONFLICT` method/status enums).

## 20. Test Strategy & Harness
Jest unit + contract specs covering 8-state catalog, RBAC, `@Idempotent`, Rule 118 math, overdue days, CSV formula-injection neutralization, PDF `501`, `CONTRACT_CONFLICT` `409`, DB failure bubbling, and RAG PII masking.

## 21. Standalone Compilation & Portability
`contracts/core-contracts.stub.ts` and `contracts/required-core-contracts.json` (`2/7`, zero sibling imports).

## 22. Change History
- Initial implementation as Unit 25/31 in `backend-manager` (completes `2/2` in `manager-finance-expenses`).
