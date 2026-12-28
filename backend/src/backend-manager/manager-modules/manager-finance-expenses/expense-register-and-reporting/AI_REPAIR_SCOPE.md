# AI Repair Scope — `expense-register-and-reporting`

## Editable Scope
- `backend/src/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/**`

## Authorized Host Wiring Only
- `backend/src/backend-manager/manager-modules/manager-finance-expenses/manager-finance-expenses.module.ts`
- `backend/src/backend-manager/manager-modules/manager-finance-expenses/manager-finance-expenses-dependencies.md`
- `backend/src/backend-manager/backend-manager.module.ts`
- `backend/src/core/event-registry.constants.ts`

## Read-Only References
- `frontend/src/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/**`
- `backend/src/backend-admin/admin-modules/admin-finance/finance-expenses/**` (`TENANT_DB.expenses` single owner)

## Forbidden Edits
- Zero frontend modifications.
- Zero sibling imports or duplicate DDL/entities for `expenses`.
- Zero unauthorized `npm install` or production DB operations.

## Core Contract Budget
- `4/7` slots (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`).
