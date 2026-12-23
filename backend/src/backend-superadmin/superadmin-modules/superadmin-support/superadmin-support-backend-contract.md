# superadmin-support — Master Domain Contract

| Method | Path | Owner | Role | Notes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/tickets` | `support-tickets-management` | `SUPERADMIN` | Paginated + wildcard-safe search + `?format=rag` |
| `GET` | `/api/v1/superadmin/tickets/:id` | `support-tickets-management` | `SUPERADMIN` | Includes `messages[]` + `?format=rag` |
| `PATCH` | `/api/v1/superadmin/tickets/:id` | `support-tickets-management` | `SUPERADMIN` | `@Idempotent()`, `FOR UPDATE` |
| `POST` | `/api/v1/superadmin/tickets/:id/reply` | `support-tickets-management` | `SUPERADMIN` | `@Idempotent()`, child message row |
| `POST` | `/api/v1/superadmin/tickets/:id/close` | `support-tickets-management` | `SUPERADMIN` | `@Idempotent()`, computes `resolution_time_minutes` |
| `POST` | `/api/v1/superadmin/tickets/:id/assign` | `support-tickets-management` | `SUPERADMIN` | `@Idempotent()`, resolves active `users` row |
