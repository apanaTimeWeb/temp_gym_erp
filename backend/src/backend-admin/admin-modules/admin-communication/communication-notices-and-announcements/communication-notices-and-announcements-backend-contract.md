# Communication Notices & Announcements — Backend API Contract

## Base Path
`/api/v1/admin/announcements` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Owned Endpoints (Strict 1:1 Ownership)
- `GET /api/v1/admin/announcements?page&limit&search&status&priority&branchId` (`?format=rag` supported)
- `GET /api/v1/admin/announcements/kpis`
- `POST /api/v1/admin/announcements` (`Idempotency-Key` UUIDv4, `201 Created`)
- `PATCH /api/v1/admin/announcements/:id` (`Idempotency-Key` UUIDv4, `200 OK`)
- `DELETE /api/v1/admin/announcements/:id` (`Idempotency-Key` UUIDv4, `200 OK`, `data: null`)
- `PATCH /api/v1/admin/announcements/:id/pin` (`Idempotency-Key` UUIDv4, `200 OK`)

## Errors
- `401 ANNOUNCEMENTS.AUTH.UNAUTHENTICATED`
- `400 ANNOUNCEMENTS.ID.INVALID | ANNOUNCEMENTS.CONTENT.INVALID | ANNOUNCEMENTS.AUDIENCE.FORBIDDEN | ANNOUNCEMENTS.DATES.INVALID`
- `404 ANNOUNCEMENTS.BRANCH.NOT_FOUND | ANNOUNCEMENTS.RECORD.NOT_FOUND`
- `500 ANNOUNCEMENTS.QUERY.FAILED | ANNOUNCEMENTS.MUTATION.FAILED`
