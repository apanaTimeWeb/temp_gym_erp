# superadmin_analytics_reports_health — Forbidden Patterns

1. **Rule 11 strict 1:1 API ownership:** Never declare or call sibling endpoints (`/superadmin/reports/revenue`, `/superadmin/reports/cancellations`, `/export-data`) inside `analytics_reports_health`. Only `SUPERADMIN_ANALYTICS_REPORTS_HEALTH_API.REPORT` (`/superadmin/reports/health`) is permitted.
2. **No `key={index}`:** Table rows and mobile cards must always key by `row.id`.
3. **No raw hex, slate, gradient, or opacity classes:** Consume only approved semantic tokens in `globals.css`.
4. **No raw `new Date()` in JSX:** Use `formatSuperadminAnalyticsReportsHealthDate` (`date-fns` `parseISO` + `format`) in `utils/`.
5. **No mutable `.sort()` in place:** Spread before sorting (`[...(query.data ?? [])].sort(...)`).
6. **No inline threshold magic numbers:** Use `TICKET_DANGER_THRESHOLD`, `TICKET_WARNING_THRESHOLD`, and `SCORE_*_THRESHOLD` constants.
7. **No TypeScript `any`, `@ts-ignore`, or relative imports:** Use typed contracts and `@/` absolute paths only.
8. **No `console.log`/`error`/`warn`:** Use `@/lib/logger` with non-PII fields (`{ digest, name }`).
9. **No cross-module imports or barrels:** Navigate to `analytics_reports_center` strictly via `<Link>` using `SUPERADMIN_ANALYTICS_REPORTS_HEALTH_ROUTES.REPORTS_CENTER`.
