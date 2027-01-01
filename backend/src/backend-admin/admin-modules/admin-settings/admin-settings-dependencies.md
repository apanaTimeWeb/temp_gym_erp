# Domain Dependencies: `admin-settings`

| Sub-module | Owned Table | Read-Only Tables | Core Contracts | Sibling Injections |
|---|---|---|---|---|
| `settings-management` | `TENANT_DB.tenant_settings` | `TENANT_DB.tenant_role_permission_overrides`, `MASTER_DB.platform_roles`, `MASTER_DB.platform_permissions`, `MASTER_DB.platform_role_permissions`, `MASTER_DB.platform_gyms` | 7/7 host infra services | None (0) |
