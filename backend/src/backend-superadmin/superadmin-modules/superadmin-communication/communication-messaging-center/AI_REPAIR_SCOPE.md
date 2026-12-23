# AI Repair Scope & Boundary Contract: communication-messaging-center

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `communication-messaging-center/**`
- Strictly prohibited from modifying sibling submodules (`communication-broadcasts-campaigns`, `communication-notifications`), applied migration `1766477680000`, or `platform_gyms` DDL.

## 2. Consumed Core Contracts (Budget `6/7`)
1. `ApiResponse`
2. `TenantContext` (`PLATFORM_SCOPED`)
3. `RolesGuard` (`UserRole.SUPERADMIN`)
4. `RateLimitGuard`
5. `IdempotencyService`
6. `UnitOfWorkService`

## 3. Verification Commands
- Jest: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/`
- Type check: `npm run type-check`
- SQL parity: `npm run test:sql-parity`
- Encoding: `npm run test:encoding`
