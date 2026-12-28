# AI Repair Scope — `finance-payments-and-summary`

## Editable Scope
- `backend/src/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/**`

## Authorized Host Wiring Only
- `backend/src/backend-manager/manager-modules/manager-finance-expenses/manager-finance-expenses.module.ts`
- `backend/src/backend-manager/manager-modules/manager-finance-expenses/manager-finance-expenses-dependencies.md`

## Read-Only References
- `frontend/src/app/frontend_manager/manager_finance_expenses/finance_payments_and_summary/**`
- `backend/src/backend-admin/admin-modules/admin-finance/finance-payments/**` (`payments`, `payment_refunds` single owner)
- `backend/src/backend-admin/admin-modules/admin-finance/finance-expenses/**` (`expenses` single owner)
- `backend/src/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/**` (`member_subscriptions`)

## Forbidden Edits
- Zero frontend modifications.
- Zero sibling imports or duplicate DDL/entities.
- Zero payment/refund writes until `CONTRACT_CONFLICT` between FE `features.md` and `forbidden.md` is resolved by product/domain owner.

## Core Contract Budget
- `2/7` slots (`TenantContextService`, `TenantDataSourceManagerService`).
