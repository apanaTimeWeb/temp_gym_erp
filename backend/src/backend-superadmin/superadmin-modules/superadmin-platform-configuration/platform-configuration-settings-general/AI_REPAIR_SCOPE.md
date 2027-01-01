# AI_REPAIR_SCOPE — `platform-configuration-settings-general`

- **Role:** `superadmin`
- **Domain:** `superadmin-platform-configuration`
- **Submodule:** `platform-configuration-settings-general`
- **FE Pair:** `frontend/src/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general`
- **DB:** `MASTER_DB` (`platform_settings` — owner)
- **Routes:** `GET /api/v1/superadmin/settings`, `GET /api/v1/superadmin/settings/governance`, `PATCH /api/v1/superadmin/settings/:id`
- **Exports:** strictly `[]` (zero cross-submodule imports/exports)
- **Outbox Events:** `SUPERADMIN.PLATFORM_SETTING.UPDATED`
- **Security Invariant:** Sensitive keys (`SECRET|TOKEN|PASSWORD|PASSWD|API[_-]?KEY|PRIVATE[_-]?KEY|CREDENTIAL` or `is_sensitive=true`) store AES-256-GCM ciphertext ONLY in `value_encrypted`; wire/idempotency/audit/outbox/RAG outputs NEVER contain plaintext or ciphertext.
