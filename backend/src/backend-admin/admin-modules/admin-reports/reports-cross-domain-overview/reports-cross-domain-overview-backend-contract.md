# Backend Contract — `admin-reports/reports-cross-domain-overview`

## Endpoint
- **`GET /api/v1/admin/reports/cross-domain/overview`** (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`)
  - Query params (all optional): `months` (`1..12`, default `6`), `branchId` (UUIDv4 or `'all'`), `format` (`'json' | 'rag'`).
  - Returns `ApiSuccess<{ summary, monthlyTrends, branchBenchmarks }>` matching FE `adminReportsCrossDomainOverviewSchema` 1:1.
