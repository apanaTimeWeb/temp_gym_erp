# Forbidden Actions — `manager-attendance` Domain Root
1. Zero business logic in domain root.
2. Zero duplicate DDL ownership of `TENANT_DB.attendance_records` (owned by `admin-attendance/attendance-dashboard`, Rule 39A).
3. Zero `.forRoot()` or barrels.
