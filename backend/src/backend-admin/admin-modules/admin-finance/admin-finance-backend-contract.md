# Domain: `admin-finance` — Backend Contract Index

## Mounted Routes (`finance-staff-ledger-management`)
- `GET /api/v1/admin/hr/summary`
- `GET /api/v1/admin/hr/staff/:id/ledger`

## Mounted Routes (`finance-payments`)
- `GET /api/v1/admin/finance/payments/fetchPayments`
- `GET /api/v1/admin/finance/payments/member/:memberId`
- `GET /api/v1/admin/finance/payments`

## Mounted Routes (`finance-expenses`)
- `GET /api/v1/admin/finance/expenses/fetchExpenses`
- `GET /api/v1/admin/finance/expenses`

## Mounted Routes (`finance-payouts-management`)
- `GET /api/v1/admin/payouts`
- `GET /api/v1/admin/payouts/pnl`
- `GET /api/v1/admin/payouts/kpis`
- `GET /api/v1/admin/payouts/:id`

## Mounted Routes (`finance-payroll-management`)
- `GET /api/v1/admin/hr/payrolls`
- `POST /api/v1/admin/hr/payrolls` (`Idempotency-Key`)
- `PATCH /api/v1/admin/hr/payrolls/:id` (`Idempotency-Key`)

## Mounted Routes (`finance-salary-advance-management`)
- `POST /api/v1/admin/hr/advances` (`Idempotency-Key`)

## Mounted Routes (`finance-staff-dues-management`)
- `POST /api/v1/admin/hr/dues/pay` (`Idempotency-Key`)

## Mounted Routes (`finance-branch-profit-and-loss`)
- `GET /api/v1/admin/finance/branch-pnl` (`?period&status&sortKey&sortDir&format=json|rag`)

## Mounted Routes (`finance-payroll-report`)
- `GET /api/v1/admin/reports/payroll` (`?from&to&branchId&format=json|rag`)
- `GET /api/v1/admin/reports/payroll/branch-references`

## Mounted Routes (`finance-plan-revenue-analytics`)
- `GET /api/v1/admin/plans/fetchPlanRevenue` (`?period&search&sortKey&sortDir&page&limit&format=json|rag`)

## Mounted Routes (`finance-profit-and-loss-report`)
- `GET /api/v1/admin/reports/pnl` (`?from&to&branchId&format=json|rag`)
- `GET /api/v1/admin/reports/pnl/branch-references`

## Mounted Routes (`finance-revenue-report`)
- `GET /api/v1/admin/reports/revenue` (`?from&to&branchId&format=json|rag`)
- `GET /api/v1/admin/reports/revenue/branch-references`

## Mounted Routes (`finance-summary`)
- `GET /api/v1/admin/finance/summary` (`?branchId&range&startDate&endDate&format=json|rag`)

All `13/13` `admin-finance` submodules are mounted and verified.
