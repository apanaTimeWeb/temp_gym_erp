# Forbidden Patterns — `sales-overview`

- NO write endpoints (`POST`, `PATCH`, `PUT`, `DELETE`) or DDL migrations in this read-only submodule.
- NO sibling `@Module`, service, repository, or DTO imports (e.g., `store-order-management`, `members-directory`).
- NO `forRoot()` / `forRootAsync()` calls or global connection pools.
- NO barrel `index.ts` files.
- NO trusting `gymId`/`branchId` from request headers, query params, or bodies.
- NO monetary floats or hardcoded currency symbols; integers in minor units only.
- NO faking `0` revenue or empty arrays `[]` on DB failure.
- NO unmasked phone/email PII in `?format=rag` Markdown projections.
- NO string interpolation of user input into SQL statements.
