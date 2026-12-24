# Finance Staff Dues Management — Backend API Contract

## Base Path
`/api/v1/admin/hr/dues` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Owned Endpoint (Strict 1:1 Ownership)
- `POST /api/v1/admin/hr/dues/pay` — requires `Idempotency-Key` UUIDv4; settles open/partial staff dues FIFO under `FOR UPDATE`; returns `200 OK` with `data: null`; emits `FINANCE.STAFF_DUE.PAID`.

## Errors
- `401 STAFF_DUES.AUTH.UNAUTHENTICATED`
- `400 STAFF_DUES.ID.INVALID | STAFF_DUES.AMOUNT.INVALID | STAFF_DUES.AMOUNT.EXCEEDS_DUE | STAFF_DUES.CURRENCY.INVALID | STAFF_DUES.DATE.INVALID`
- `404 STAFF_DUES.STAFF.NOT_FOUND`
- `500 STAFF_DUES.MUTATION.FAILED`

## Explicitly Out of Scope (Sibling Owned)
- `GET /api/v1/admin/hr/staff` -> Unit 4 (`hr-staff-management`)
- `GET /api/v1/admin/hr/summary` -> Unit 11 (`finance-staff-ledger-management`)
