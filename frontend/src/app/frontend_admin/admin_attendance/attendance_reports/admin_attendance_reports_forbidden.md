# Forbidden Patterns — Admin Attendance Reports (`attendance_reports`)

1. **ZERO Rule 11 cross-submodule HTTP coupling:** Every endpoint in `config/admin_attendance_reports.url_config.ts` MUST belong strictly under `/admin/reports/attendance*`. Never call `/admin/branches/*` or sibling report endpoints (`/admin/reports/revenue`, etc.).
2. **ZERO unverified binary export bypass:** Keep `ADMIN_ATTENDANCE_REPORTS_EXPORT_AVAILABLE = false` until host binary-stream transport contract is supplied (`AdminAttendanceReportsBinaryExportContractError` fails closed).
3. **ZERO hardcoded hex/rgba/opacity modifiers/hero gradients/arbitrary CSS brackets/inline styles.** Always consume `@theme inline` tokens (`bg-card`, `bg-surface-zebra`, `text-text-primary`, `text-primary-text`, `bg-success-bg`, `text-success-text`, `border-border-input`, `ring-focus-ring`).
4. **ZERO sibling or relative (`../`, `./`) imports.** Always use `@/` absolute imports.
5. **NEVER expose raw errors or mutate refs during React render.**
