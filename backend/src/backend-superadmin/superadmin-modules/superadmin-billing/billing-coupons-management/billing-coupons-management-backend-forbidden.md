# billing-coupons-management — Forbidden Patterns

1. **No rewriting applied migration `1766477380000`** — Map `FLAT↔EXACT`, `PERCENT↔PERCENTAGE`, `DISABLED↔INACTIVE` cleanly in domain/mapper.
2. **No soft-delete column on `platform_saas_coupon_redemptions`** — Immutable `BaseImmutableEntity` ledger.
3. **No mutation without `Idempotency-Key`, `UnitOfWork`, `events_outbox`, and `audit_logs`**, and **no `@Idempotent()` on GET routes.**
4. **No raw `UPDATE/INSERT ... RETURNING` indexing** — Always use `extractReturningRows<T>()`.
5. **No allowing `maxUses < usedCount` or status toggles outside `ACTIVE | INACTIVE`.**
6. **No sibling TypeScript imports, `exports:`, barrels, relative imports, `any`, `process.env`, or `console.log`.**
7. **No `.gitkeep` left inside populated directories.**
