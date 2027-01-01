# Manager Inquiries Pipeline — Frozen API & Event Contract

## Base Path & Auth
- Base path: `/api/v1/manager/inquiries`
- Auth: `Authorization: Bearer <jwt>` (`@Roles(UserRole.MANAGER)`)
- Tenant scope: `BRANCH_SCOPED` (`gymId` + `branchId` from verified JWT only)
- All mutating endpoints require `Idempotency-Key: <UUIDv4>` (also accepts `X-Idempotency-Key`).
- All `GET` endpoints support `?format=rag` returning `Content-Type: text/markdown; charset=utf-8`.

## Endpoints
1. `GET /api/v1/manager/inquiries/stats?range=&date=&startDate=&endDate=&format=`
   - Response `data`: `{ total, new, followUp, converted, lost }`
2. `GET /api/v1/manager/inquiries/plans?format=`
   - Response `data`: `Array<{ name: string }>`
3. `GET /api/v1/manager/inquiries/plans-snapshot?format=`
   - Response `data`: `Array<{ id, name, price1Month, price3Month, price6Month, price12Month, priceCustom?, currency }>` (integer minor units)
4. `GET /api/v1/manager/inquiries?page=&limit=&search=&status=&date=&range=&startDate=&endDate=&sortBy=&sortOrder=&format=`
   - Response `data`: `{ inquiries: InquiryWire[], total: number }` + envelope `meta: PaginationMeta`
5. `GET /api/v1/manager/inquiries/:id?format=`
   - Response `data`: `InquiryWire`
6. `POST /api/v1/manager/inquiries` (`201 Created`)
   - Body: `{ name, phone, email?, interest, status?, source?, notes?, followUpDate?, followUpLogs? }`
   - Response `data`: `InquiryWire`
7. `PATCH /api/v1/manager/inquiries/:id` (`200 OK`)
   - Body: partial `CreateInquiryDto`
   - Response `data`: `InquiryWire`
8. `DELETE /api/v1/manager/inquiries/:id` (`200 OK`)
   - Response `data`: `{ id: string }`
9. `POST /api/v1/manager/inquiries/:id/convert` (`201 Created`)
   - Body: `{ name, email?, phone, address?, aadhaar?, gender, billingCycle, customDays?, planId, joinDate, expiryDate?, paidAmountMinor?, currency?, paymentMethod?, medicalHistory? }`
   - Server computes authoritative `totalMinor` from `membership_plans` and `dueMinor = totalMinor - paidMinor`.
   - Response `data`: `{ memberId: string }`

## Known `CONTRACT_CONFLICT` With Current Frontend Form Schema
- Frontend `managerConvertLeadFormSchema` sends major-unit `totalAmount`, `paidAmount`, `pendingAmount` without `Minor` suffix.
- Per Rule 109 (strict minor-unit API law), backend strictly accepts `paidAmountMinor` (integer) + ISO-4217 `currency` and forbids unknown properties (`forbidNonWhitelisted: true`). Frontend alignment is required before live end-to-end submission of conversion forms.

## Emitted Domain Events (Outbox → Redis Streams)
- `INQUIRIES.INQUIRY.CREATED`
- `INQUIRIES.INQUIRY.UPDATED`
- `INQUIRIES.INQUIRY.DELETED`
- `INQUIRIES.INQUIRY.CONVERTED`
