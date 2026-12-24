# `sales-pending-payments` — Backend API Contract

## Endpoint: `GET /api/v1/admin/sales/pending-payments`
- **Auth:** `Bearer <jwt>` (`UserRole.ADMIN`)
- **SLA Tier:** `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`
- **Rate Limit:** `AUTHENTICATED_READ`
- **Headers:** `Cache-Control: no-store`
- **Query Params:** `page` (`1..100000`), `limit` (`1..100`), `branchId` (UUIDv4 or `'all'`), `range`, `startDate`, `endDate`, `search`, `format` (`'json' | 'rag'`)
- **200 JSON Response:**
  - `data.members[]`: `{ id, memberId, name, email (masked), phone (masked), gender, branch, planId, plan, billingCycle, currencyCode, status: 'PENDING' | 'OVERDUE', joinDate, expiryDate, paidAmount, paidAmountMinor, pendingAmount, pendingAmountMinor, daysOverdue, photo?, createdAt }`
  - `data.total`, `data.meta: { page, limit, total, totalPages }`
- **200 Markdown (`?format=rag`):** `Content-Type: text/markdown; charset=utf-8` (PII-masked)
- **Error Codes:** `401 SALES_PENDING.AUTH.UNAUTHENTICATED`, `400 SALES_PENDING.RANGE.INVALID`, `404 SALES_PENDING.BRANCH.NOT_FOUND`, `500 SALES_PENDING.QUERY.FAILED`.
