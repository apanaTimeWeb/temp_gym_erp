# AI Repair Scope — `trainer-account/account-security`

## 1. Allowed Writable Scope
- `src/backend-trainer/trainer-modules/trainer-account/account-security/**` ONLY.
- Host integration touches strictly limited to:
  - `src/core/event-registry.constants.ts` (registered `TRAINER_SECURITY.PASSWORD.UPDATED`).
  - `src/backend-trainer/trainer-modules/trainer-account/trainer-account.module.ts` (mounted `AccountSecurityModule`).
- **Read-Only / Out of Scope:** `frontend/**`, `backend-e2e/**`, `backend-selenium/**`, all sibling submodules (`account-personal-profile`, `account-notifications`), and `backend-auth` DDL/migrations.

## 2. Consumed Core Contracts (`4 / 7` Budget)
Matches `contracts/required-core-contracts.json` and `contracts/core-contracts.stub.ts`:
1. `MasterDataSourceProvider` — `MASTER_DB` connection access (single-DB transaction).
2. `TenantContextService` — JWT-verified `gymId`, optional `branchId`, `requestId`.
3. `UnitOfWorkService` — Atomic `MASTER_DB` transaction wrapper.
4. `IdempotencyService` — Durable PG `idempotency_keys` replay (`409` on payload mismatch).

## 3. Host Verification Commands (`Rule 113`)
- Typecheck: `npm run type-check`
- Lint: `npx eslint "src/backend-trainer/trainer-modules/trainer-account/account-security/**/*.ts"`
- Unit & Contract Tests: `npx jest "src/backend-trainer/trainer-modules/trainer-account/account-security"`
- SQL Parity & Encoding: `npm run test:sql-parity && npm run test:encoding`
- 8-State Mock Catalog: `security-tests/fixtures/trainer-account-security-mock-scenarios.ts`

### Readiness Claims
- **Backend source readiness:** Static typecheck, ESLint, Jest unit/contract tests, SQL parity, and encoding verified locally.
- **Browser automation / Selenium source readiness:** `EXPLICITLY_SKIPPED_BY_USER` (no Selenium/API E2E edits).
- **Integrated runtime readiness / production release:** `DEFERRED_TO_HOST_RUNTIME` (live `MASTER_DB` migrations, `information_schema` diff, and Redis `SETNX` concurrency verification pending host runtime).
