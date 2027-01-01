# `admin-finance/finance-revenue-report` — Backend API Contract

## 1. `GET /api/v1/admin/reports/revenue`
- **Query:** `from`, `to` (`YYYY-MM-DD`, `<=366d`), optional `branchId` (UUIDv4), `format` (`json|rag`)
- **Success (`200 OK`, JSON):** `{ revenueByGym[], revenueByMethod[], revenueByPlan[], monthlyRevenue[], kpis }`
- **Success (`200 OK`, RAG):** `Content-Type: text/markdown; charset=utf-8`
- **Errors:** `400`, `401`, `404`, `500`

## 2. `GET /api/v1/admin/reports/revenue/branch-references`
- **Success (`200 OK`):** `Array<{ id, name, code }>`
- **Errors:** `401`, `500`
