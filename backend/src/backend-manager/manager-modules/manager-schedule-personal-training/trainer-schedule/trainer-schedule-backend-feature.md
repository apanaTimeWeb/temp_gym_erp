---
role: manager
domain: manager-schedule-personal-training
submodule: trainer-schedule
api_base: /api/v1/manager/schedule
owned_table: TENANT_DB.trainer_shifts
exec_ts_files: 19
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Trainer Schedule — Backend Feature Spec (22 Sections)

## 1. Purpose & Business Context
Manages branch trainer weekly shift schedules, shift overlap protection, substitute trainer assignment, and live schedule KPIs.

## 2. 1:1 Frontend Contract Pairing
Mirrors `frontend_manager/manager_schedule_personal_training/trainer_schedule/` at `/api/v1/manager/schedule` (zero prefix drift).

## 3. Architecture & 4-Tier Tree
4-tier `kebab-case`, depth = 1, prefixed folders, zero barrels (`EXEC_TS_COUNT=19`).

## 4. Database Placement & Single Table Ownership (Rule 39A)
Owns `TENANT_DB.trainer_shifts` via `TrainerShiftEntity` + migrations `1766480280000`, `1766483100000`.

## 5. Multi-Tenancy & Isolation
Physical DB-per-tenant + logical `gym_id` + `branch_id` + `deleted_at IS NULL` predicates from JWT/`TenantContext`.

## 6. Endpoint Inventory
`GET /api/v1/manager/schedule`, `GET /api/v1/manager/schedule/shifts/:id`, `POST /api/v1/manager/schedule/shifts`, `PATCH /api/v1/manager/schedule/shifts/:id`, `DELETE /api/v1/manager/schedule/shifts/:id`.

## 7. Auth & RBAC
JWT + `@Roles(UserRole.MANAGER)`.

## 8. Validation
`class-validator` `HH:MM` regex, weekday allowlist, UUID checks, `startTime < endTime`, `substituteTrainerId !== trainerId`.

## 9. Response Envelope & Errors
Canonical `ApiResponse<T>`; typed `SCHEDULE.*` exceptions (`400`/`401`/`404`/`409`/`500`).

## 10. Four-Way Enum Parity (Rule 95)
- `status`: DB `ACTIVE | OFF | LEAVE` ↔ FE wire `Active | Off | Leave`.
- `day_of_week`: DB `0..6` (Sun..Sat) ↔ FE wire `Sunday..Saturday`.

## 11. Money & Precision
N/A (shift duration computed as hours with 2-decimal precision).

## 12. Business Invariants (Gate 6.24)
Staff row `FOR UPDATE` lock serializes overlap check (`start_time < new_end AND end_time > new_start` -> `409 SCHEDULE.SHIFT.OVERLAP`). Self-substitution blocked both in domain & DB `CHK_tr_shifts_no_self_sub`.

## 13. Concurrency, Transactions & Idempotency (Rule 103)
`UnitOfWorkService` + `IdempotencyService` across `POST`/`PATCH`/`DELETE`.

## 14. Events & Audit Logging
Emits `SCHEDULE.SHIFT.{CREATED,UPDATED,DELETED}` + redacted `audit_logs` (`entityType = 'trainer_shift'`).

## 15. Caching & Invalidation (Rule 106)
Branch-scoped Redis list-version bump inside `session.onAfterCommit(...)`.

## 16. Jobs & Integrations
None owned.

## 17. Rule 0I & Rule 75 Compliance
19 executable TS files (`5–20` target); all files strictly within Rule 75 ceilings.

## 18. i18n (Rule 107)
Co-located `trainer-schedule-locales/{en,hi}/manager-trainer-schedule-{errors,messages}.json`.

## 19. Universal RAG Projection (Rule 117)
Both `GET` routes support `?format=rag`.

## 20. Migrations & Rollback
`1766480280000` + `1766483100000` (`ADDITIVE / REVERSIBLE`) registered in `tenant-runtime-migrations.registry.ts` (`82` total).

## 21. Verification & Tests
Unit + contract Jest suites + 8-state mock scenarios + harness/seed. Live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.

## 22. Known Gaps & Notes
Disposable PG migration execution (`1766483100000`), `information_schema` diff, and PG/Redis concurrency tests remain `DEFERRED_TO_HOST_RUNTIME`.
