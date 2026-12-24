# AI Repair Scope — `admin-data-export/data-export-requests`

- **Owned Path:** `backend/src/backend-admin/admin-modules/admin-data-export/data-export-requests`
- **Read-Only Contract:** `frontend/src/app/frontend_admin/admin_data_export/data_export_requests`
- **Owned Route (1):** `POST /api/v1/admin/data-export/requests` (`202 Accepted`, `Idempotency-Key` required)
- **Owned Table (1):** `TENANT_DB.data_export_requests` (`DataExportRequestEntity`, registered at `tenant-entities.registry.ts:96`)
- **Base Migration (untouched):** `1766479560000-AdminDataExport-CreateExportRequestsTable.ts`
- **Additive Forward Migration (#64):** `1766482020000-AdminDataExport-AddRequestMetadataAndConstraints.ts`
- **Read-Only Same-DB Lookup:** `branches` (strictly scoped by `gym_id` + `deleted_at IS NULL`)
- **Host Wiring Updated:** `admin-data-export.module.ts`, `backend-admin.module.ts`, `event-registry.constants.ts`, `endpoint-sla.registry.ts`, `tenant-runtime-migrations.registry.ts`
- **Exclusions:** Zero frontend edits, zero sibling module imports/writes, zero fake `downloadUrl`/`fileContent`, zero Selenium/E2E/API testing.
