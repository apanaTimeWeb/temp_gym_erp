# Contract — `manager-finance-expenses/expense-register-and-reporting`

## 1. HTTP Endpoints (1:1 Frontend Parity)
| Method | Path | Auth & Guard | Idempotency | Response `data` |
|---|---|---|---|---|
| `GET` | `/api/v1/manager/expenses` | JWT + `@Roles(UserRole.MANAGER)` | None | `{ expenses, total, page, limit }` + `meta: PaginationMeta` (`?format=rag`) |
| `GET` | `/api/v1/manager/expenses/stats` | JWT + `@Roles(UserRole.MANAGER)` | None | `{ totalAmount, paidAmount, pendingAmount, thisMonthAmount }` (`?format=rag`) |
| `GET` | `/api/v1/manager/expenses/:id` | JWT + `@Roles(UserRole.MANAGER)` | None | `Expense` (`?format=rag`) |
| `POST` | `/api/v1/manager/expenses` | JWT + `@Roles(UserRole.MANAGER)` | `Idempotency-Key: UUIDv4` | `Expense` (`201 Created`) |
| `PATCH` | `/api/v1/manager/expenses/:id` | JWT + `@Roles(UserRole.MANAGER)` | `Idempotency-Key: UUIDv4` | `Expense` (`200 OK`) |
| `DELETE` | `/api/v1/manager/expenses/:id` | JWT + `@Roles(UserRole.MANAGER)` | `Idempotency-Key: UUIDv4` | `{ id }` (`200 OK`) |

## 2. Owned / Referenced Tables (`TENANT_DB`)
- **Zero owned tables.** `TENANT_DB.expenses` remains singly owned by `admin-finance/finance-expenses` (`1766479020000` + `1766481480000`).
- Read-only `tenant_settings.business_timezone` lookup for tenant-TZ date/month boundaries.

## 3. Outbox Events (`EVENT_REGISTRY.MANAGER`)
- `EXPENSES.EXPENSE.CREATED`
- `EXPENSES.EXPENSE.UPDATED`
- `EXPENSES.EXPENSE.DELETED`

## 4. Documented Conflicts & Drifts
- `SOURCE_CONFLICT` (`status`): DB `expenses_status_enum` = `DRAFT|PENDING|APPROVED|REJECTED`; FE = `PAID|PENDING`. Backend maps `APPROVED <-> PAID`, `PENDING|DRAFT -> PENDING`, excludes `REJECTED` from manager register & stats so `paidAmount` strictly equals `APPROVED` (Rule 118).
- `SOURCE_CONFLICT` (`paymentMode`): DB `CHK_expenses_pay_mode` lacks `'OTHER'` -> `'Other'` rejected with `400 EXPENSES.EXPENSE.INVALID_PAYMENT_MODE`; `'NetBanking' <-> 'ONLINE_GATEWAY'`.
- `SOURCE_CONFLICT` (`notes`/`receiptUrl`): DB column limits are `varchar(500)` vs FE `notes` `1000` and `receiptUrl` `512` (BE enforces `500`).
- `CONTRACT_MISSING` (`isRecurring`/`recurringFrequency`): Columns absent in `TENANT_DB.expenses` -> returns honest `isRecurring: false` and omits `recurringFrequency`.
- `FRONTEND_CHANGE_REQUIRED`: FE `useSaveExpenseMutation` spreads `id` into `PATCH` request body (rejected by `forbidNonWhitelisted`).
