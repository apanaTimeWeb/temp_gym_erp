# Admin Gyms Branches Directory — Frozen API & Event Contract

## Public HTTP Endpoints (Read-Only)

### 1. `GET /api/v1/admin/branches/fetchBranches`
- **Auth**: `Authorization: Bearer <jwt>` or `HttpOnly` cookie (`UserRole.ADMIN`, verified `gymId`)
- **Rate Limit**: `RATE_LIMIT_TIERS.AUTHENTICATED_READ`
- **Query Params**:
  - `range?: 'weekly' | 'monthly' | 'yearly' | 'custom'` (default `'monthly'`)
  - `startDate?: 'YYYY-MM-DD'` (required when `range=custom`)
  - `endDate?: 'YYYY-MM-DD'` (required when `range=custom`, `startDate <= endDate`, max 3660 days)
  - `search?: string` (max 120 chars; matches name, code, city, state)
  - `status?: 'ALL' | 'ACTIVE' | 'INACTIVE'` (default `'ALL'`)
  - `format?: 'json' | 'rag'` (default `'json'`)
- **Success Response (`200 OK`, `ApiSuccess<AdminGymsBranchesDirectoryResponseDto[]>`)**:
  ```json
  {
    "success": true,
    "message": "Request completed successfully.",
    "requestId": "550e8400-e29b-41d4-a716-446655440000",
    "data": [
      {
        "id": "11111111-1111-4111-8111-111111111111",
        "name": "Andheri East",
        "branchCode": "AE01",
        "gstNumber": "27ABCDE1234F1Z1",
        "address": "Andheri East, Mumbai",
        "location": "Mumbai, Maharashtra",
        "contactPhone": "***10",
        "contactEmail": "a***@example.com",
        "openingTime": "06:00",
        "closingTime": "22:00",
        "maxCapacity": 600,
        "currentOccupancy": 320,
        "currency": "INR",
        "status": "ACTIVE",
        "revenue": 18500000,
        "expenses": 7200000,
        "studentsCount": 420,
        "staffCount": 18
      }
    ]
  }
  ```

### 2. `GET /api/v1/admin/branches/:branchId`
- **Auth**: Same as endpoint #1
- **Path Param**: `branchId` (UUIDv4; invalid format returns `400 GYMS.BRANCH.INVALID_ID`; missing or cross-tenant returns `404 GYMS.BRANCH.NOT_FOUND`)
- **Query Params**: `range`, `startDate`, `endDate`, `format` (`json` | `rag`)
- **Success Response (`200 OK`, `ApiSuccess<AdminGymsBranchesDirectoryResponseDto>`)**:
  Includes unmasked authorized `contactPhone`/`contactEmail` plus:
  - `revenueItems[]`: `{ id, label, amount, currency, method, date }` (max 50)
  - `expenseItems[]`: `{ id, label, amount, currency, category, date }` (max 50)
  - `staffList[]`: `{ id, name, role, shift, status: 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE' }` (max 100)
  - `studentList[]`: `{ id, name, plan, status: 'ACTIVE' | 'FROZEN' | 'EXPIRED' | 'INACTIVE', joinDate }` (max 100)

## Emitted / Consumed Domain Events
- **Emitted**: None (read-only sub-module).
- **Consumed**: None.

## Known Frontend Alignment Notes (`FRONTEND_CHANGE_REQUIRED`)
- `FCR-001`: Frontend `url_config.ts` omits `/api/v1` prefix (`/admin/branches/...` vs `/api/v1/admin/branches/...`).
- `FCR-002`: Frontend `branchSchema` validates lowercase status literals (`'active'|'inactive'`, `'on-leave'`, `'expired'`); backend emits canonical `SCREAMING_SNAKE_CASE` (`Rule 95`).
- `FCR-003`: Frontend hardcodes `DEFAULT_BRANCH_CURRENCY_CODE = 'INR'` and lacks `Minor` suffix on monetary fields; backend returns `currency` per branch and minor-unit integers (`Rule 109`).
