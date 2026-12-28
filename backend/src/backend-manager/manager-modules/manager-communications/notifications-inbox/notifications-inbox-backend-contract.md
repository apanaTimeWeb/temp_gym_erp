# Notifications Inbox — Frozen Backend Contract

## HTTP Endpoints
- `GET /api/v1/manager/notifications` -> `ApiSuccess<{ notifications: NotifInboxWire[]; total: number }>` + `meta: PaginationMeta` (`?format=rag`)
- `GET /api/v1/manager/notifications/kpis` -> `ApiSuccess<NotifInboxKpiWire>` (`?format=rag`)
- `PATCH /api/v1/manager/notifications/read-all` -> `200 OK` `ApiSuccess<null>` (`Idempotency-Key` UUIDv4 mandatory)
- `PATCH /api/v1/manager/notifications/:id/read` -> `200 OK` `ApiSuccess<null>` (`Idempotency-Key` UUIDv4 mandatory)
- `DELETE /api/v1/manager/notifications/:id` -> `200 OK` `ApiSuccess<null>` (`Idempotency-Key` UUIDv4 mandatory, soft-delete)

## Error Codes
- `COMM.NOTIFICATION.UNAUTHENTICATED` (`401`)
- `COMM.NOTIFICATION.INVALID_ID` (`400`)
- `COMM.NOTIFICATION.NOT_FOUND` (`404`)
- `COMM.NOTIFICATION.QUERY_FAILED` (`500`)
- `COMM.NOTIFICATION.MUTATION_FAILED` (`500`)

## Durable Outbox Events
- `COMM.NOTIFICATION.READ`
- `COMM.NOTIFICATION.READ_ALL`
- `COMM.NOTIFICATION.DELETED`
