# Data Export Requests — Backend API Contract

## `POST /api/v1/admin/data-export/requests`
- **Role:** `UserRole.ADMIN`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (required; alias `X-Idempotency-Key`)
- **Request Body (`CreateDataExportRequestDto`):**
  - `dataType`: `MEMBERS | PAYMENTS | ATTENDANCE | STAFF | FULL_REPORT` (also normalizes FE alias `'Full Report'`, case-insensitive)
  - `format`: `CSV | XLSX | PDF` (also normalizes FE alias `'Excel (.xlsx)'`, case-insensitive)
  - `branchId?`: RFC UUID belonging to caller gym (or `'ALL'`)
  - `targetGym?`: legacy display-only string (never overrides JWT `gymId`)
  - `fromDate`: ISO `YYYY-MM-DD` (real calendar date)
  - `toDate`: ISO `YYYY-MM-DD` (`>= fromDate`, span `<= 366` days)
  - `presetId?`: optional string (`<= 40` chars, sanitized)
- **Success Response (`202 Accepted`):**
  ```json
  {
    "success": true,
    "message": "Data export request queued successfully.",
    "data": {
      "requestId": "<uuid-v4>",
      "status": "QUEUED",
      "dataType": "FULL_REPORT",
      "format": "XLSX",
      "fromDate": "2026-10-01",
      "toDate": "2026-10-31",
      "branchId": "<uuid-v4>|null",
      "expiresAt": "<iso-utc-plus-48h>"
    },
    "requestId": "<correlation-id>"
  }
  ```
- **Replay Header:** `X-Cache: IDEMPOTENCY_HIT`
- **Error Codes:** `DATA_EXPORT.AUTH.UNAUTHENTICATED` (`401`), `DATA_EXPORT.ID.INVALID` (`400`), `DATA_EXPORT.DATES.INVALID` (`400`), `DATA_EXPORT.TYPE.INVALID` (`400`), `DATA_EXPORT.FORMAT.INVALID` (`400`), `DATA_EXPORT.BRANCH.NOT_FOUND` (`404`), `DATA_EXPORT.MUTATION.FAILED` (`500`).
