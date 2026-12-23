# dashboard-overview — Backend API Contract

Base path: `/api/v1/superadmin/dashboard` (`JwtAuthGuard`, `RolesGuard(UserRole.SUPERADMIN)`).

## 1. `GET /api/v1/superadmin/dashboard`

- **Query**: `range` (`this_month|last_month|last_3_months|last_6_months|this_year|monthly|yearly|custom`, default `this_month`), `startDate` (`YYYY-MM-DD`, optional), `endDate` (`YYYY-MM-DD`, optional), `format` (`json|rag`, default `json`).
- **Response (`200 OK`)**: `ApiSuccess<SuperadminDashboardApiDataWire>` (`{ metrics, revenue, growth }`, all money in integer minor units).
- **RAG (`?format=rag`)**: `text/markdown; charset=utf-8` PII-free KPI summary table.

## 2. `GET /api/v1/superadmin/dashboard/metrics` _(Static Route)_

- Accepts the same optional query parameters and returns the identical `ApiSuccess<SuperadminDashboardApiDataWire>` contract (`200 OK`).
- **Errors**: `400` invalid preset/calendar date/reversed range, `401` unauthenticated, `403` non-SUPERADMIN role.
