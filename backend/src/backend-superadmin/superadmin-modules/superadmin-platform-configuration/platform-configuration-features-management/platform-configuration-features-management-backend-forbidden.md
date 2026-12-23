# platform-configuration-features-management — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Writing directly to `platform_release_notes` or duplicating its DDL (owned by sibling `platform-configuration-release-notes`, `Rule 0A.2` / `Rule 39A`).
- Adding `exports:` on `PlatformConfigurationFeaturesManagementModule` or `SuperadminPlatformConfigurationModule`.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Security, Privacy & Data Integrity Violations (P0 Failure)
- Returning `users.email`, `platform_gyms.owner_email`, `phone`, or raw `audit_logs.new_value` JSON payloads from `/tenants` or `/flags/:id/history` (`Rule 30` / `Rule 35`).
- Storing canary tenant IDs as unvalidated JSONB arrays instead of FK-protected `platform_feature_flags` override rows (`UQ_plat_ff_key_gym_id`).
- Omitting `@Idempotent()`, `SELECT ... FOR UPDATE`, or `@CurrentUser()` `401` guards on any flag mutation (`Rule 103`).
- Returning `{}` instead of `null` on `DELETE /flags/:id` (breaks FE `SuperadminPlatformConfigurationFeaturesDeleteDataSchema = z.null()`).
