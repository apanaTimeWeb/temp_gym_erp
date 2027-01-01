# `admin-finance/finance-branch-profit-and-loss` — Forbidden Actions

1. Do **NOT** import sibling modules/services/repos/DTOs under `backend-admin/admin-modules/*`.
2. Do **NOT** use `status <> 'REJECTED'` for expenses (Rule 118 P0 violation — ONLY `status = 'APPROVED'`).
3. Do **NOT** omit finalized `payment_refunds` (`PROCESSED`, `DISBURSED`) from branch net revenue.
4. Do **NOT** use fake percentage multipliers for periods or category breakdowns.
5. Do **NOT** use raw integer HTTP status codes; use `HttpStatus` enum.
6. Do **NOT** edit `frontend/` files or run Selenium / backend E2E / HTTP API tests.
