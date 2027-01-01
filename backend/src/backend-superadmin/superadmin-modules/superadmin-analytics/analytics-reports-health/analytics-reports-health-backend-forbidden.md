# analytics-reports-health — Forbidden Patterns

1. **No invented enum values** — Use exact `MASTER_DB` enum literals (`GymAccessStatus: ACTIVE|INACTIVE`, `GymSubscriptionState: TRIAL|ACTIVE|EXPIRED|CANCELLED`, `SaasSubscriptionStatus: TRIAL|ACTIVE|PAST_DUE|EXPIRED|CANCELLED`).
2. **No hiding dormant gyms via `lastLogin` filtering** — Apply date bounds to `platform_usage_meters` telemetry so never-logged-in at-risk gyms always remain visible.
3. **No fake default scores or usage percentages** — Return `featureUsage: 0` when no usage meters exist and `lastLogin: ''` when no device session exists.
4. **No Cartesian fan-out joins** — Keep `sub`, `inv`, `sess`, `tkt`, and `usg` in separate `LATERAL` subqueries.
5. **No PII selection or leakage** — Never select `owner_email`, `phone`, `aadhaar_encrypted`, or `password_hash`.
6. **No DDL ownership or writes** — Read-only `MASTER_DB` queries only.
7. **No sibling TypeScript imports, `exports:`, barrels, relative imports, `any`, `process.env`, or `console.log`.**
8. **No `@Idempotent()` on `GET` endpoints** (Rule 103).
9. **No `.gitkeep` left inside populated directories.**
