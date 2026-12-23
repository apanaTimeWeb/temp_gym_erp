# AI Repair Scope & Boundary Contract: communication-notifications

## 1. Allowed Writable Scope

- This sub-module directory ONLY: `communication-notifications/**`
- Strictly prohibited from modifying sibling submodules (`communication-broadcasts-campaigns`, `communication-messaging-center`), applied migration `1766477740000`, or `users` DDL.

## 2. Consumed Core Contracts (Budget `6/7`)

1. `ApiResponse`
2. `TenantContext` (`PLATFORM_SCOPED`, strict `actor.userId` scoping)
3. `RolesGuard` (`UserRole.SUPERADMIN`)
4. `RateLimitGuard`
5. `IdempotencyService`
6. `UnitOfWorkService`

## 3. Verification Commands

- Jest: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/`
- Type check: `npm run type-check`
- SQL parity: `npm run test:sql-parity`
- Encoding: `npm run test:encoding`
