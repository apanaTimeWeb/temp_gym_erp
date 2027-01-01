# AI Repair Scope — `trainer-coaching/coaching-exercise-management`

## 1. Allowed Writable Scope
- `src/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/**`
- Tier-3 aggregator creation/wiring:
  - `src/backend-trainer/trainer-modules/trainer-coaching/trainer-coaching.module.ts` (+ master docs/collection)
  - `src/backend-trainer/backend-trainer.module.ts` (mounted `TrainerCoachingModule`)
  - `src/core/event-registry.constants.ts` (registered `TRAINER_EXERCISES.EXERCISE.{CREATED,UPDATED,DELETED}`)

## 2. Consumed Core Contracts (`4 / 7` Budget)
1. `TenantDataSourceManagerService`
2. `TenantContextService`
3. `UnitOfWorkService`
4. `IdempotencyService`

## 3. Host Verification Commands (`Rule 113`)
- `npm run type-check`
- `npx eslint "src/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/**/*.ts" "src/backend-trainer/trainer-modules/trainer-coaching/trainer-coaching.module.ts"`
- `npx jest "src/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management"`
- `npm run test:sql-parity && npm run test:encoding`
