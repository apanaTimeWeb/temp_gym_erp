# AI_REPAIR_SCOPE — `admin-attendance/attendance-dashboard`

- **Role:** `admin`
- **Domain:** `admin-attendance`
- **Submodule:** `attendance-dashboard`
- **Database Ownership:** `TENANT_DB.attendance_records` (base migration `1766478840000`, additive forward migration `1766481300000-AdminAttendance-AddDashboardMetadataAndConstraints.ts`)
- **Read-Only Same-DB Lookups:** `members`, `branches`, `staff`, `member_subscriptions`, `membership_plans`, `tenant_settings`
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`ATTENDANCE.STAFF_RECORD.{CREATED,UPDATED}`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), `admin-attendance/attendance-reports/` (pending)
