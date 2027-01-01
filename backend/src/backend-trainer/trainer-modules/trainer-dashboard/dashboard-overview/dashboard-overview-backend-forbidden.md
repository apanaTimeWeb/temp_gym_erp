# Dashboard Overview — Forbidden Directives

1. **Never fabricate historical trend percentages or fake KPI counts.** Return honest `[]` / `0` when rows or tables are absent. *(Gate 1 #03)*
2. **Never select or decrypt `member_progress_logs.medical_notes_encrypted` or leak raw phone/email PII.** *(Rule 35, 53)*
3. **Never add write mutations or duplicate DDL inside `dashboard-overview`.** *(Rule 39A)*
4. **Never omit `gym_id`, `trainer_staff_id`, or `deleted_at IS NULL` predicates from any SQL slice.** *(Rule 0G, 16)*
5. **Never import sibling trainer modules or place business files in `trainer-dashboard/` root.** *(Rule 0A.2)*
