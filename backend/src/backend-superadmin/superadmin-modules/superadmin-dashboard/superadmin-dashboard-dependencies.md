# superadmin-dashboard — Domain Dependencies

| Submodule            | Owned Tables (`MASTER_DB`) | Authorized Read-Only Same-DB Tables                                                             | Events |
| -------------------- | -------------------------- | ----------------------------------------------------------------------------------------------- | ------ |
| `dashboard-overview` | None (read-only)           | `platform_gyms`, `platform_saas_subscriptions`, `platform_saas_plans`, `platform_saas_invoices` | None   |
