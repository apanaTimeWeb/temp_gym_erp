# superadmin-gyms — Cross-Domain & Event Dependencies Map (Rule 49)

- **Cross-DB FK Resolved:** Adds `FK_auth_utm_plat_gyms_gym_id` (`auth_user_tenant_memberships.gym_id -> platform_gyms.id`) in `1766477140000`.
- **Events Emitted:** `SUPERADMIN.GYM.CREATED`, `SUPERADMIN.GYM.UPDATED`, `SUPERADMIN.GYM.STATUS_CHANGED`, `SUPERADMIN.GYM.OWNER_EMAIL_REQUESTED`, `SUPERADMIN.GYM.PROVISION_TRANSITIONED`, `SUPERADMIN.GYM.DELETED`.
- **Live Same-DB Read in `gyms-directory`:** `platform_saas_plans` (`is_active = true`, `deleted_at IS NULL`, `ANNUAL / 12`).
- **Live Cross-Domain Reads in `gyms-detail`:** `platform_saas_subscriptions`, `platform_saas_plans`, `platform_saas_invoices`, `platform_usage_meters`, `platform_support_tickets` (`deleted_at IS NULL`, fan-out-free parallel reads).
