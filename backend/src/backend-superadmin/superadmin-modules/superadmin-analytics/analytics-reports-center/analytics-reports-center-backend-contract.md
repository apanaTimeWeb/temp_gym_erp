# analytics-reports-center — Backend API Contract

## 1. Owned Endpoint (`Unit 07`)

### `GET /api/v1/superadmin/reports/revenue`
- **Auth:** Bearer JWT, `@Roles(UserRole.SUPERADMIN)`
- **Rate Limit:** `RATE_LIMIT_TIERS.AUTHENTICATED_READ`
- **Idempotency:** Not applicable (`GET`)
- **Query Params (`SuperadminReportsRevenueQueryDto`, `forbidNonWhitelisted: true`):**
  - `preset?: 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_3_MONTHS' | 'LAST_6_MONTHS' | 'THIS_YEAR' | 'CUSTOM'` (default `'THIS_MONTH'`)
  - `startDate?: string` (`YYYY-MM-DD`, real UTC date)
  - `endDate?: string` (`YYYY-MM-DD`, real UTC date, `startDate <= endDate`)
- **Window Rule:** Custom spans exceeding `60` months clamp `seriesStart` to the latest `60` UTC months ending at `rangeEnd` to protect DB memory/CPU.
- **Response (`200 OK`, `ApiSuccess<RevenueRowWire[]>`):**
  ```json
  {
    "success": true,
    "message": "Revenue report loaded",
    "data": [
      {
        "month": "Dec 2026",
        "mrr": 300000,
        "newRevenue": 300000,
        "cancelledRevenue": 150000,
        "netRevenue": 150000,
        "tenantCount": 2
      }
    ],
    "requestId": "uuid"
  }
  ```
- **Empty Window Semantics:** Returns `data: []` when every month bucket in the selected range has `mrr === 0 && newRevenue === 0 && cancelledRevenue === 0 && tenantCount === 0`. Otherwise returns contiguous UTC month buckets preserving genuine zeros for quiet months (and retaining free active tenants where `tenantCount > 0`).
- **RAG Mode (`?format=rag`):** `text/markdown`, PII-free summary rows.
- **Error Codes:**
  - `401 AUTH.TOKEN.MISSING`
  - `403 AUTH.ROLE.FORBIDDEN`
  - `400 SUPERADMIN.REPORTS_CENTER.INVALID_DATE_RANGE`

## 2. Approved External Owner Endpoints Called by FE `analytics_reports_center` (NOT Owned Here)

| FE `url_config.ts` Key | Method & Full Path | Owning BE Submodule | Status |
| --- | --- | --- | --- |
| `CANCELLATIONS_SUMMARY` | `GET /api/v1/superadmin/reports/cancellations` | `superadmin-analytics/analytics-reports-cancellations` (Unit 06) | Live |
| `HEALTH_SUMMARY` | `GET /api/v1/superadmin/reports/health` | `superadmin-analytics/analytics-reports-health` (Unit 08) | Pending approval |
| `EXPORT` | `POST /api/v1/superadmin/export-data` | `superadmin-account/account-profile-overview` (Unit 01) | Live (FE updated from `/export-data`) |
