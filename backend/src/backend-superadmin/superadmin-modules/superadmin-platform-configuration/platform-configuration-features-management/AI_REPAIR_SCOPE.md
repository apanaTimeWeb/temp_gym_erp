# AI_REPAIR_SCOPE — `platform-configuration-features-management`

- **Role:** `superadmin`
- **Domain:** `superadmin-platform-configuration`
- **Database:** `MASTER_DB` (`platform_feature_flags` owner; read-only same-DB projections of `platform_release_notes`, `platform_gyms`, `audit_logs`, `users`)
- **Permitted Edits:** Only inside `platform-configuration-features-management/`, domain root aggregator docs/module, and approved host registries (`backend-superadmin.module.ts`, `event-registry.constants.ts`, `endpoint-sla.registry.ts`).
- **Forbidden Edits:** Direct writes or DDL on `platform_release_notes` (owned by sibling `platform-configuration-release-notes`) or `platform_gyms` (owned by `superadmin-gyms`).
