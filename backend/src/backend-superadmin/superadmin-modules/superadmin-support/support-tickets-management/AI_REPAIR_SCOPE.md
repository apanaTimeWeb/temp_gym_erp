# AI_REPAIR_SCOPE — `support-tickets-management`

- **Role:** `superadmin`
- **Domain:** `superadmin-support` (`1/1`)
- **Submodule:** `support-tickets-management`
- **FE Pair:** `frontend/src/app/frontend_superadmin/superadmin_support/support_tickets_management`
- **DB:** `MASTER_DB` (`platform_support_tickets` & `platform_support_ticket_messages` owner; read-only `platform_gyms.gym_name`, `users.{id,email,full_name}`)
- **Routes:** `GET /api/v1/superadmin/tickets`, `GET /:id`, `PATCH /:id`, `POST /:id/reply`, `POST /:id/close`, `POST /:id/assign`
- **Exports:** strictly `[]` on leaf & aggregator
- **Outbox Events:** `SUPERADMIN.SUPPORT_TICKET.{UPDATED,REPLIED,ASSIGNED,CLOSED}`
