# support-tickets-management — API Contract

| Method | Path | Auth | Idempotency | Request | Response (`data`) | Errors |
| --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/tickets` | `SUPERADMIN` | No | `?page=&limit=&search=&status=&priority=&format=rag` | `SupportTicketWire[]` + `meta` | `400`, `401`, `403` |
| `GET` | `/api/v1/superadmin/tickets/:id` | `SUPERADMIN` | No | `?format=rag` optional | `SupportTicketWire` (`messages[]`) | `400`, `401`, `403`, `404` |
| `PATCH` | `/api/v1/superadmin/tickets/:id` | `SUPERADMIN` | Required | `{ subject?, description?, status?, priority? }` | `SupportTicketWire` | `400`, `401`, `403`, `404`, `409` |
| `POST` | `/api/v1/superadmin/tickets/:id/reply` | `SUPERADMIN` | Required | `{ replyText, isInternalNote?, statusOnReply? }` | `SupportTicketWire` | `400`, `401`, `403`, `404`, `409` |
| `POST` | `/api/v1/superadmin/tickets/:id/close` | `SUPERADMIN` | Required | none | `SupportTicketWire` | `400`, `401`, `403`, `404`, `409` |
| `POST` | `/api/v1/superadmin/tickets/:id/assign` | `SUPERADMIN` | Required | `{ assignee }` (UUID or email) | `SupportTicketWire` | `400`, `401`, `403`, `404`, `409` |
