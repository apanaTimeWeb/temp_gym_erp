# AI Repair Scope — `trainer-members/members-trainer-notes`

## 1. Allowed Writable Scope
- `src/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/**`
- Wiring touches strictly limited to:
  - `src/backend-trainer/trainer-modules/trainer-members/trainer-members.module.ts` (imports `MembersTrainerNotesModule` BEFORE `MembersDirectoryAndProfileModule` so static `notes-members` matches before `:id`)
  - `src/core/event-registry.constants.ts` (registered `TRAINER_NOTES.NOTE.{UPDATED,DELETED}`)
- **Preserved Untouched:** `trainer-notes-repositories/trainer-note.entity.ts` and `trainer-notes-migrations/1766480640000-TrainerNotes-CreateTrainerNotesTable.ts`.
- **Read-Only / Out of Scope:** `frontend/**`, `backend-e2e/**`, `backend-selenium/**`, `members-directory-and-profile/**`.

## 2. Consumed Core Contracts (`4 / 7` Budget)
1. `TenantDataSourceManagerService`
2. `TenantContextService`
3. `UnitOfWorkService`
4. `IdempotencyService`

## 3. Host Verification Commands (`Rule 113`)
- `npm run type-check`
- `npx eslint "src/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/**/*.ts" "src/backend-trainer/trainer-modules/trainer-members/trainer-members.module.ts"`
- `npx jest "src/backend-trainer/trainer-modules/trainer-members/members-trainer-notes"`
- `npm run test:sql-parity && npm run test:encoding`
