# `sales-membership-growth-report` — Forbidden Rules

1. **NO mutations or writes** — strictly read-only module; never `INSERT`/`UPDATE`/`DELETE` in `TENANT_DB` or `MASTER_DB`.
2. **NO cross-module imports or sibling coupling** — never import from sibling `admin-sales/*` or other `admin-*` modules.
3. **NO binary export mount** — `/admin/reports/export` belongs to async `POST /api/v1/admin/data-export/requests` (`FCR-153`).
4. **NO client-supplied tenant authority** — `gymId` comes ONLY from `TenantContextService.getGymId()`.
5. **NO raw integer HTTP status codes** — always use `HttpStatus` enum (Gate 7).
6. **NO unparameterized SQL or dynamic identifiers** — strictly positional `$1..$5`.
7. **NO member PII exposure** — return aggregate counts and branch `id`/`name`/`code` only.
8. **NO `Idempotency-Key` requirement on `GET` endpoints** (Rule 103).
9. **NO relative imports, barrels (`index.ts`), `any`, or `console.log`.**
10. **NO frontend edits, Selenium, E2E, or external Python API tests.**
