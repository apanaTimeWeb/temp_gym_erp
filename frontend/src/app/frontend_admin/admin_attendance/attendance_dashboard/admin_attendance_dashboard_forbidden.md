# Forbidden Patterns — Admin Attendance Dashboard (`attendance_dashboard`)

1. **ZERO production mock data:** Never place `INITIAL_*` or `PREDEFINED_*` entity arrays inside `types/`, `components/`, `hooks/`, `api/`, or `state/`. Seed fixtures live strictly inside `mocks/fixtures/`.
2. **ZERO Rule 11 cross-submodule HTTP coupling:** Every endpoint in `config/admin_attendance_dashboard.url_config.ts` MUST belong strictly under `/admin/attendance/*`. Never place `/admin/branches/*` or sibling endpoints here.
3. **ZERO sibling or relative imports:** Never import sibling modules or use `../` / `./` relative paths; always use `@/...` absolute imports and navigate across modules via URL + query params in `ADMIN_ATTENDANCE_DASHBOARD_ROUTES`.
4. **ZERO hardcoded colors, opacity modifiers, arbitrary CSS brackets, or inline styles:** Always use semantic `@theme inline` tokens (`bg-card`, `text-text-primary`, `text-primary-text`, `bg-success-bg`, `text-success-text`, `border-border-input`, `ring-focus-ring`).
5. **ZERO unguarded motion or bare transitions:** Every animation/transition MUST include `motion-safe:`.
6. **ZERO raw HTML injection or raw stack exposure:** Never use `dangerouslySetInnerHTML` or expose raw `Error.stack`.
7. **NEVER adjust existing staff attendance punches without double confirmation + single-intent `Idempotency-Key`.**
8. **NEVER skip `displayValue()` for nullable cells or `maskSensitiveData()` for member phones.**
