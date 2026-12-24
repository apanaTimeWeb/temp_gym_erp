# `admin-dashboard/dashboard-overview` — Backend API Contract

## `GET /api/v1/admin/dashboard/fetchDashboardStats`
- **Query Params:**
  - `range` (optional, default `this_month`): `this_month | last_month | last_3_months | last_6_months | this_year | monthly | yearly | custom`
  - `startDate`, `endDate` (required when `range=custom`, `YYYY-MM-DD`, `startDate <= endDate`, max `366` days)
  - `branchId` (optional UUIDv4; `404` when absent inside tenant)
  - `format` (optional): `json | rag`
- **Auth:** `Bearer <JWT>` (`UserRole.ADMIN`)
- **Success (`200 OK`, JSON):** `ApiResponse<DashboardStatsView>` including `currency`, `*Minor` `BIGINT` strings (Rule 109), safe integer mirrors, `memberGrowth`, `revenueTrend`, `membersByPlan`, `membersByStatus`, `branchLeaderboard` (`trend: UP|DOWN|FLAT`), `systemAlerts` (`severity: HIGH|MEDIUM|LOW`), `todayAttendance`, `avgAttendance`, `attendanceTrend`, `expiringThisWeek`, `renewalsPending`, `expiringMemberships`.
- **Success (`200 OK`, RAG):** `Content-Type: text/markdown; charset=utf-8`
- **Errors:** `400` (`DASHBOARD.RANGE.INVALID`), `401` (`DASHBOARD.AUTH.UNAUTHENTICATED`), `404` (`DASHBOARD.BRANCH.NOT_FOUND`), `500` (`DASHBOARD.QUERY.FAILED`)
