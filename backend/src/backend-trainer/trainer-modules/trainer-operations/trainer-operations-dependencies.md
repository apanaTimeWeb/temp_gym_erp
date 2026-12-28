# Trainer Operations — Dependencies Map (`Rule 49`)

- `operations-weekly-availability` owns `TENANT_DB.trainer_availability` (`1766480760000`) and reads `staff`, `trainer_leave_requests`. Emits `TRAINER_AVAILABILITY.SCHEDULE.UPDATED`.
- `operations-trainer-attendance` owns `NONE` (uses `admin-attendance`-owned `TENANT_DB.attendance_records`, reads `staff`, `members`, `branches`, `pt_assignments`). Emits `TRAINER_ATTENDANCE.STAFF.CHECKED_IN`, `TRAINER_ATTENDANCE.STAFF.CHECKED_OUT`, `TRAINER_ATTENDANCE.RECORD.CREATED`.
- `operations-member-attendance` owns `NONE` (uses `admin-attendance`-owned `TENANT_DB.attendance_records`, reads `staff`, `members`, `branches`, `pt_assignments`). Emits `TRAINER_MEMBER_ATTENDANCE.RECORD.CREATED`, `TRAINER_MEMBER_ATTENDANCE.RECORD.CHECKED_OUT`.
- `operations-leave-requests` owns `TENANT_DB.trainer_leave_requests` (`1766480700000`) and reads `staff`. Emits `TRAINER_LEAVES.LEAVE.CREATED`, `TRAINER_LEAVES.LEAVE.WITHDRAWN`.
- Sibling module imports: `NONE`.
