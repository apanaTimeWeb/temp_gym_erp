# `sales-store-sales` — Forbidden Rules

1. **NO mutations or writes** — strictly read-only module.
2. **NO cross-module imports or sibling coupling.**
3. **NO duplicate DDL on `store_orders` / `store_products`** — owned by `manager-sales-billing` (Rule 39A).
4. **NO fabricated payment `method` or product `category`** — return honest `methodAvailable: false` / `categoryAvailable: false` (Rule 03).
5. **NO `CANCELLED`/`REFUNDED`/`PENDING` orders counted in `totalRevenue`** — `PAID` only (Rule 118).
6. **NO raw customer phone leaks** — always mask (`••••••3210`, Rule 35).
7. **NO raw integer HTTP status codes** — always use `HttpStatus` enum (Gate 7).
8. **NO `Idempotency-Key` requirement on `GET` endpoints** (Rule 103).
9. **NO relative imports, barrels, `any`, or `console.log`.**
10. **NO unauthorized frontend edits, Selenium, E2E, or external Python API tests.**
