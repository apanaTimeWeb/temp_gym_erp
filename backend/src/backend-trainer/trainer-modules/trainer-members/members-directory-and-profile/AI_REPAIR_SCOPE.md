# AI Repair Scope — `trainer-members/members-directory-and-profile`

## 1. Allowed Writable Scope
- `src/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/**`
- Tier-3 aggregator creation/wiring:
  - `src/backend-trainer/trainer-modules/trainer-members/trainer-members.module.ts` (+ master docs/collection)
  - `src/backend-trainer/backend-trainer.module.ts` (mounted `TrainerMembersModule`)
  - `src/core/event-registry.constants.ts` (registered 5 `TRAINER_MEMBERS.*` events)
- **Read-Only / Out of Scope:** `frontend/**`, `backend-e2e/**`, `backend-selenium/**`, `members-trainer-notes/**` (Unit 5), and all `backend-admin`/`backend-manager` DDL.

## 2. Consumed Core Contracts (`4 / 7` Budget)
1. `TenantDataSourceManagerService` — Authorized `TENANT_DB` pool resolution.
2. `TenantContextService` — JWT-verified `gymId`, optional `branchId`, `requestId`.
3. `UnitOfWorkService` — Atomic `TENANT_DB` transaction wrapper.
4. `IdempotencyService` — Durable PG `idempotency_keys` replay (`409` on payload mismatch).

## 3. Host Verification Commands (`Rule 113`)
- `npm run type-check`
- `npx eslint "src/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/**/*.ts" "src/backend-trainer/trainer-modules/trainer-members/trainer-members.module.ts"`
- `npx jest "src/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile"`
- `npm run test:sql-parity && npm run test:encoding`

### Readiness Claims
- **Backend source readiness:** Static typecheck, ESLint, Jest unit/contract tests, SQL parity, and encoding verified locally.
- **Browser automation / Selenium source readiness:** `EXPLICITLY_SKIPPED_BY_USER`.
- **Integrated runtime readiness / production release:** `DEFERRED_TO_HOST_RUNTIME`.
