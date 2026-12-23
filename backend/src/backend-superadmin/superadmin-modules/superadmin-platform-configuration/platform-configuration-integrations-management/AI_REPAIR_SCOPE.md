# AI_REPAIR_SCOPE — `platform-configuration-integrations-management`

- **Role:** `superadmin`
- **Domain:** `superadmin-platform-configuration`
- **Database:** `MASTER_DB` (owns `platform_integrations` and `platform_integration_api_keys`; read-only same-DB joins on `platform_gyms` and `events_outbox`)
- **Security Critical:** SHA-256 hash-only key storage; NEVER persist plaintext `secretKey` in DB, `audit_logs`, `events_outbox`, or `idempotency_keys.response_body` (`Rule 52`).
