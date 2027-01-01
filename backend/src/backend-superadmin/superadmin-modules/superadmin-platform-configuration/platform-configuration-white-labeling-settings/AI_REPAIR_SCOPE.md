# AI_REPAIR_SCOPE — `platform-configuration-white-labeling-settings`

- **Role:** `superadmin`
- **Domain:** `superadmin-platform-configuration`
- **Submodule:** `platform-configuration-white-labeling-settings`
- **FE Pair:** `frontend/src/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings`
- **DB:** `MASTER_DB` (`platform_custom_domains` owner; read-only `INNER JOIN platform_gyms.gym_name`)
- **Routes:** `GET /api/v1/superadmin/white-labeling/domains`, `PATCH /api/v1/superadmin/white-labeling/domains/:id/status`
- **Exports:** strictly `[]` (zero cross-submodule imports/exports)
- **Outbox Events:** `SUPERADMIN.CUSTOM_DOMAIN.STATUS_UPDATED`
