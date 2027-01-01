# superadmin_analytics_reports_center — Forbidden Patterns

## What is EXPLICITLY NOT ALLOWED in this module

1. **No `key={index}`** — All table rows and mobile cards must use stable unique keys (`row.month`). Index keys break React reconciliation.
2. **No Recharts or Chart.js** — The canonical chart library is ApexCharts (`react-apexcharts`). Any other chart library is forbidden.
3. **No ApexCharts without `dynamic()` + `ssr: false`** — ApexCharts uses browser APIs and will crash during SSR. Always import via `next/dynamic` with `ssr: false`.
4. **No hardcoded mock data inside production files** — Production hooks, APIs, components, and constants never embed fallback mock arrays or synthetic fallback values.
5. **No orphaned sibling tab UI** — Cancellations (`analytics_reports_cancellations`) and Health (`analytics_reports_health`) browsing views live exclusively in their owning sibling submodules and are linked only via `SUPERADMIN_ANALYTICS_REPORTS_CENTER_ROUTES`.
6. **No `any` type or type suppressions** — Strictly forbidden (`: any`, `as any`, `@ts-ignore`). Use typed interfaces from `types/`.
7. **No relative imports (`../`, `./`)** — All handwritten source and test imports must use `@/` absolute paths.
8. **No `console.log`/`console.error`/`console.warn`** — Always use `@/lib/logger` with non-PII metadata.
9. **No raw hex colors, slate/rose hardcoded classes, gradients, or opacity modifiers** — Use semantic tokens defined in `globals.css` and documented in `superadmin_analytics_reports_center_theme_contract.md`.
10. **No unchecked array access** — Respect `noUncheckedIndexedAccess` when accessing `.at(-1)` or array indices.
11. **No raw `new Date(...)` or IIFEs in JSX** — Use `formatSuperadminAnalyticsReportsRangeLabel` and early returns / explicit conditional variables.
12. **No raw 5xx/infrastructure error leaks** — Surface verified 4xx `SuperadminAnalyticsReportsCenterDomainError` messages cleanly while mapping 5xx/infra faults to localized `errors.unexpected`.
13. **No mutation without single-intent UUIDv4 idempotency** — Async CSV export (`POST /superadmin/export-data`, owned by `account-profile-overview` Unit 01) must reuse the `useRef` UUIDv4 key across retries and clear it only on authoritative `response.success`.
14. **No cross-feature business imports or barrels** — Zero sibling imports and zero `index.ts` barrel files.
