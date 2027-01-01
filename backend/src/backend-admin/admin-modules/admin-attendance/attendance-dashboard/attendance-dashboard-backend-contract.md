# Attendance Dashboard — Backend Contract

## Endpoints
1. `GET /api/v1/admin/attendance/records?page=&limit=&branchId=&search=&status=&dateRange=&startDate=&endDate=&format={json|rag}` -> `ApiResponse<MemberAttendanceWire[]>` + `PaginationMeta`
2. `GET /api/v1/admin/attendance/summary?branchId=&dateRange=&startDate=&endDate=&format={json|rag}` -> `ApiResponse<AttendanceSummaryWire>`
3. `GET /api/v1/admin/attendance/trend?branchId=&dateRange=&startDate=&endDate=&format={json|rag}` -> `ApiResponse<AttendanceTrendPointWire[]>`
4. `GET /api/v1/admin/attendance/branch-references?format={json|rag}` -> `ApiResponse<{ items: AttendanceBranchRefWire[] }>`
5. `GET /api/v1/admin/attendance/staff-records?page=&limit=&search=&role=&branchName=&status=&date=&format={json|rag}` -> `ApiResponse<{ items: StaffAttendanceWire[]; counts }>` + `PaginationMeta`
6. `GET /api/v1/admin/attendance/staff-options?format={json|rag}` -> `ApiResponse<StaffOptionWire[]>`
7. `POST /api/v1/admin/attendance/staff-records` (`Idempotency-Key` UUIDv4) -> `201 ApiResponse<StaffAttendanceWire>`
8. `PATCH /api/v1/admin/attendance/staff-records/:id` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<StaffAttendanceWire>`

## Canonical Enums (Rule 95)
- `dateRange`: `TODAY | YESTERDAY | THIS_WEEK | THIS_MONTH | LAST_MONTH | THIS_YEAR | CUSTOM`
- `status` (member): `PRESENT | ABSENT | LATE` (filter `ALL`)
- `status` (staff): `PRESENT | LATE | ON_LEAVE` (filter `ALL`)
- `role`: `MANAGER | SENIOR_TRAINER | TRAINER | FRONT_DESK | MAINTENANCE` (filter `ALL | MANAGER | STAFF`)
- `shift`: `MORNING | EVENING | GENERAL`
- `sessionType`: `GENERAL | PT | CLASS`, `checkInMethod`: `QR | MANUAL | BIOMETRIC`
