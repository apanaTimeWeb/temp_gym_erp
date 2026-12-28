# Operations Member Attendance — Forbidden Directives

1. **Never duplicate Unit 13's `/trainer/attendance` or `/trainer/trainer_attendance/*` routes inside this module.** Keep dedicated `/trainer/trainer_member_attendance` prefix until FE contract updates. *(Rule 0A.1, zero collision)*
2. **Never duplicate `attendance_records` entity or migration DDL.** Single owner is `admin-attendance/attendance-dashboard`. *(Rule 39A)*
3. **Never allow marking or checking out an unassigned member's attendance record.** Enforce `pt_assignments` / `trainer_id` ownership (`403 FORBIDDEN`). *(Rule 14, 15)*
4. **Never accept `notes > 300` chars or write invalid `session_type`/`check_in_method` enum values.** *(Rule 95, `CHK_attend_notes_len`)*
5. **Never expose raw member phone numbers in list, lookup, audit, outbox, or RAG responses.** *(Rule 35, 117)*
6. **Never bypass `Idempotency-Key` or `UnitOfWork` outbox/audit writes on mutations.** *(Rule 8A, 22, 103)*
7. **Never import sibling trainer sub-modules or place business files in `trainer-operations/` root.** *(Rule 0A.2)*
