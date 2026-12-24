# Domain Contract: `admin-security`

- Mounts `SecurityPermissionsManagementModule` (`/api/v1/admin/permissions/*`).
- Mounts `SecurityAuditLogsExplorerModule` (`GET /api/v1/admin/audit-logs{,/kpis,/actors,/:id}`, read-only `MASTER_DB.audit_logs`).
- Emits `PERMISSIONS.STAFF.OVERRIDE_UPDATED` and `PERMISSIONS.STAFF.RESET`.
