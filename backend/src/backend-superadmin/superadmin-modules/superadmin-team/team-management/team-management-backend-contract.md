# team-management — API & Event Contract

- `GET /api/v1/superadmin/team` (`SUPERADMIN`, `AUTHENTICATED_READ`) -> `{ users, roles, alerts }`
- `PATCH /api/v1/superadmin/team/alerts` (`SUPERADMIN`, `AUTHENTICATED_WRITE`) -> `data: null`
- Tables Owned: `platform_roles`, `platform_permissions`, `platform_role_permissions`, `platform_team_alert_preferences`
- Event: `SUPERADMIN.TEAM.ALERT_PREFERENCES_UPDATED`
