# Trainer Account Notifications — Backend Contract

## Frozen HTTP Endpoints

### 1. `GET /api/v1/trainer/notifications`
- **Auth:** Bearer JWT (`@Roles(UserRole.TRAINER)`)
- **Rate Limit:** `RATE_LIMIT_TIERS.AUTHENTICATED_READ`
- **Query Params:**
  - `page` (int, default `1`, min `1`)
  - `limit` (int, default `20`, min `1`, max `100`)
  - `filter` (`'all' | 'unread'`, default `'all'`)
  - `type` (`'ALL' | 'MEMBER' | 'WORKOUT' | 'SYSTEM' | 'ATTENDANCE'`, default `'ALL'`)
  - `search` (string, max `120`, XSS-sanitized)
  - `format` (`'json' | 'rag'`, default `'json'`)
- **200 OK (JSON):**
  ```json
  {
    "success": true,
    "message": "Notifications loaded.",
    "data": {
      "notifications": [
        {
          "id": "66666666-6666-4666-8666-666666666661",
          "text": "PT Session Reminder — You have a PT session at 2:00 PM.",
          "time": "2026-12-28T08:00:00.000Z",
          "unread": true,
          "type": "SYSTEM",
          "metadata": { "severity": "INFO" }
        }
      ],
      "total": 1
    },
    "meta": {
      "total": 1,
      "page": 1,
      "limit": 20,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    },
    "requestId": "uuid-v4"
  }
  ```
- **200 OK (`?format=rag`):** `Content-Type: text/markdown; charset=utf-8`.
- **Errors:** `400 VALIDATION.DTO.FAILED`, `401 TRAINER_NOTIFICATIONS.AUTH.REQUIRED`, `403 TENANT.CONTEXT.MISSING`.

### 2. `PATCH /api/v1/trainer/trainer_notifications/read-all`
- **Auth:** Bearer JWT (`@Roles(UserRole.TRAINER)`)
- **Required Header:** `Idempotency-Key` (or `X-Idempotency-Key`), RFC-4122 UUIDv4
- **200 OK:** `{ "success": true, "message": "All notifications marked as read.", "data": null, "requestId": "uuid-v4" }` (`X-Cache: IDEMPOTENCY_HIT` on replay).

### 3. `PATCH /api/v1/trainer/trainer_notifications/:id/read`
- **Auth:** Bearer JWT (`@Roles(UserRole.TRAINER)`)
- **Required Header:** `Idempotency-Key` (or `X-Idempotency-Key`), RFC-4122 UUIDv4
- **Path Param:** `:id` UUID (`ParseUUIDPipe`)
- **200 OK:** `{ "success": true, "message": "Notification marked as read.", "data": { ...TrainerNotificationItem }, "requestId": "uuid-v4" }` (`X-Cache: IDEMPOTENCY_HIT` on replay).
- **Errors:** `400` invalid UUID, `401`, `403`, `404 TRAINER_NOTIFICATIONS.ITEM.NOT_FOUND`, `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.

### 4. WebSocket Subscription Path Note
- Frontend `TRAINER_ACCOUNT_NOTIFICATIONS_API.WS_ENDPOINT = '/trainer/trainer_notifications/ws'` is a Socket.IO client registry key (`getTrainerInfrastructureSocket(path)` attaches to the host shared Socket.IO connection for `'notification.received'`), not an HTTP REST endpoint.

## Emitted Domain Events (Transactional Outbox -> Redis Streams)
- `TRAINER_NOTIFICATIONS.NOTIFICATION.READ` (v1) — payload `{ notificationId, recipientUserId }`
- `TRAINER_NOTIFICATIONS.NOTIFICATION.READ_ALL` (v1) — payload `{ recipientUserId, updatedCount }`
