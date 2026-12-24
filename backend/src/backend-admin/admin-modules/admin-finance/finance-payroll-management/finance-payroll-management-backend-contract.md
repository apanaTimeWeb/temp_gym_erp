# Finance Payroll Management — Backend API Contract

## Base Path
`/api/v1/admin/hr/payrolls` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Endpoints (Strict 1:1 Ownership)
1. `GET /api/v1/admin/hr/payrolls` — paginated list (`{ payrolls, total }` + `PaginationMeta`; `?format=rag`)
2. `POST /api/v1/admin/hr/payrolls` — requires `Idempotency-Key` UUIDv4; emits `PAYROLL.RECORD.CREATED` (+ `PAYROLL.RECORD.PAID` if `paidAmount > 0`)
3. `PATCH /api/v1/admin/hr/payrolls/:id` — requires `Idempotency-Key` UUIDv4; `FOR UPDATE` locked; monotonic `paidAmount`; emits `PAYROLL.RECORD.UPDATED` (+ `PAYROLL.RECORD.PAID` on positive delta)

## Errors
- `401 PAYROLL.AUTH.UNAUTHENTICATED`
- `400 PAYROLL.ID.INVALID | PAYROLL.MONTH.INVALID | PAYROLL.CURRENCY.INVALID | PAYROLL.AMOUNT.INVALID | PAYROLL.STAFF.IMMUTABLE`
- `404 PAYROLL.STAFF.NOT_FOUND | PAYROLL.BRANCH.NOT_FOUND | PAYROLL.RECORD.NOT_FOUND`
- `409 PAYROLL.RUN.DUPLICATE | PAYROLL.PAYMENT.REVERSAL_REQUIRED`
- `500 PAYROLL.QUERY.FAILED | PAYROLL.MUTATION.FAILED`

## Explicitly Out of Scope (Sibling Owned)
- `GET /api/v1/admin/hr/staff` & `PATCH /api/v1/admin/hr/staff/:id` -> Unit 4 (`hr-staff-management`)
- `GET /api/v1/admin/hr/summary` -> Unit 11 (`finance-staff-ledger-management`)
