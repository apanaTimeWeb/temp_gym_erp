# AI Repair Scope & Boundary Contract: account-personal-profile

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `src/backend-trainer/trainer-modules/trainer-account/account-personal-profile/**`
- Strictly prohibited from creating or modifying files outside this folder (except explicit host registry/aggregator integration during onboarding).

## 2. Consumed Core Contracts (Budget 6 / 7)
- Declared in `contracts/required-core-contracts.json`:
  1. `MasterDataSourceProvider` (read-only `MASTER_DB` membership verification)
  2. `TenantDataSourceManagerService` (`TENANT_DB` routing)
  3. `TenantContextService` (verified JWT `gymId`, `branchId`, `requestId`)
  4. `UnitOfWorkService` (atomic `TENANT_DB` transactions)
  5. `IdempotencyService` (durable PG `idempotency_keys` + Redis lock)
  6. `AesEncryptionService` (AES-256-GCM bank/UPI encryption at rest)

## 3. Host Verification Commands (Rule 113)
- Local typecheck: `npm run type-check`
- Local ESLint: `npx eslint "src/backend-trainer/trainer-modules/trainer-account/account-personal-profile/**/*.ts"`
- Local unit tests: `npm test -- src/backend-trainer/trainer-modules/trainer-account/account-personal-profile/`
- Static SQL parity: `npm run test:sql-parity`
- Encoding check: `npm run test:encoding`
- 8-state mock catalog: `personal-profile-tests/fixtures/trainer-account-personal-profile-mock-scenarios.ts`
- Note: External Python API E2E (`backend-e2e/`) and Selenium (`backend-selenium/`) are `EXPLICITLY_SKIPPED_BY_USER` for this workspace run. Live PostgreSQL/Redis execution is reported as `DEFERRED_TO_HOST_RUNTIME` where absent.
