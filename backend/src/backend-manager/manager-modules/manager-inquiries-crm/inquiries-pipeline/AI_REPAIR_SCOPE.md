# AI Repair Scope & Boundary Contract: inquiries-pipeline

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `inquiries-pipeline/**`
- Strictly prohibited from creating or modifying files outside this folder unless explicitly approved by the host owner.

## 2. Consumed Core Contracts (Budget: 6 / 7)
Declared in `contracts/required-core-contracts.json`:
1. `TenantContextService` (verified JWT `gymId`, `branchId`, `requestId`)
2. `TenantDataSourceManagerService` (dynamic `TENANT_DB` connection router)
3. `UnitOfWorkService` (single-DB atomic transaction + `onAfterCommit` hooks)
4. `IdempotencyService` (durable PG `idempotency_keys` + Redis SETNX lock)
5. `RedisCacheService` (scoped cache reads & post-commit invalidation)
6. `AesEncryptionService` (AES-256-GCM encryption for optional Aadhaar at rest)

## 3. Host Verification Commands
- Typecheck: `npm run type-check`
- Lint: `npm run lint`
- SQL schema parity: `npm run test:sql-parity`
- Encoding check: `npm run test:encoding`
- Unit & contract tests: `npm test -- src/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/`
- External API E2E (`backend-e2e/`) and Selenium (`backend-selenium/`) are explicitly excluded by user scope for this creation sprint.
