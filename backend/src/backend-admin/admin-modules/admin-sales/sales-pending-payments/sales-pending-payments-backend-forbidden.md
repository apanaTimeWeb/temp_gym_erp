# `sales-pending-payments` — Forbidden Rules

1. **NO mutations or writes** — strictly read-only module.
2. **NO cross-module imports or sibling coupling.**
3. **NO raw PII leaks** — always mask `email` and `phone` in JSON and `?format=rag` (Rule 35).
4. **NO client-supplied tenant authority** — `gymId` comes ONLY from `TenantContextService.getGymId()`.
5. **NO unbounded pagination** — enforce `page <= 100000`, `limit <= 100`.
6. **NO raw integer HTTP status codes** — always use `HttpStatus` enum (Gate 7).
7. **NO unparameterized SQL or unescaped LIKE wildcards.**
8. **NO `Idempotency-Key` requirement on `GET` endpoints** (Rule 103).
9. **NO relative imports, barrels, `any`, or `console.log`.**
10. **NO frontend edits, Selenium, E2E, or external Python API tests.**
