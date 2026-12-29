---
role: manager
domain: manager-attendance
submodule: attendance-tracking
api_base: /api/v1/manager/attendance
table_owner_ref: admin-attendance/attendance-dashboard (TENANT_DB.attendance_records)
exec_ts_files: 18
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Attendance Tracking — Backend Feature Spec (22 Sections)
## 1. Purpose
Records and queries member/staff attendance check-ins, check-outs, KPI stats, calendar history, and member/staff lookup snapshots (including QR scanner lookups).
## 2. 1:1 FE Pairing
Mirrors `frontend_manager/manager_attendance/attendance_tracking/` across all 7 routes under `/api/v1/manager/attendance`.
## 3. Architecture
4-tier `kebab-case`, depth = 1, prefixed `tracking-*` folders, zero barrels (`EXEC_TS_COUNT=18`), concern-split repositories (`read`, `lookup`, `write` per Rule 7).
## 4. Database Ownership (Rule 39A)
Owns ZERO duplicate DDL/entities. `TENANT_DB.attendance_records` entity/DDL stays singly owned by `admin-attendance/attendance-dashboard` (`1766478840000`, `1766481300000`). Mutations execute strictly through `UnitOfWorkService` + `IdempotencyService` + `events_outbox` + `audit_logs`.
## 5. Multi-Tenancy
Physical DB-per-tenant + logical `gym_id` + `deleted_at IS NULL` across every query, join, lock, insert & update. Insert derives `branch_id` strictly from the verified DB owner row (`members.branch_id` / `staff.primary_branch_id`), never client input.
## 6. Endpoints
`GET /`, `GET /stats`, `GET /history`, `GET /members`, `GET /staff`, `POST /`, `POST /checkout/:id` under `/api/v1/manager/attendance`.
## 7. Auth & RBAC
JWT + `@Roles(UserRole.MANAGER)` + `@CurrentUser()` check.
## 8. Validation
`class-validator` trims, civil date regex + calendar rollover guard (`parseCivilDate`), `month` `YYYY-MM`, UUIDs, enum normalization (`LEAVE` -> `ON_LEAVE`, `Manual` -> `MANUAL`, etc.).
## 9. Errors
Canonical `ApiResponse<T>` + typed `ATTENDANCE.*` exceptions (`400`/`401`/`404`/`409`/`500`).
## 10. Four-Way Enum Parity (Rule 95)
Maps FE `PRESENT|LATE|LEAVE|ABSENT` <-> DB `attend_status_enum` (`PRESENT|LATE|ABSENT|ON_LEAVE`); `General|PT|Class` <-> `attend_session_type_enum`; `QR|Manual|Biometric` <-> `attend_checkin_method_enum`. Emits UUID `memberId` / `staffId` matching FE `attendanceSchema` string fields.
## 11. Money & Precision
N/A.
## 12. Business Invariants
Duplicate active check-in per `(gym_id, subject_type, subject_id, attendance_date)` blocked (`UQ_attend_subject_date_active` -> `409 ATTENDANCE.RECORD.DUPLICATE`). Checkout requires `PRESENT`/`LATE` row (`409 NOT_CHECKED_IN` for `ABSENT`/`ON_LEAVE`), not already checked out (`409 ALREADY_CHECKED_OUT`), and uses `GREATEST(COALESCE(check_in_at, now()), now())` to satisfy `CHK_attend_checkout_ge_in`.
## 13. Concurrency & Idempotency (Rule 103)
`UnitOfWorkService` + `IdempotencyService` + `FOR UPDATE` row lock on `POST /` & `POST /checkout/:id`.
## 14. Events & Audit
Emits `ATTENDANCE.RECORD.{MARKED,CHECKED_OUT}` + redacted `audit_logs`.
## 15. Caching (Rule 106)
Gym-scoped Redis list-version bump `onAfterCommit`.
## 16. Jobs & Integrations
None owned.
## 17. Rule 0I & Rule 75
18 executable TS files (`5–20` target); all Rule 75 ceilings PASS.
## 18. i18n (Rule 107)
Co-located `en` / `hi` JSON files (clean Roman Hindi matching Units 12–15).
## 19. Universal RAG (Rule 117)
All 5 `GET` routes support `?format=rag` (phone PII masked).
## 20. Migrations
None owned (`attendance_records` DDL owned by `admin-attendance/attendance-dashboard`).
## 21. Verification
Unit + contract Jest suites + 8-state scenarios + harness/seed. Live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.
## 22. Known Gaps & `CONTRACT_MISSING`
- **Aligned in Combined Unit 1 Integration:** FE `attendanceSchema` and BE `toAttendanceWire` now align on UUID string `memberId`/`staffId` (fixing calendar history) and `'PRESENT'|'LATE'|'LEAVE'|'ABSENT'` status parity; BE `findMemberSnapshots` supports exact UUID lookup for QR scans; explicit `date` overrides `startDate`/`endDate`/`month`.
- **`CONTRACT_MISSING`:** `lateMinutes` omitted because `attendance_records` has no scheduled shift threshold column.
- **Runtime Deferred:** Live PG SQL queries, `information_schema` diff & PG/Redis concurrency race tests (`DEFERRED_TO_HOST_RUNTIME`).
