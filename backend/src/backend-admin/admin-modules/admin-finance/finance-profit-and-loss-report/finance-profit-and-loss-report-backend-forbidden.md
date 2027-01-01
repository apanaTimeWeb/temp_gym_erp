# `admin-finance/finance-profit-and-loss-report` — Forbidden Actions

1. Do **NOT** import sibling modules/services/repos/DTOs under `backend-admin/admin-modules/*`.
2. Do **NOT** use `status <> 'REJECTED'` for expenses (Rule 118 P0 violation — ONLY `status = 'APPROVED'`).
3. Do **NOT** duplicate `/admin/branches/fetchBranches` (owned by `gyms-branches-directory`).
4. Do **NOT** mount synchronous `/admin/reports/export` here (async exports belong to `data-export-requests`).
5. Do **NOT** edit `frontend/` files or run Selenium / backend E2E / HTTP API tests.
