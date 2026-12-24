# `admin-dashboard/dashboard-overview` — Forbidden Actions

1. Do **NOT** import sibling modules, services, repositories, DTOs, or helpers under `backend-admin/admin-modules/*`.
2. Do **NOT** use `status <> 'REJECTED'` for expenses (Rule 118 P0 violation — ONLY `status = 'APPROVED'`).
3. Do **NOT** omit `payment_refunds` (`PROCESSED`, `DISBURSED`) from top-level totals, monthly trends, or branch leaderboard.
4. Do **NOT** fabricate KPIs, alerts, growth points, or estimates (`rate * count`).
5. Do **NOT** create duplicate DDL/migrations or perform any writes from this read-only module.
6. Do **NOT** use raw integer HTTP status codes in TypeScript; use `HttpStatus` enum.
7. Do **NOT** edit `frontend/` files or run Selenium / backend E2E / HTTP API tests.
