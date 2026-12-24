# `sales-membership-growth-report` — Backend API Contract

## Endpoint 1: `GET /api/v1/admin/reports/members`
- **Auth:** `Bearer <jwt>` (`UserRole.ADMIN`)
- **SLA Tier:** `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`
- **Rate Limit:** `AUTHENTICATED_READ`
- **Headers:** `Cache-Control: no-store`
- **Query Parameters:**
  - `from` (required): ISO date `YYYY-MM-DD`
  - `to` (required): ISO date `YYYY-MM-DD` (`from <= to`, max `366` days)
  - `branchId` (optional): RFC UUIDv4 or `'all'`
  - `format` (optional): `'json'` (default) | `'rag'`
- **200 JSON Response:**
  ```json
  {
    "success": true,
    "message": "Membership growth report fetched successfully.",
    "data": {
      "membershipGrowth": [
        {
          "gymId": "11111111-1111-4111-8111-111111111111",
          "gymName": "Andheri East",
          "newMembers": 12,
          "renewals": 8,
          "exits": 3,
          "netGrowth": 9,
          "activeMembers": 140
        }
      ]
    },
    "requestId": "req-uuid"
  }
  ```
- **200 Markdown Response (`?format=rag`):** `Content-Type: text/markdown; charset=utf-8`
- **Error Codes:**
  - `401` `MEM_GROWTH_REPORT.AUTH.UNAUTHENTICATED`
  - `400` `MEM_GROWTH_REPORT.RANGE.INVALID`
  - `404` `MEM_GROWTH_REPORT.BRANCH.NOT_FOUND`
  - `500` `MEM_GROWTH_REPORT.QUERY.FAILED`

## Endpoint 2: `GET /api/v1/admin/reports/members/branch-references`
- **Auth:** `Bearer <jwt>` (`UserRole.ADMIN`)
- **SLA Tier:** `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`
- **Rate Limit:** `AUTHENTICATED_READ`
- **Query Parameters:**
  - `consumer` (optional): string, max `40` chars
- **200 JSON Response:**
  ```json
  {
    "success": true,
    "message": "Membership growth branch references fetched successfully.",
    "data": {
      "items": [
        { "id": "11111111-1111-4111-8111-111111111111", "name": "Andheri East", "code": "MG-A" }
      ]
    },
    "requestId": "req-uuid"
  }
  ```
