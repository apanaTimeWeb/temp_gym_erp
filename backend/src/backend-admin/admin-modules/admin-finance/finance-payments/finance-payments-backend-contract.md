# Finance Payments — Backend API Contract

## Base Path
`/api/v1/admin/finance/payments` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Endpoints (Strict 1:1 Ownership)
1. `GET /api/v1/admin/finance/payments/fetchPayments`
   - Query: `page` (`1..10000`), `limit` (`1..100`), `branchId` (UUID or `ALL`/`all`), `search` (`<=120`), `method` (`ALL|CASH|UPI|CARD|BANK_TRANSFER|CHEQUE|ONLINE_GATEWAY`), `status` (`ALL|DUE|PENDING|PAID|COMPLETED|SETTLED|PARTIAL|FAILED|REVERSED|REFUNDED`), `sortKey` (`paidAt|createdAt|amount|method|status|invoiceNo`), `sortDir` (`asc|desc`), `format` (`json|rag`)
   - Response `data`: `{ payments: PaymentWire[], total: number }` + `meta: PaginationMeta`
2. `GET /api/v1/admin/finance/payments/member/:memberId`
   - Param: `memberId` (UUID owned by caller gym)
   - Query: `page`, `limit`, `sortKey`, `sortDir`, `format`
   - Response `data`: `{ payments: PaymentWire[], total: number }` + `meta: PaginationMeta`
3. `GET /api/v1/admin/finance/payments`
   - Root alias for `fetchPayments`

## Errors
- `401 PAYMENTS.AUTH.UNAUTHENTICATED`
- `400 PAYMENTS.ID.INVALID`
- `404 PAYMENTS.BRANCH.NOT_FOUND`
- `404 PAYMENTS.MEMBER.NOT_FOUND`
- `500 PAYMENTS.QUERY.FAILED`

## Explicitly Out of Scope
- `GET /api/v1/admin/finance/summary` belongs to sibling `admin-finance/finance-summary`.
