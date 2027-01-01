# Frozen API & Event Contract — `attendance-tracking`
- `GET /api/v1/manager/attendance?page=1&limit=10&search=&date=&range=&startDate=&endDate=&month=&status=PRESENT|LATE|LEAVE|ABSENT&type=&format=json|rag` -> `{ attendances, total }` + `meta: PaginationMeta` (`date` overrides `range`/`startDate`/`endDate`/`month`; items include UUID `memberId`/`staffId` and `'LATE'` status)
- `GET /api/v1/manager/attendance/stats?range=today|yesterday|this_week|this_month|last_month|last_3_months|this_year&format=json|rag` -> `{ totalCheckIns, memberCheckIns, staffCheckIns }`
- `GET /api/v1/manager/attendance/history?userId=uuid&type=MEMBER|STAFF&month=YYYY-MM&format=json|rag` -> `AttendanceWire[]`
- `GET /api/v1/manager/attendance/members?search=&status=&limit=100&format=json|rag` -> `{ members }` (supports exact UUID QR match; phone masked)
- `GET /api/v1/manager/attendance/staff?search=&status=&limit=100&format=json|rag` -> `{ staff }` (phone masked, excludes `TERMINATED`)
- `POST /api/v1/manager/attendance` (`Idempotency-Key`) -> `201 AttendanceWire` (`409 ATTENDANCE.RECORD.DUPLICATE`)
- `POST /api/v1/manager/attendance/checkout/:id` (`Idempotency-Key`) -> `200 AttendanceWire` (`409 ALREADY_CHECKED_OUT` / `NOT_CHECKED_IN`)
- Events: `ATTENDANCE.RECORD.MARKED`, `ATTENDANCE.RECORD.CHECKED_OUT`
