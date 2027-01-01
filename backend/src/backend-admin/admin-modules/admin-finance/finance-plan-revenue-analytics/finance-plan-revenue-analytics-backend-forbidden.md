# `admin-finance/finance-plan-revenue-analytics` — Forbidden Actions

1. Do **NOT** import sibling modules/services/repos/DTOs under `backend-admin/admin-modules/*`.
2. Do **NOT** include `CANCELLED` subscriptions in revenue, signups, or renewal calculations.
3. Do **NOT** invent fake tier labels or renewal percentages; read `membership_plans.tier` and real repeat counts.
4. Do **NOT** edit `frontend/` files or run Selenium / backend E2E / HTTP API tests.
