# communication-notifications — Backend API Contract

Base path: `/api/v1/superadmin/messaging/notifications` (`JwtAuthGuard`, `RolesGuard(UserRole.SUPERADMIN)`).

## 1. `GET /api/v1/superadmin/messaging/notifications`

- **Query**: `page` (default `1`), `limit` (default `50`, max `100`), `type` (`INFO|WARNING|CRITICAL`, optional), `unreadOnly` (`boolean`, optional), `format` (`json|rag`, default `json`).
- **Response (`200 OK`)**: `ApiSuccess<NotificationWireItem[]>` + `meta: PaginationMeta`.
- **Wire Item**: `{ id: string, title: string, body: string, type: 'INFO' | 'WARNING' | 'CRITICAL', read: boolean, createdAt: string }`.
- **RAG (`?format=rag`)**: `text/markdown; charset=utf-8` PII-free Markdown table (`Type | Title | Read | Created At`).

## 2. `PATCH /api/v1/superadmin/messaging/notifications/read-all` _(Static Route — Registered First)_

- **Headers**: `Idempotency-Key` (RFC-4122 UUIDv4, required).
- **Response (`200 OK`)**: `ApiSuccess<NotificationWireItem[]>` (actor's bounded refreshed inbox, max 100 rows; `X-Cache: IDEMPOTENCY_HIT` on replay).
- **Events**: `SUPERADMIN.NOTIFICATION.READ_ALL` (emitted when `updatedCount > 0`).

## 3. `PATCH /api/v1/superadmin/messaging/notifications/:id/read`

- **Params**: `id` (UUID).
- **Headers**: `Idempotency-Key` (RFC-4122 UUIDv4, required).
- **Response (`200 OK`)**: `ApiSuccess<NotificationWireItem>` (`X-Cache: IDEMPOTENCY_HIT` on replay).
- **Errors**: `400` invalid UUID or missing/invalid idempotency key, `401` unauthenticated, `404` missing/soft-deleted/cross-user ID, `409` idempotency payload mismatch.
- **Events**: `SUPERADMIN.NOTIFICATION.READ` (emitted on unread → read transition only).
