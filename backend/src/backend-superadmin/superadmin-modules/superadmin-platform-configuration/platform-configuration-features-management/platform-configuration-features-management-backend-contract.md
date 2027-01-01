# platform-configuration-features-management — API & Event Contract

- Routes (`/api/v1/superadmin/features`):
  - `GET /` (`{ flags, notes }`, `?format=rag`)
  - `GET /tenants` (`{ id, name, plan }[]`, static route)
  - `GET /flags/:id/history` (`{ id, action, user, timestamp }[]`)
  - `POST /flags` (`@Idempotent()`, `201`, `FeatureFlag`)
  - `PATCH /flags/:id` (`@Idempotent()`, `200`, `FeatureFlag`)
  - `POST /flags/:id/toggle` (`@Idempotent()`, `200`, `FeatureFlag`)
  - `DELETE /flags/:id` (`@Idempotent()`, `200`, `data: null`)
- Role: `SUPERADMIN` (`@ApiBearerAuth('jwt')`, explicit `@CurrentUser()` `401` guard).
- Owned Table: `MASTER_DB.platform_feature_flags` (zero new DDL).
- Same-DB Read-Only Joins: `platform_release_notes`, `platform_gyms`, `audit_logs`, `users` (`full_name` only).
- Emitted Events: `SUPERADMIN.FEATURE_FLAG.{CREATED,UPDATED,TOGGLED,DELETED}`.
- Non-Owned Routes (intentionally excluded): `POST/PATCH/DELETE /superadmin/features/notes` (write owner = sibling `platform-configuration-release-notes`).
