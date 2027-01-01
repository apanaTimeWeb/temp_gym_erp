# superadmin-platform-configuration — Cross-Domain & Event Dependencies Map (Rule 49)

- **Events Emitted (`features-management`):** `SUPERADMIN.FEATURE_FLAG.{CREATED,UPDATED,TOGGLED,DELETED}`.
- **Same-DB Read-Only Joins (`features-management`):** `platform_release_notes` (sibling-owned write), `platform_gyms` (`superadmin-gyms`), `audit_logs`, `users` (`full_name` only).
- **Physical Same-DB FK:** `FK_plat_ff_gyms_gym_id` (`platform_feature_flags.gym_id -> platform_gyms.id`), `FK_plat_int_keys_gyms_gym_id` (`platform_integration_api_keys.gym_id -> platform_gyms.id`).
- **Events Emitted (`integrations-management`):** `SUPERADMIN.INTEGRATION_KEY.CREATED`.
- **Same-DB Read-Only Joins (`integrations-management`):** `platform_gyms` (`id`, `gym_name`), `events_outbox` (`WEBHOOK.%` / `SUPERADMIN.INTEGRATION%`).
- **Events Emitted (`release-notes`):** `SUPERADMIN.RELEASE_NOTE.{CREATED,UPDATED,DELETED}`.
- **Same-DB Read-Only Join (`release-notes`):** `platform_feature_flags` (combined GET response; zero writes).
- **Events Emitted (`settings-general`):** `SUPERADMIN.PLATFORM_SETTING.UPDATED`.
- **Downstream Read-Only Consumers of `platform_settings`:** `audit-compliance-dashboard` (Unit 09, `default_tax_rate.taxRate`), `billing-invoices-management` (Unit 12, `invoice_recovery_policy`).
- **Events Emitted (`white-labeling-settings`):** `SUPERADMIN.CUSTOM_DOMAIN.STATUS_UPDATED`.
- **Same-DB Read-Only Join (`white-labeling-settings`):** `platform_gyms` (`gym_name` only; physical FK `FK_plat_domains_gyms_gym_id`).
- **Downstream Read-Only Consumer of `platform_custom_domains`:** `audit-compliance-dashboard` (Unit 09, counts `PENDING`/`FAILED`).
