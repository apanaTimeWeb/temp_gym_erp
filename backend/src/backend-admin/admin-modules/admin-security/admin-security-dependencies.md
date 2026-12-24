# Domain Dependencies: `admin-security`

| Sub-module | Owned Tables | Read-Only Tables | Core Contracts | Sibling Injections |
|---|---|---|---|---|
| `security-permissions-management` | `tenant_role_permission_overrides`, `tenant_staff_permission_overrides` | `TENANT_DB.staff`, `MASTER_DB.platform_roles`, `MASTER_DB.platform_permissions`, `MASTER_DB.platform_role_permissions` | 6/7 host infra services | None (0) |
| `security-audit-logs-explorer` | None (read-only) | `MASTER_DB.audit_logs` | 3/7 (`TenantContextService`, `MasterDataSourceProvider`, `RedisCacheService`) | None (0) |
