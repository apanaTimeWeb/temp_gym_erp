# AI Repair Scope — `members-directory`

## Editable Scope
- `backend/src/backend-manager/manager-modules/manager-members/members-directory/**`

## Authorized Host Wiring Only
- `backend/src/backend-manager/manager-modules/manager-members/manager-members.module.ts`
- `backend/src/backend-manager/manager-modules/manager-members/manager-members-dependencies.md`
- `backend/src/backend-manager/backend-manager.module.ts`
- `backend/src/core/event-registry.constants.ts`

## Read-Only References
- `frontend/src/app/frontend_manager/manager_members/members_directory/**`
- `backend/src/backend-admin/admin-modules/admin-members/members-directory/**` (`TENANT_DB.members` single owner)
- `membership_plans`, `member_subscriptions`, `payments`, `attendance_records`, `staff`, `diet_plans`, `assigned_diet_plans`, `workout_plans`, `assigned_workout_plans`

## Forbidden Edits
- Zero frontend modifications.
- Zero sibling imports or duplicate DDL/entities.
- Zero plaintext Aadhaar in DB, responses, logs, outbox, audit, or idempotency payloads.

## Core Contract Budget
- `5/7` slots (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`).
