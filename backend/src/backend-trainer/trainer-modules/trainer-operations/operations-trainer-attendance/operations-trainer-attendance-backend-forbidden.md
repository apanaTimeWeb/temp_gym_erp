# Operations Trainer Attendance — Forbidden Directives

1. **Never duplicate `attendance_records` entity or migration DDL.** Single owner is `admin-attendance/attendance-dashboard` (`1766478840000` + `1766481300000`). *(Rule 39A)*
2. **Never allow a trainer to view, check in, or check out another staff member's `staffId`.** Always enforce `staffId === ownStaff.id` (`403 FORBIDDEN`). *(Rule 14, 15)*
3. **Never write unmapped `'Self'` into `attend_checkin_method_enum`.** Only `QR | MANUAL | BIOMETRIC` exist in PostgreSQL. *(Rule 95)*
4. **Never expose raw member or staff phone numbers in list, lookup, audit, or RAG responses.** *(Rule 35, 117)*
5. **Never bypass `Idempotency-Key` or `UnitOfWork` outbox/audit writes on check-in/out mutations.** *(Rule 8A, 22, 103)*
6. **Never import sibling trainer sub-modules or place business files in `trainer-operations/` root.** *(Rule 0A.2)*
7. **Never hard-delete `attendance_records` or omit `gym_id` / `deleted_at IS NULL` predicates.** *(Rule 0G, 29)*
