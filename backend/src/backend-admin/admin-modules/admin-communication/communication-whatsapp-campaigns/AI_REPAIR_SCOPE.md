# AI_REPAIR_SCOPE — `admin-communication/communication-whatsapp-campaigns`

- **Role:** `admin`
- **Domain:** `admin-communication`
- **Submodule:** `communication-whatsapp-campaigns`
- **Database Ownership:** `TENANT_DB.{campaign_templates, campaigns, campaign_recipients}` (base migration `1766479500000`, additive forward migration `1766481960000-AdminCommCampaigns-AddTemplateAndDeliveryConstraints.ts`)
- **Read-Only Same-DB Joins:** `members`, `member_subscriptions`, `branches`
- **External Dependency Budget:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`)
- **Zero Sibling Coupling:** `AdminCommunicationModule` mounts all 3 communication submodules cleanly with zero cross-imports.
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only)
