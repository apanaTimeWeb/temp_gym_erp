# audit-compliance-dashboard — Forbidden Patterns

1. **No double-counting `regions[].registered` and `missing`** — FE computes `total = registered + missing`; `registered` must count ONLY gyms with non-empty `gst_number`.
2. **No invented tax rates** — Read `default_tax_rate` from `platform_settings` safely; return `0` when unconfigured (never hardcode `18`).
3. **No unguarded JSONB `::numeric` cast** — Always regex-guard before casting to prevent PostgreSQL `22P02` crashes.
4. **No raw `gst_number`, `owner_email`, `phone`, or `aadhaar_encrypted` in JSON or `?format=rag`.**
5. **No DDL ownership or writes** — Read-only `MASTER_DB` queries only.
6. **No sibling TypeScript imports, `exports:`, barrels, relative imports, `any`, `process.env`, or `console.log`.**
7. **No `@Idempotent()` on `GET` endpoints** (Rule 103).
8. **No `.gitkeep` left inside populated directories.**
