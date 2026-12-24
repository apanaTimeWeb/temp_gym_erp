# Communication Notifications Center — Backend API Contract

## Base Path
`/api/v1/admin/notifications` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` + `recipient_user_id = actor.userId`)

## Owned Endpoints (Strict 1:1 Ownership)
- `GET /api/v1/admin/notifications?read&branchId&page&limit` (`?format=rag` supported)
- `PATCH /api/v1/admin/notifications/read-all` (`Idempotency-Key` UUIDv4, `200 OK`, `data: null`)
- `PATCH /api/v1/admin/notifications/:id/read` (`Idempotency-Key` UUIDv4, `200 OK`)

## Errors
- `401 NOTIFICATIONS.AUTH.UNAUTHENTICATED`
- `400 NOTIFICATIONS.ID.INVALID`
- `404 NOTIFICATIONS.RECORD.NOT_FOUND`
- `500 NOTIFICATIONS.QUERY.FAILED | NOTIFICATIONS.MUTATION.FAILED`
