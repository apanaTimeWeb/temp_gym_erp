# `admin-finance/finance-payroll-report` — Backend API Contract

## 1. `GET /api/v1/admin/reports/payroll`
- **Query:** `from` (`YYYY-MM-DD`, required), `to` (`YYYY-MM-DD`, required, `<=366d`), `branchId` (optional UUIDv4), `format` (`json|rag`)
- **Success (`200 OK`, JSON):** `{ payrollSummary: [{ gymId, gymName, currency, totalStaff, totalPayroll, totalPayrollMinor, paid, paidMinor, pending, pendingMinor, advances, advancesMinor }] }`
- **Success (`200 OK`, RAG):** `Content-Type: text/markdown; charset=utf-8`
- **Errors:** `400`, `401`, `404`, `500`

## 2. `GET /api/v1/admin/reports/payroll/branch-references`
- **Success (`200 OK`):** `Array<{ id, name, code }>`
- **Errors:** `401`, `500`
