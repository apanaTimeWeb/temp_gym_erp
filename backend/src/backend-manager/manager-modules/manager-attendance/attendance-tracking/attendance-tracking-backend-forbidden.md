# Forbidden Actions — `attendance-tracking`
1. Never duplicate `AttendanceRecordEntity` or `attendance_records` DDL here (owned by `admin-attendance/attendance-dashboard`, Rule 39A).
2. Never trust client-supplied `gymId` or `branchId`; derive `branch_id` from DB owner rows.
3. Never emit raw phone numbers in member/staff lookup JSON or RAG markdown (mask via `maskPhone()`, Rule 35).
4. Never fabricate `lateMinutes` or numeric `memberId`/`staffId` values.
5. Never allow duplicate daily attendance check-ins or double check-outs (`409`).
6. Never introduce barrel `index.ts` files, `.forRoot()`, sibling imports, or `any`/`@ts-ignore`.
