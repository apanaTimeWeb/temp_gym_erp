# `sales-membership-report` — Forbidden Rules

1. **NO mutations or writes** — strictly read-only module.
2. **NO cross-module imports or sibling coupling** — zero imports from sibling `admin-sales/*` or other `admin-*` modules.
3. **NO fabricated per-plan refund attribution** — keep `refund: 0` and `refundAttributed: false` until `payments` owns a `subscription_id`/`plan_id` FK (Rule 03).
4. **NO monetary float math** — use `BigInt` minor units (`*Minor` strings + safe integer mirrors, Rule 109).
5. **NO client-supplied tenant authority** — `gymId` comes ONLY from `TenantContextService.getGymId()`.
6. **NO raw integer HTTP status codes** — always use `HttpStatus` enum (Gate 7).
7. **NO unparameterized SQL or unescaped LIKE wildcards.**
8. **NO `Idempotency-Key` requirement on `GET` endpoints** (Rule 103).
9. **NO relative imports, barrels, `any`, or `console.log`.**
10. **NO frontend edits, Selenium, E2E, or external Python API tests.**
