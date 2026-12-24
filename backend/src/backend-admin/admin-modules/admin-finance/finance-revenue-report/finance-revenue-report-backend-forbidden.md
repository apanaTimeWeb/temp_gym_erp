# `admin-finance/finance-revenue-report` — Forbidden Actions

1. Do **NOT** import sibling modules/services/repos/DTOs under `backend-admin/admin-modules/*`.
2. Do **NOT** lump non-cash payment methods into one bucket (Rule 118 — `GROUP BY p."method"`).
3. Do **NOT** use `status <> 'REJECTED'` for expenses (Rule 118 — ONLY `status = 'APPROVED'`).
4. Do **NOT** duplicate `/admin/branches/fetchBranches` or mount sync `/admin/reports/export`.
5. Do **NOT** edit `frontend/` files or run Selenium / backend E2E / HTTP API tests.
