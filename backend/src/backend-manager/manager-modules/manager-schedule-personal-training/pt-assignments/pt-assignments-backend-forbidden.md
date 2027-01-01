# Forbidden Actions — `pt-assignments`

1. **No Sibling Imports (Rule 0A.2):** NEVER import from `trainer-schedule/` or any other sibling module.
2. **No Cross-Module Writes (Rule 39A):** NEVER write to `members`, `staff`, `branch_staff`, `staff_ratings`, or `coaching_sessions`; read-only joins only.
3. **No Client-Supplied Pricing (Rule 109):** ALWAYS copy `priceMinor`, `currency`, `totalSessions`, and `validityDays` from `TENANT_DB.pt_packages`.
4. **No Non-Atomic Session Decrements (Rule 41):** NEVER decrement `remaining_sessions` without `pessimistic_write` lock and conditional `WHERE status = 'ACTIVE' AND remaining_sessions > 0`.
5. **No Invented Endpoints:** Do NOT invent booking/missed-session routes absent from `url_config.ts`.
6. **No Barrel Files or `.forRoot()` (Rules 0E, 84):** Zero `index.ts` re-exports or global bootstraps.
