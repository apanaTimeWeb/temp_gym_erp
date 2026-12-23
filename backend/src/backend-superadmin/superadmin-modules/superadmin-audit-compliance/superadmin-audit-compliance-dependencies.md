# superadmin-audit-compliance — Domain Dependencies

| Submodule                                | Owned Tables | Authorized Read-Only Same-DB Tables (`MASTER_DB`)                                                                | Events           |
| ---------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------- |
| `audit-compliance-dashboard`             | None         | `platform_gyms`, `platform_saas_subscriptions`, `platform_custom_domains`, `platform_settings` (zero TS imports) | None (read-only) |
| `audit-compliance-global-audit-overview` | None         | `audit_logs` (immutable), `users` (`full_name` only, `id::text = actor_id`), `platform_gyms` (zero TS imports)   | None (read-only) |
