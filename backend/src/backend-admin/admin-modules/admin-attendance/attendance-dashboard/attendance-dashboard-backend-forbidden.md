# Attendance Dashboard — Backend Forbidden Patterns

1. **No Raw Member Phones in API or RAG Responses:** Always mask via `maskMemberPhone()`.
2. **No Fabricated KPI / Trend Numbers:** All metrics derive from real `TENANT_DB.attendance_records` rows.
3. **No Duplicate Daily Check-Ins:** Enforce `UQ_attend_subject_date_active` (`23505` -> `409`).
4. **No Inverted Check-In/Out Times or Timestamps on `ON_LEAVE`.**
5. **No Unvalidated Branch/Staff IDs or Foreign-Gym Lookups.**
6. **No Mutation Without UUIDv4 `Idempotency-Key` or Pre-Commit Cache Invalidation.**
7. **No `forRoot()` / Barrels / Relative Imports / Sibling Business Imports / `any`.**
