# Backend Contract — `sales-overview`

| Method & Path | Query Params | Data Payload (`ApiSuccess<T>.data`) | RAG (`?format=rag`) |
|---|---|---|---|
| `GET /api/v1/manager/sales/overview` | `range?`, `startDate?`, `endDate?`, `format?` | `{ monthlyRevenue: Array<{ month, revenue, storeRevenue, newMembers }> }` | Markdown table (minor units) |
| `GET /api/v1/manager/sales/membership-report` | `range?`, `startDate?`, `endDate?`, `search?`, `page?`, `limit?`, `format?` | `{ report: Array<{ id, name, plan, totalMembers, activeMembers, revenue, receivable, received, remaining, refund }>, totals, total, page, limit }` + `meta` | Markdown totals + table |
| `GET /api/v1/manager/sales/pending-payments` | `search?`, `page?`, `limit?`, `format?` | `{ members: PendingPaymentMember[], total, totalCount, page, limit }` + `meta` (`total` = monetary sum, `totalCount` = count) | Markdown table, phone masked |
| `GET /api/v1/manager/sales/all-memberships` | `membershipFilter?`, `range?`, `startDate?`, `endDate?`, `search?`, `page?`, `limit?`, `format?` | `{ members: SalesMemberSnapshot[], total, page, limit }` + `meta` | Markdown table, phone & email masked |

## Error Codes
- `401 SALES.OVERVIEW.UNAUTHENTICATED`
- `400 SALES.OVERVIEW.INVALID_DATE_RANGE`
- `500 SALES.OVERVIEW.QUERY_FAILED`

## Notes
- `overview.month` uses `YYYY-MM` (unambiguous across multi-year windows; matches FE `z.string()`).
- `membership-report` row `id` is a 1-based integer matching FE `reportItemSchema`.
- `pending-payments.total` preserves FE §19 monetary sum; `totalCount` and `meta.total` hold row count.
- `all-memberships` applies date-range filtering only when `range`/`startDate`/`endDate` is explicitly supplied.
