# AI Repair Scope — `attendance-tracking`
- **Role:** `manager` | **Domain:** `manager-attendance` | **Submodule:** `attendance-tracking`
- **Writable Scope:** `src/backend-manager/manager-modules/manager-attendance/attendance-tracking/**`
- **Shared Host Wiring Only:** `backend-manager.module.ts`, `manager-attendance.module.ts`, `src/core/event-registry.constants.ts`
- **Table Ownership (Rule 39A):** Authorized same-DB access to `TENANT_DB.attendance_records` (DDL owned by `admin-attendance/attendance-dashboard`) + read-only lookups on `members`, `staff`, `member_subscriptions`, `membership_plans`, `tenant_settings`.
- **API Base:** `/api/v1/manager/attendance`
- **Rule 0I Exec TS Count:** `18` (5–20 target; zero barrels, zero sibling imports)
