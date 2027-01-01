---
role: manager
domain: manager-schedule-personal-training
submodule: pt-assignments
api_base: /api/v1/manager/pt
owned_tables: [TENANT_DB.pt_packages, TENANT_DB.pt_assignments]
exec_ts_files: 21
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager PT Assignments — Backend Feature Spec (22 Sections)

## 1. Purpose & Business Context
Owns branch personal-training packages, member-to-trainer assignments, PT dashboard KPIs, trainer workload analytics, and atomic session completion strictly scoped to verified `gymId` and `branchId` on `TENANT_DB`.

## 2. 1:1 Frontend Contract Pairing
Mirrors `frontend_manager/manager_schedule_personal_training/pt_assignments/` at `/api/v1/manager/pt` (zero prefix drift).

## 3. Architecture & 4-Tier Tree
Follows `src/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/` (`kebab-case`, depth = 1, prefixed folders, zero barrels).

## 4. Database Placement & Single Table Ownership (Rule 39A)
Owns `TENANT_DB.pt_packages` and `TENANT_DB.pt_assignments`. Authorized read-only same-DB joins: `members`, `staff`, `branch_staff`, `staff_ratings`, `coaching_sessions`.

## 5. Multi-Tenancy & Isolation
Physical DB-per-tenant via `TenantDataSourceManagerService` + logical `gym_id` + `branch_id` + `deleted_at IS NULL` predicates derived from verified JWT/`TenantContext`.

## 6. Endpoint Inventory
- `GET /api/v1/manager/pt/kpis` (`?format=json|rag`)
- `GET /api/v1/manager/pt/workload` (`?format=json|rag`)
- `GET /api/v1/manager/pt/packages` (`?format=json|rag`)
- `GET /api/v1/manager/pt/assignments` (`search`, `status`, `trainerId`, `page`, `limit`, `format`)
- `GET /api/v1/manager/pt/assignments/:id` (`?format=json|rag`)
- `POST /api/v1/manager/pt/assignments` (`Idempotency-Key` required, `201`)
- `PATCH /api/v1/manager/pt/assignments/:id/complete-session` (`Idempotency-Key` required, `200`)

## 7. Authentication & RBAC
Centralized JWT guard + `@Roles(UserRole.MANAGER)`. Missing actor returns `401 PT.AUTH.UNAUTHENTICATED`.

## 8. Input Validation & Mass-Assignment Protection
DTOs enforce UUID checks, `YYYY-MM-DD` startDate regex, status enum, search bounds, and pagination under global `ValidationPipe`. Client never submits price/sessions/endDate.

## 9. Response Envelope & Error Taxonomy
Host `ResponseInterceptor` wraps JSON in canonical `ApiResponse<T>`. Typed `PT.*` exceptions map `400`, `401`, `404`, `409`, and `500` with zero SQL/stack leakage.

## 10. Four-Way Enum Parity (Rule 95)
- `status`: `ACTIVE`, `COMPLETED`, `EXPIRED`, `CANCELLED` (`pt_assignments_status_enum`).
- `payment_status`: `PAID`, `PARTIAL`, `PENDING` (`pt_assignments_payment_status_enum`).
- Trainer availability status: `'Available'` | `'Fully Booked'` (threshold = `15` active clients).

## 11. Money, Currency & Precision (Rule 109)
`price_minor` and `amount_paid_minor` are non-negative integer minor units + ISO-4217 uppercase `currency`. Authoritative package price is always copied from `pt_packages`.

## 12. Business Invariants & Lifecycle Transitions
- Blacklisted member (`409`) or inactive trainer (`409`) cannot receive new assignments.
- `endDate = startDate + validityDays` computed in UTC.
- Completing a session locks the row `FOR UPDATE`, decrements `remaining_sessions`, increments `completed_sessions`, and auto-transitions to `COMPLETED` at `0`.

## 13. Concurrency, Transactions & Idempotency (Rule 103)
`UnitOfWorkService` wraps writes, `events_outbox`, and `audit_logs` atomically. `IdempotencyService` enforces UUIDv4 `Idempotency-Key` on both mutations.

## 14. Events & Audit Logging
Emits `PT.ASSIGNMENT.CREATED` and `PT.SESSION.COMPLETED` to `events_outbox` and writes redacted `audit_logs` entries (`entityType = 'pt_assignment'`).

## 15. Caching & Invalidation (Rule 106)
Branch-scoped Redis list-version key bumped strictly inside `session.onAfterCommit(...)`.

## 16. Background Jobs & External Integrations
None owned.

## 17. Rule 0I & Rule 75 Compliance
Cohesive PT assignment/package lifecycle; all files strictly within Rule 75 line limits.

## 18. Internationalization (Rule 107)
Co-located `pt-assignments-locales/{en,hi}/manager-pt-assignments-{errors,messages}.json`.

## 19. Universal RAG Projection (Rule 117)
All 5 `GET` routes support `?format=rag` via local `manager-pt-assignments-rag.mapper.ts`.

## 20. Migrations & Rollback
- Initial: `1766480220000-ManagerPtAssignments-CreatePtTables.ts`
- Forward: `1766483040000-ManagerPtAssignments-AddSessionAndPaymentColumns.ts` (`ADDITIVE / REVERSIBLE`)
Registered chronologically in `src/database/tenant-runtime-migrations.registry.ts` (`81` total).

## 21. Verification & Test Coverage
Unit + contract Jest suites + 8-state mock scenarios + standalone harness/seed under `pt-assignments-tests/`. Live PG/Redis execution is `DEFERRED_TO_HOST_RUNTIME`.

## 22. Known Gaps & Open Notes
- `CONTRACT_MISSING` (from FE §19): FE `ScheduleSessionModal` and `Missed` session status override have no backend endpoint in `url_config.ts` (not invented).
- Live disposable PostgreSQL migration execution (`1766483040000`), `information_schema` diff, and PG/Redis concurrency tests remain `DEFERRED_TO_HOST_RUNTIME`.
- Sibling `trainer-schedule/` is untouched.
