# Finance Expenses — Backend API Contract

## Base Path
`/api/v1/admin/finance/expenses` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Endpoints (Strict 1:1 Ownership)
1. `GET /api/v1/admin/finance/expenses/fetchExpenses`
   - Query: `page` (`1..10000`), `limit` (`1..100`, default `8`), `branchId` (UUID or `ALL`/`all`), `category` (`ALL|RENT|SALARIES|UTILITIES|EQUIPMENT|MARKETING|MAINTENANCE|SUPPLIES|OTHER`), `status` (`ALL|DRAFT|PENDING|APPROVED|REJECTED`), `search` (`<=120`), `sortKey` (`date|createdAt|amount|category|status|billNumber`), `sortDir` (`asc|desc`), `format` (`json|rag`)
   - Response `data`: `{ expenses: ExpenseWire[], total: number, totalAmount: number, totalAmountMinor: string, approvedTotalAmountMinor: string, currency: string, hasMixedCurrencies: boolean }` + `meta: PaginationMeta`
2. `GET /api/v1/admin/finance/expenses`
   - Root alias for `fetchExpenses`

## Errors
- `401 EXPENSES.AUTH.UNAUTHENTICATED`
- `400 EXPENSES.ID.INVALID`
- `404 EXPENSES.BRANCH.NOT_FOUND`
- `500 EXPENSES.QUERY.FAILED`

## Explicitly Out of Scope
- Legacy FE path `/admin/finance/payments/fetchExpenses` is NOT mounted under `finance-payments` (`FCR-049`).
- `GET /api/v1/admin/finance/summary` belongs to sibling `admin-finance/finance-summary`.
