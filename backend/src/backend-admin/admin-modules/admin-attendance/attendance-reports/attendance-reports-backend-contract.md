# Attendance Reports — Backend API Contract

## `GET /api/v1/admin/reports/attendance`
- **Query:** `from` (`YYYY-MM-DD`, required), `to` (`YYYY-MM-DD`, required, span `<= 366d`), `branchId?` (RFC UUID or `all`), `format?` (`json|rag`)
- **Response (`200 OK`):** `{ success: true, message, data: { attendanceSummary, attendanceHeatmap }, requestId }` (or `text/markdown` when `format=rag`)

## `GET /api/v1/admin/reports/attendance/branch-references`
- **Query:** `format?` (`json|rag`)
- **Response (`200 OK`):** `{ success: true, message, data: { items: [{ id, name }] }, requestId }` (or `text/markdown` when `format=rag`)

## Errors
`ATTENDANCE_REPORTS.AUTH.UNAUTHENTICATED` (`401`), `ATTENDANCE_REPORTS.ID.INVALID` (`400`), `ATTENDANCE_REPORTS.DATES.INVALID` (`400`), `ATTENDANCE_REPORTS.BRANCH.NOT_FOUND` (`404`), `ATTENDANCE_REPORTS.QUERY.FAILED` (`500`).
