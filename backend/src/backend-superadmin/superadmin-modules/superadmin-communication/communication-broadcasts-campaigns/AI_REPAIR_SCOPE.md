# AI Repair Scope & Boundary Contract: communication-broadcasts-campaigns

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `communication-broadcasts-campaigns/**`
- Strictly prohibited from modifying sibling submodules (`communication-messaging-center`, `communication-notifications`), applied migration `1766477620000`, or `platform_gyms` DDL.

## 2. Consumed Core Contracts (Budget `6/7`)
- Declared in `contracts/required-core-contracts.json`:
  1. `ApiResponse` (Canonical Envelope)
  2. `TenantContext` (`PLATFORM_SCOPED` actor context)
  3. `RolesGuard` (`UserRole.SUPERADMIN`)
  4. `RateLimitGuard` (`RATE_LIMIT_TIERS`)
  5. `IdempotencyService` (durable PostgreSQL mutation replay)
  6. `UnitOfWorkService` (single-DB transaction boundary)

## 3. Host Verification Commands
- Unit & Contract tests: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/`
- Type check: `npm run type-check`
- SQL parity: `npm run test:sql-parity`
- Encoding check: `npm run test:encoding`
- 8-state catalog: `broadcasts-campaigns-tests/fixtures/superadmin-broadcasts-campaigns.mock-scenarios.ts`
- Harness & Seed: `broadcasts-campaigns-tests/harness/`
