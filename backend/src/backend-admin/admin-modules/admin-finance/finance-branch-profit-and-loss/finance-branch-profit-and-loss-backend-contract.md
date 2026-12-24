# `admin-finance/finance-branch-profit-and-loss` — Backend API Contract

## `GET /api/v1/admin/finance/branch-pnl`
- **Query:** `period` (`THIS_MONTH|LAST_MONTH|Q1|Q2|Q3|Q4|THIS_YEAR`), `status` (`ALL|PROFITABLE|BREAKEVEN|LOSS`), `sortKey` (`branchName|revenue|expenses|netProfit|marginPct`), `sortDir` (`asc|desc`), `format` (`json|rag`)
- **Auth:** `Bearer <JWT>` (`UserRole.ADMIN`)
- **Success (`200 OK`, JSON):** `ApiResponse<BranchPnlRecordView[]>` with `branchId`, `branchName`, `location`, `currency`, `revenue`, `revenueMinor`, `expenses`, `expensesMinor`, `netProfit`, `netProfitMinor`, `marginPct`, `status`, `momDelta`, `revenueBreakdown`, `expenseBreakdown`.
- **Success (`200 OK`, RAG):** `Content-Type: text/markdown; charset=utf-8`
- **Errors:** `401` (`BRANCH_PNL.AUTH.UNAUTHENTICATED`), `500` (`BRANCH_PNL.QUERY.FAILED`)
