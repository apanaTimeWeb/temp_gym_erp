# AI Repair Scope — `trainer-account/account-notifications`

## 1. Allowed Writable Scope
- `src/backend-trainer/trainer-modules/trainer-account/account-notifications/**` ONLY.
- Host integration touches strictly limited to:
  - `src/core/event-registry.constants.ts` (registered `TRAINER_NOTIFICATIONS.NOTIFICATION.{READ,READ_ALL}`).
  - `src/backend-trainer/trainer-modules/trainer-account/trainer-account.module.ts` (mounted `AccountNotificationsModule`).
- **Read-Only / Out of Scope:** `frontend/**`, `backend-e2e/**`, `backend-selenium/**`, sibling submodules (`account-personal-profile`, `account-security`), and `admin-communication` DDL/migrations.

## 2. Consumed Core Contracts (`4 / 7` Budget)
Matches `contracts/required-core-contracts.json` and `contracts/core-contracts.stub.ts`:
1. `TenantDataSourceManagerService` — Authorized `TENANT_DB` connection resolution.
2. `TenantContextService` — JWT-verified `gymId`, optional `branchId`, `requestId`.
3. `UnitOfWorkService` — Atomic `TENANT_DB` transaction wrapper.
4. `IdempotencyService` — Durable PG `idempotency_keys` replay (`409` on payload mismatch).

## 3. Host Verification Commands (`Rule 113`)
- Typecheck: `npm run type-check`
- Lint: `npx eslint "src/backend-trainer/trainer-modules/trainer-account/account-notifications/**/*.ts"`
- Unit & Contract Tests: `npx jest "src/backend-trainer/trainer-modules/trainer-account/account-notifications"`
- SQL Parity & Encoding: `npm run test:sql-parity && npm run test:encoding`
- 8-State Mock Catalog: `notifications-tests/fixtures/trainer-account-notifications-mock-scenarios.ts`

### Readiness Claims
- **Backend source readiness:** Static typecheck, ESLint, Jest unit/contract tests, SQL parity, and encoding verified locally.
- **Browser automation / Selenium source readiness:** `EXPLICITLY_SKIPPED_BY_USER`.
- **Integrated runtime readiness / production release:** `DEFERRED_TO_HOST_RUNTIME` (live `TENANT_DB` queries, `information_schema` diff, and Redis `SETNX` concurrency replay pending host runtime).
