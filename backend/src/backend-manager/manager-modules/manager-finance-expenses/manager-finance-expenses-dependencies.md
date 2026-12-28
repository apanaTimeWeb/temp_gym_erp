# Domain Dependencies — `manager-finance-expenses`

## Consumed Host Infrastructure (`<=7` budget per submodule)
- `expense-register-and-reporting` (`4/7`): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`
- `finance-payments-and-summary` (`2/7`): `TenantContextService`, `TenantDataSourceManagerService`

## Same-DB Table References (`TENANT_DB`)
- `expenses` (`expense-register-and-reporting` — singly owned by `admin-finance/finance-expenses`, Rule 39A; zero duplicate DDL)
- `payments`, `payment_refunds`, `expenses`, `members`, `member_subscriptions`, `membership_plans`, `tenant_settings` (`finance-payments-and-summary` — read-only)
- `tenant_settings` (`expense-register-and-reporting` — read-only `business_timezone` lookup)
- `events_outbox`, `audit_logs`, `idempotency_keys` (core transactional infrastructure)

## Emitted Outbox Events
- `EXPENSES.EXPENSE.CREATED` (`expense-register-and-reporting`)
- `EXPENSES.EXPENSE.UPDATED` (`expense-register-and-reporting`)
- `EXPENSES.EXPENSE.DELETED` (`expense-register-and-reporting`)

## Sibling Module Imports
- None (`0`).
