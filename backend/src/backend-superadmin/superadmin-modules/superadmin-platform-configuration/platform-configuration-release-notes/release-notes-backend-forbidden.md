# platform-configuration-release-notes — Forbidden Violations

- **Rule 0A.2 / 39A (P0):** Never write to `platform_feature_flags` or duplicate its DDL (owned by sibling `platform-configuration-features-management`).
- **Rule 0A.2 (P0):** Never add `exports:` on the leaf module or domain aggregator.
- **Rule 84 (P0):** Never create `common/`, `shared/`, or barrel `index.ts` files.
- **Rule 103 (P0):** Never omit `@Idempotent()` or `FOR UPDATE` locking on create/update/delete.
- **Contract Parity (P0):** Never return `{}` instead of `null` on `DELETE /:id` (`SuperadminPlatformConfigurationFeaturesDeleteDataSchema = z.null()`).
- **Rule 30 (P0):** Never dump full raw markdown bodies into `audit_logs`.
