---
module: billing-coupons-management
role: superadmin
domain: superadmin-billing
version: 1.0.0
database: MASTER_DB
apiPrefix: /api/v1/superadmin/saas-billing/coupons
ownedTables:
  - platform_saas_coupons
  - platform_saas_coupon_redemptions
externalDependencySlots: 7
---

# billing-coupons-management — Backend Feature Specification

## 1. Purpose & Business Scope
Owns SaaS promotional coupon CRUD, ACTIVE/INACTIVE toggle, soft-delete/restore, and immutable redemption history inspection.

## 2. Owned Routes (`7`)
- `GET /api/v1/superadmin/saas-billing/coupons` (`?format=rag`)
- `GET /api/v1/superadmin/saas-billing/coupons/:id/redemptions`
- `POST /api/v1/superadmin/saas-billing/coupons` (`@Idempotent()`, `201`)
- `PATCH /api/v1/superadmin/saas-billing/coupons/:id` (`@Idempotent()`)
- `PATCH /api/v1/superadmin/saas-billing/coupons/:id/status` (`@Idempotent()`)
- `DELETE /api/v1/superadmin/saas-billing/coupons/:id` (`@Idempotent()`, `data: null`)
- `POST /api/v1/superadmin/saas-billing/coupons/:id/restore` (`@Idempotent()`)

## 3. Frontend 1:1 Mapping
- FE leaf: `frontend/src/app/frontend_superadmin/superadmin_billing/billing_coupons_management/`
- Exact 1:1 match with `SUPERADMIN_BILLING_COUPONS_MANAGEMENT_API`.

## 4. Database Placement & Migrations
- `platform_saas_coupons` (`1766477380000`, untouched applied migration).
- `platform_saas_coupon_redemptions` (`1766478460000`, additive/reversible immutable table with named FKs to `platform_saas_coupons`, `platform_gyms`, `platform_saas_plans`, `BIGINT` minor units).

## 5. Multi-Tenancy & Isolation
Platform-scoped Superadmin catalog inside `MASTER_DB` (`tenantScope: 'PLATFORM_SCOPED'` for idempotency keys).

## 6. Enum Mapping (Zero Applied Migration Rewrite)
- `discountType`: FE `'PERCENTAGE' | 'EXACT'` ↔ DB `'PERCENT' | 'FLAT'`.
- `status`: FE `'INACTIVE'` ↔ DB `'DISABLED'`; `'EXPIRED'` and `'DEPLETED'` derived honestly on read from `valid_until` and `used_count >= max_uses`.

## 7. Request Validation
Strict `ValidationPipe` (`transform`, `whitelist`, `forbidNonWhitelisted`). Accepts FE `range`, `kpi`, `status`, `statusFilter`, `startDate`, `endDate`, `search`, `page`, `limit`, `format` (`json|rag`). Rejects decimal minor units, `% > 100`, impossible/past expiry dates, empty PATCH body, invalid `format`, and `status` toggles outside `ACTIVE | INACTIVE`.

## 8. Concurrency & Invariants
`PATCH /:id` acquires `SELECT ... FOR UPDATE` inside `UnitOfWork`, rejecting `maxUses < usedCount` with `409 Conflict`. Restore rejects already-active (`409`) or duplicate active code (`23505 → 409`).

## 9. Idempotency & Outbox (Rules 103 & 50)
All `5` mutations run inside `IdempotencyService.executeOnce()` + `UnitOfWorkService.execute()`, emitting durable `events_outbox` + immutable `audit_logs` in the same DB transaction.

## 10. Returning Tuple Safety (Rule 70)
Every `UPDATE`/`INSERT ... RETURNING` query extracts rows via `@/core/utils/sql-returning.utils.ts` `extractReturningRows<T>()`.

## 11. Security & Privacy
`@Roles(UserRole.SUPERADMIN)`, explicit `actor` check (`401`), parameterized SQL, escaped `ILIKE`, PII-free `?format=rag`.

## 12. Localization (`en` / `hi`)
`coupons-management-locales/{en,hi}/superadmin-billing-coupons-management-messages.json` merged via `npm run locales:merge`.

## 13. Events Emitted
`SUPERADMIN.COUPON.{CREATED,UPDATED,STATUS_CHANGED,DELETED,RESTORED}`.

## 14. Adapters & Jobs
Not applicable (no external payment/webhook side effect in coupon catalog management).

## 15. SLA Registration
All `7` routes registered in `backend/src/core/config/endpoint-sla.registry.ts`.

## 16. Core Dependency Slots (`7 / 7`)
`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`, `IdempotencyService`, `UnitOfWorkService`, `EventsOutbox`.

## 17. Module Isolation (`Rule 0A.2` & `Rule 0I`)
Zero sibling imports, zero `exports:`, zero barrels, zero relative imports.

## 18. Standalone Testing Harness
`coupons-management-tests/harness/billing-coupons-management.harness.ts` compiles `BillingCouponsManagementModule` in isolation.

## 19. Mock Scenarios (8-State Catalog)
`coupons-management-tests/fixtures/superadmin-billing-coupons-mock-scenarios.ts` provides all `8` canonical states.

## 20. Verification Commands
- `audit-superadmin-submodule.js`, `locales:merge`, `type-check`, `build`, `lint`, `format:check`, `test:sql-parity`, `test:encoding`, `jest --runInBand`
- Live disposable PG 19 proof including `down()`/`up()` reversibility of `1766478460000`.

## 21. Known Non-Scope Items
- Decimal percentage discounts are currently rejected (`@IsInt()` matches `discount_percent integer`).
- Live Redis (`REDIS_ENABLED=false`) and browser E2E checks deferred.

## 22. Change Log
- `2026-12-23` (`Unit 11`): Added `SuperadminBillingModule`, full CRUD/restore/status/redemptions NestJS module, `platform_saas_coupon_redemptions` migration/entity, SLA registration, specs, and live disposable PG 19 proof.
