# superadmin-gyms — Cross-Domain & Event Dependencies Map (Rule 49)

- **Cross-DB FK Resolved:** Adds `FK_auth_utm_plat_gyms_gym_id` (`auth_user_tenant_memberships.gym_id -> platform_gyms.id`) in `1766477140000`.
- **Events Emitted:** `SUPERADMIN.GYM.CREATED`, `SUPERADMIN.GYM.UPDATED`, `SUPERADMIN.GYM.STATUS_CHANGED`, `SUPERADMIN.GYM.PROVISION_TRANSITIONED`, `SUPERADMIN.GYM.DELETED`.
- **Pending Wave 2B/2C Joins:** `platform_saas_subscriptions`, `platform_saas_invoices`, `platform_usage_meters`, `platform_support_tickets` (zero fabricated data emitted in `gyms-detail` meanwhile).
