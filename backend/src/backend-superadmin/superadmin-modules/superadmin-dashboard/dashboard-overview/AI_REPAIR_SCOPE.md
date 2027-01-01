# AI Repair Scope & Boundary Contract: dashboard-overview

## 1. Allowed Writable Scope

- This sub-module directory ONLY: `dashboard-overview/**`
- Read-only module: strictly prohibited from writing DDL, migrations, or mutating tables owned by `superadmin-gyms`, `superadmin-billing`, or `superadmin-analytics`.

## 2. Consumed Core Contracts (Budget `4/7`)

1. `ApiResponse`
2. `TenantContext` (`PLATFORM_SCOPED`)
3. `RolesGuard` (`UserRole.SUPERADMIN`)
4. `RateLimitGuard`

## 3. Verification Commands

- Jest: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/`
- Type check: `npm run type-check`
- SQL parity: `npm run test:sql-parity`
- Encoding: `npm run test:encoding`
