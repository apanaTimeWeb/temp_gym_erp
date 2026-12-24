# `admin-finance/finance-profit-and-loss-report` — Backend API Contract

## 1. `GET /api/v1/admin/reports/pnl`
- **Query:** `from` (`YYYY-MM-DD`, required), `to` (`YYYY-MM-DD`, required, `<=366d`), `branchId` (optional UUIDv4), `format` (`json|rag`)
- **Success (`200 OK`, JSON):** `{ pnlSummary: PnLRowView[], kpis: PnLKpisView }`
- **Success (`200 OK`, RAG):** `Content-Type: text/markdown; charset=utf-8`
- **Errors:** `400`, `401`, `404`, `500`

## 2. `GET /api/v1/admin/reports/pnl/branch-references`
- **Success (`200 OK`):** `Array<{ id, name, code }>`
- **Errors:** `401`, `500`
