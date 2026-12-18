# Admin Reports Cross-Domain Overview — Forbidden Patterns

- Do not hardcode fake `monthlyTrends`, `branchBenchmarks`, or KPI figures in production components, hooks, or API files.
- Do not bypass `apiFetch<T>` or Zod response validation for `/admin/reports/cross-domain/overview`.
- Do not place sibling domain endpoints (e.g., `/admin/reports/attendance`, `/admin/reports/pnl`) in `admin_reports_cross_domain_overview.url_config.ts`.
- Do not import sibling business leaf implementations; cross-links use `ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES` only.
- Do not use raw hex colors, arbitrary Tailwind spacing/size/shadow brackets, or inline `style={{}}` (including CSS bar widths/heights).
- Do not persist analytics entities in `localStorage` or `sessionStorage`.
