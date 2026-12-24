# `admin-finance/finance-plan-revenue-analytics` — Backend API Contract

## `GET /api/v1/admin/plans/fetchPlanRevenue`
- **Query:** `period` (`THIS_MONTH|LAST_MONTH|THIS_QUARTER|THIS_YEAR`), `search`, `sortKey`, `sortDir`, `page`, `limit`, `format` (`json|rag`)
- **Success (`200 OK`, JSON):** `ApiResponse<PlanRevenueRecordView[]>` with `meta: { page, limit, total, totalPages }`
- **Success (`200 OK`, RAG):** `Content-Type: text/markdown; charset=utf-8`
- **Errors:** `401`, `500`
