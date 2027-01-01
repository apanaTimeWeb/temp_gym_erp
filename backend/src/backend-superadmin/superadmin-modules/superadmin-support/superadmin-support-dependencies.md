# superadmin-support — Cross-Domain & Event Dependencies Map (Rule 49)

- **Events Emitted (`support-tickets-management`):** `SUPERADMIN.SUPPORT_TICKET.{UPDATED,REPLIED,ASSIGNED,CLOSED}`.
- **Same-DB Read-Only Joins:** `platform_gyms` (`gym_name`), `users` (`id`, `email`, `full_name` for assignee lookup/display).
- **Physical Same-DB FKs:** `FK_plat_tickets_gyms_gym_id`, `FK_plat_tickets_users_user_id`, `FK_plat_tkt_msgs_ticket_id`.
- **Downstream Read-Only Consumers of `platform_support_tickets`:** `analytics-reports-health` (Unit 08), `gyms-detail` (Unit 19).
