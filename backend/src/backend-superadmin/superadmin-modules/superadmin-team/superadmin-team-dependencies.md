# superadmin-team — Cross-Domain & Event Dependencies Map (Rule 49)

- Reads active `SUPERADMIN` accounts from `MASTER_DB.users` + `auth_user_tenant_memberships` via local WET SQL.
- Emits `SUPERADMIN.TEAM.ALERT_PREFERENCES_UPDATED` via `events_outbox`.
