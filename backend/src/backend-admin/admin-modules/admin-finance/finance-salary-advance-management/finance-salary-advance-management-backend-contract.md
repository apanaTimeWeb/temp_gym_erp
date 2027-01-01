# Finance Salary Advance Management — Backend API Contract

## Base Path
`/api/v1/admin/hr/advances` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Owned Endpoint (Strict 1:1 Ownership)
- `POST /api/v1/admin/hr/advances` — requires `Idempotency-Key` UUIDv4; returns `201 Created` with `data: null`; emits `FINANCE.ADVANCE.CREATED`.

## Errors
- `401 SALARY_ADVANCE.AUTH.UNAUTHENTICATED`
- `400 SALARY_ADVANCE.ID.INVALID | SALARY_ADVANCE.AMOUNT.INVALID | SALARY_ADVANCE.CURRENCY.INVALID | SALARY_ADVANCE.DATE.INVALID`
- `404 SALARY_ADVANCE.STAFF.NOT_FOUND`
- `500 SALARY_ADVANCE.MUTATION.FAILED`

## Explicitly Out of Scope (Sibling Owned)
- `GET /api/v1/admin/hr/staff` -> Unit 4 (`hr-staff-management`)
- `GET /api/v1/admin/hr/summary` -> Unit 11 (`finance-staff-ledger-management`)
