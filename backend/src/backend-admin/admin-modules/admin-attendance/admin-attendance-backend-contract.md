# Domain: `admin-attendance` — Backend Contract Index

## Mounted Routes (`attendance-dashboard`)
- `GET /api/v1/admin/attendance/records`
- `GET /api/v1/admin/attendance/summary`
- `GET /api/v1/admin/attendance/trend`
- `GET /api/v1/admin/attendance/branch-references`
- `GET /api/v1/admin/attendance/staff-records`
- `GET /api/v1/admin/attendance/staff-options`
- `POST /api/v1/admin/attendance/staff-records` (`Idempotency-Key` UUIDv4)
- `PATCH /api/v1/admin/attendance/staff-records/:id` (`Idempotency-Key` UUIDv4)

## Mounted Routes (`attendance-reports`)
- `GET /api/v1/admin/reports/attendance`
- `GET /api/v1/admin/reports/attendance/branch-references`
