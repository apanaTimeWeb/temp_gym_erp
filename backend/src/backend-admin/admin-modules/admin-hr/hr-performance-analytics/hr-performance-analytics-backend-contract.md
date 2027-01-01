# Backend Contract — `admin-hr/hr-performance-analytics`

## Endpoint
- **`GET /api/v1/admin/hr/performance`**
  - Auth: Bearer JWT (`@Roles(UserRole.ADMIN)`)
  - SLA: `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`
  - Query params:
    - `period?`: `'THIS_MONTH' | 'LAST_MONTH' | 'THIS_QUARTER'` (default `'THIS_MONTH'`)
    - `branchId?`: UUIDv4 or `'all'`
    - `search?`: max 100 chars (staff name, role, branch name)
    - `sortKey?`: `'name' | 'role' | 'sessionsTaken' | 'membersAdded' | 'attendancePct' | 'rating'` (default `'attendancePct'`)
    - `sortDir?`: `'asc' | 'desc'` (default `'desc'`)
    - `format?`: `'json' | 'rag'` (default `'json'`)
  - Responses:
    - `200 OK`: `ApiSuccess<StaffPerformanceRecordView[]>` (or `text/markdown; charset=utf-8` when `format=rag`)
    - `401 Unauthorized`: `HR_PERF.AUTH.UNAUTHENTICATED`
    - `404 Not Found`: `HR_PERF.BRANCH.NOT_FOUND`
    - `500 Internal Server Error`: `HR_PERF.QUERY.FAILED`
