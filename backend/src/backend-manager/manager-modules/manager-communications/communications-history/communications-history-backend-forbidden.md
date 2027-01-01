# Communications History — Forbidden Patterns

1. **NO mutations or DDL (Rule 39A):** This leaf is strictly read-only. NEVER add `POST`/`PATCH`/`DELETE` routes, write repositories, entities, or migrations here.
2. **NO sibling imports (Rule 0A.2):** Read `TENANT_DB.manager_campaigns` via authorized parameterized SQL only.
3. **NO DB-error masking (Rule 03):** NEVER catch SQL errors and return `[]` or `0` KPIs.
4. **NO PG server timezone math (Rule 71):** Always compute current month in tenant IANA `business_timezone`.
5. **NO barrel `index.ts` or `.forRoot()` calls (Rules 0E, 84).**
