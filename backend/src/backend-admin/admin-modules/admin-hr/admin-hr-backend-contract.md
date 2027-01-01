# Domain Contract: `admin-hr`
- Mounts `HrStaffManagementModule` (`/api/v1/admin/hr/staff*`).
- Mounts `HrPerformanceAnalyticsModule` (`GET /api/v1/admin/hr/performance`).
- Emits `HR.STAFF.{CREATED,UPDATED,DELETED,BULK_DEACTIVATED}` (`hr-performance-analytics` is read-only and emits zero events).
- All `2/2` `admin-hr` sub-modules are mounted and verified.
