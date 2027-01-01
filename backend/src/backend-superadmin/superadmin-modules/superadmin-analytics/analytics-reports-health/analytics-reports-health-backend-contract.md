# analytics-reports-health — Backend API Contract

## `GET /api/v1/superadmin/reports/health` (`Unit 08`)
- **Auth:** Bearer JWT, `@Roles(UserRole.SUPERADMIN)`
- **Rate Limit:** `RATE_LIMIT_TIERS.AUTHENTICATED_READ`
- **Idempotency:** Not applicable (`GET`)
- **Query Params (`SuperadminHealthReportQueryDto`, `forbidNonWhitelisted: true`):**
  - `preset?: 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_3_MONTHS' | 'LAST_6_MONTHS' | 'THIS_YEAR' | 'CUSTOM'` (default `'THIS_MONTH'`)
  - `startDate?: string` (`YYYY-MM-DD`, real UTC date, scopes `platform_usage_meters.period_date`)
  - `endDate?: string` (`YYYY-MM-DD`, real UTC date, `startDate <= endDate`)
  - `search?: string` (max `200`, escaped `ILIKE` on gym name / plan)
  - `plan?: string` (max `60`, `ALL` ignored)
- **Sort & Cap:** Risk-first (`score ASC, gymName ASC`), capped at `HEALTH_MAX_ROWS = 500`.
- **Response (`200 OK`, `ApiSuccess<TenantHealthScoreWire[]>`):**
  ```json
  {
    "success": true,
    "message": "Tenant health report loaded",
    "data": [
      {
        "id": "uuid",
        "gymName": "Iron Paradise",
        "plan": "Pro Monthly",
        "score": 94,
        "grade": "A",
        "memberCount": 120,
        "lastLogin": "2026-12-22",
        "paymentHealth": "GOOD",
        "featureUsage": 80,
        "supportTickets": 1
      }
    ],
    "requestId": "uuid"
  }
  ```
- **Scoring Weights:** Payment (`40`: GOOD=40, AT_RISK=20, OVERDUE=0) + Feature usage (`25`) + Support ticket load (`20 - 2 * openTickets`, floor `0`) + Member activity (`15` max at `100` members).
- **Grades:** `A >= 90`, `B >= 80`, `C >= 65`, `D >= 50`, `F < 50`.
- **RAG Mode (`?format=rag`):** `text/markdown`, PII-free summary rows (`lastLogin=never` when empty).
- **Error Codes:** `401 AUTH.TOKEN.MISSING`, `403 AUTH.ROLE.FORBIDDEN`, `400 SUPERADMIN.REPORTS_HEALTH.INVALID_DATE_RANGE`.
