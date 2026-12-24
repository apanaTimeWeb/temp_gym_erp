# AI Repair Scope — `admin-attendance/attendance-reports`

- **Owned Path:** `backend/src/backend-admin/admin-modules/admin-attendance/attendance-reports`
- **Read-Only Contract:** `frontend/src/app/frontend_admin/admin_attendance/attendance_reports`
- **Owned Routes (2):** `GET /api/v1/admin/reports/attendance`, `GET /api/v1/admin/reports/attendance/branch-references`
- **Owned Tables:** NONE (read-only consumer of `TENANT_DB.attendance_records` and `TENANT_DB.branches`)
- **Host Wiring Updated:** `admin-attendance.module.ts`, `endpoint-sla.registry.ts`
- **Blocked Contract Noted:** `EXPORT: '/admin/reports/attendance/export'` remains honestly disabled in FE (`BINARY_EXPORT_CONTRACT_UNVERIFIED`); async exports are owned by `admin-data-export/data-export-requests` (`FCR-096`).
- **Exclusions:** Zero frontend edits, zero sibling module imports/writes, zero duplicate DDL, zero Selenium/E2E/API testing.
