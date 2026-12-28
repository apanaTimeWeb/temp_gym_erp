---
role: manager
domain: manager-finance-expenses
submodule: expense-register-and-reporting
api_base: /api/v1/manager/expenses
db_placement: TENANT_DB (rw: expenses [owned by admin-finance]; ro: tenant_settings)
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Expense Register & Reporting — Backend Feature Spec

## 1. Module Purpose
Owns branch expense listing, search/filtering, stats reporting, create, update (including mark-as-paid), and soft-delete workflows (1:1 parity with `frontend_manager/manager_finance_expenses/expense_register_and_reporting`).

## 2. Role Plane & Scope
Operational `MANAGER` role authenticated via JWT; strictly scoped to `(tenantContext.gymId, tenantContext.branchId)`.

## 3. Owned Entities & Tables
None (0 owned tables). Uses existing `TENANT_DB.expenses` singly owned by `admin-finance/finance-expenses`.

## 4. API Endpoints
`GET /api/v1/manager/expenses`, `GET /api/v1/manager/expenses/stats` (before `:id`), `GET /api/v1/manager/expenses/:id`, `POST /api/v1/manager/expenses`, `PATCH /api/v1/manager/expenses/:id`, `DELETE /api/v1/manager/expenses/:id`.

## 5. Request DTOs & Validation
`ExpenseListQueryDto` (limit up to `1000` for CSV export, empty/`All` status normalized), `ExpenseStatsQueryDto`, `ExpenseFormatQueryDto`, `CreateManagerExpenseDto`, `UpdateManagerExpenseDto` (`PartialType`).

## 6. Response Envelopes
Standard `ApiSuccess<T>` / `ApiFailure`; list returns `{ expenses, total, page, limit }` + `meta: PaginationMeta`.

## 7. Security & Multi-Tenancy
Every read, aggregate, update, and soft-delete binds `gym_id`, `branch_id`, and `deleted_at IS NULL`.

## 8. Money & Status Semantics (Rules 95, 109, 118)
Integer minor units (`amount_minor`, `tax_amount_minor`); `APPROVED <-> PAID`, `PENDING|DRAFT -> PENDING`; `paidAmount` counts `APPROVED` strictly; `thisMonthAmount` uses tenant IANA `business_timezone`.

## 9. Idempotency & Concurrency
All 3 mutations enforce UUIDv4 `Idempotency-Key` stored durably in `TENANT_DB.idempotency_keys`; `PATCH` acquires `FOR UPDATE` lock before update.

## 10. Transactions & Outbox
`UnitOfWorkService.execute()` commits expense write + `events_outbox` + redacted `audit_logs` atomically (`EXPENSES.EXPENSE.{CREATED,UPDATED,DELETED}`).

## 11. Caching Strategy
No read cache on mutable register/stats to prevent stale financial totals.

## 12. Background Jobs & Schedulers
None.

## 13. External Adapters & Circuit Breakers
None.

## 14. RAG Projection (`?format=rag`)
Supported on all 3 GET endpoints (`list`, `stats`, `detail`).

## 15. Localization (`en` / `hi`)
Co-located bundles in `expense-register-and-reporting-locales/{en,hi}/`.

## 16. Error Taxonomy
`EXPENSES.AUTH.UNAUTHENTICATED` (401), `EXPENSES.EXPENSE.NOT_FOUND` (404), `EXPENSES.EXPENSE.DUPLICATE_REFERENCE` (409), `EXPENSES.EXPENSE.INVALID_DATE_RANGE` (400), `EXPENSES.EXPENSE.INVALID_PAYMENT_MODE` (400), `EXPENSES.EXPENSE.INVALID_RECEIPT_URL` (400), `EXPENSES.EXPENSE.EMPTY_UPDATE` (400), `EXPENSES.EXPENSE.VALIDATION_FAILED` (400), `EXPENSES.QUERY.FAILED` (500).

## 17. Rule 75 File Ceilings & Exceptions
All source files verified against ceilings (`controller<=200`, `service<=300`, `repo<=200`, `dto<=150`, `module<=100`, `mapper<=120`).

## 18. Core Dependencies (`4/7`)
`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`.

## 19. Known Conflicts & Gaps
See `expense-register-and-reporting-backend-contract.md` §4 (`status`, `paymentMode`, `notes`/`receiptUrl` length, `isRecurring`, FE `PATCH` body `id` spread).

## 20. Test Strategy & Harness
Jest unit + contract specs covering 8-state catalog, RBAC, `@Idempotent`, integer minor units, enum bridges, PG `23505` mapping, URL safety, inverted range, DB failure bubbling, and RAG output.

## 21. Standalone Compilation & Portability
`contracts/core-contracts.stub.ts` and `contracts/required-core-contracts.json` (`4/7`, zero sibling imports).

## 22. Change History
- Initial implementation as Unit 24/31 in `backend-manager` (1:1 from `frontend_manager/manager_finance_expenses/expense_register_and_reporting`).
