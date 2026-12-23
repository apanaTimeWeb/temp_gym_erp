# platform-configuration-release-notes — API & Event Contract

- `GET /api/v1/superadmin/release-notes` -> `{ flags, notes }` (`?format=rag` escaped).
- `POST /api/v1/superadmin/release-notes` (`@Idempotent()`, `201`) -> `ReleaseNote`.
- `PATCH /api/v1/superadmin/release-notes/:id` (`@Idempotent()`, `200`) -> `ReleaseNote`.
- `DELETE /api/v1/superadmin/release-notes/:id` (`@Idempotent()`, `200`) -> `data: null`.
- Role: `SUPERADMIN` (`@ApiBearerAuth('jwt')`, `@CurrentUser()` `401` guard).
- Owned Table: `MASTER_DB.platform_release_notes` (zero new DDL).
- Same-DB Read-Only Join: `platform_feature_flags`.
- Events Emitted: `SUPERADMIN.RELEASE_NOTE.{CREATED,UPDATED,DELETED}`.
