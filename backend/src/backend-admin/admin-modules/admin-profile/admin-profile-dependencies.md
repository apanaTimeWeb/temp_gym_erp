# Domain Dependencies: `admin-profile`

| Sub-module | Owned Tables | Authoritative Tables Used | Core Contracts | Sibling DI |
|---|---|---|---|---|
| `profile-overview` | None (`0` migrations) | `MASTER_DB.{users,auth_user_tenant_memberships,auth_device_sessions,auth_refresh_tokens,auth_push_devices,events_outbox,audit_logs}`, `TENANT_DB.branches` (read-only) | `6/7` host infra | None (0) |
