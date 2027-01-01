# AI_REPAIR_SCOPE — `platform-configuration-release-notes`

- **Role:** `superadmin`
- **Domain:** `superadmin-platform-configuration`
- **Database:** `MASTER_DB` (owns `platform_release_notes`; read-only same-DB projection of `platform_feature_flags`)
- **Forbidden Edits:** Direct writes or DDL on `platform_feature_flags` (owned by sibling `platform-configuration-features-management`).
