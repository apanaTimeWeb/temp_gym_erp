# Dashboard Overview — Frozen Backend Contract

## HTTP Endpoints
- `GET /api/v1/manager/dashboard/stats` -> `ApiSuccess<ManagerDashboardOverviewStatsWire>` (`?format=rag`)

## Error Codes
- `DASHBOARD.OVERVIEW.UNAUTHENTICATED` (`401`)
- `DASHBOARD.OVERVIEW.INVALID_DATE_RANGE` (`400`)
- `DASHBOARD.OVERVIEW.QUERY_FAILED` (`500`)

## Durable Outbox Events
- None (read-only leaf).
