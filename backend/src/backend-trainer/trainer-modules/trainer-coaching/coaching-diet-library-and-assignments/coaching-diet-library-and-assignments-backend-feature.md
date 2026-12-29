---
role: trainer
domain: trainer-coaching
submodule: coaching-diet-library-and-assignments
tier: 4
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
runtime_status: DEFERRED_TO_HOST_RUNTIME
owned_tables: []
core_slots_used: 4
core_slots_budget: 7
---

# Backend Feature Specification — `coaching-diet-library-and-assignments`

## 1. Purpose & Business Scope
Owns gym diet plan browsing, creation, editing, manager-approved deletion requests, trainer-assigned member selector lookup, and per-member diet plan assignment.

## 2. 1:1 Frontend Mapping & Route Prefix
Maps 1:1 to `frontend/src/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/` at `/api/v1/trainer/trainer_library/{diet-plans,assigned-members}`.

## 3. Rule 0I Five-Gate Evaluation
- (a) Route/tab: Dedicated diet library route.
- (b) Entity lifecycle: `diet_plans` + `assigned_diet_plans` workflow.
- (c) Source file count: `16` prod `.ts` files (`5–20` target).
- (d) Standalone tests: Jest unit + contract + 8-state harness.
- (e) Isolation: Zero sibling module imports, `4/7` core slots.
Decision: KEEP COHESIVE.

## 4. Directory Structure
Tier-4 `{cap}-{artifact}/` layout under `diet-library-and-assignments-*` with `contracts/`, locales `{en,hi}`, docs, and tests.

## 5. Owned & Referenced Tables (Rules 39A/39B)
Owned: NONE. Reused `TENANT_DB`: `diet_plans`, `assigned_diet_plans` (owner: `backend-manager/library-diet-plans`, migrations `1766480460000` & `1766483280000`), `staff`, `members`, `pt_assignments`, `events_outbox`, `audit_logs`, `idempotency_keys`.

## 6. API Endpoints
- `GET /api/v1/trainer/trainer_library/diet-plans` (`?format=rag`, `PaginationMeta`)
- `GET /api/v1/trainer/trainer_library/assigned-members` (`?format=rag`)
- `POST /api/v1/trainer/trainer_library/diet-plans` (`@Idempotent()`, `201`)
- `PATCH /api/v1/trainer/trainer_library/diet-plans/:id` (`@Idempotent()`, `200`)
- `POST /api/v1/trainer/trainer_library/diet-plans/:id/request-deletion` (`@Idempotent()`, `200`)
- `PATCH /api/v1/trainer/trainer_library/assigned-members/:memberId/diet` (`@Idempotent()`, `200`)

## 7. Authentication & RBAC
Global JWT guard + `@Roles(UserRole.TRAINER)`. `assigned-members` and member diet assignment enforce active `staff` profile + `pt_assignments` ownership.

## 8. Multi-Tenancy Isolation
Dual-layer: DB-per-tenant via `TenantDataSourceManagerService` + `gym_id` (and optional `branch_id`) + `deleted_at IS NULL` predicates on every SQL query.

## 9. DTO Validation & Input Sanitization
`class-validator` + `class-transformer` + `sanitizePlainText()` + `ValidationPipe`. `calories` `1..1000000` matching `CHK_diet_plans_cal_pos`; macros `0..1000000`.

## 10. Domain Rules & Meal Normalization
`normalizeDietMeals()` accepts both string and object meal entries (`name`, `time`, `items`, `description`, `calories`, `foods`), strips HTML, and caps at 30 meals.

## 11. Concurrency & Idempotency (Rule 103)
All 4 write endpoints enforce UUIDv4 `Idempotency-Key` stored durably in `TENANT_DB.idempotency_keys` with replay header `X-Cache: IDEMPOTENCY_HIT`.

## 12. Transactions, Outbox & Events (Rules 8A.1, 49, 50)
Single-DB `UnitOfWork` writes mutation + `events_outbox` + redacted `audit_logs` atomically. Events: `TRAINER_DIET_PLANS.DIET.{CREATED,UPDATED,DELETION_REQUESTED,ASSIGNED}`.

## 13. Pagination, Filtering & Sorting
Server-side `search`, `goal`, allowlisted `sortBy` (`name|calories|protein`), `sortDirection` (`asc|desc`), `PaginationMeta` via `buildPaginationMeta()`.

## 14. RAG Support (Rule 117)
Both `GET` routes support `?format=rag` (`text/markdown; charset=utf-8`) via local mapper without leaking internal IDs/PII.

## 15. Error Handling & Codes
7 typed exceptions (`TRAINER_DIET_PLANS.*`) using `HttpStatus.*`. PG `23505` -> `409 Conflict`. Duplicate deletion request -> `409`.

## 16. Localization (Rule 107)
Co-located `en` and `hi` JSON files for all 7 error keys and 6 message keys.

## 17. Rule 75 Ceilings
All files strictly under Rule 75 ceilings (zero `ARCHITECTURE-EXCEPTION` needed).

## 18. Security & Privacy
Raw deletion reason text omitted from `audit_logs`/`events_outbox` (`hasReason: boolean`). Trainers cannot hard-delete plans (manager-approval workflow only).

## 19. Mock Scenarios & Harness
8-state canonical catalog + standalone NestJS harness & seed fixture.

## 20. Known Contract Gaps & Conflicts
- RESOLVED (2026-12-29): FE `url_config.ts` and MSW handlers now use canonical `/api/v1/trainer/trainer_library/*` prefix (Rule 26).
- RESOLVED (2026-12-29): FE MSW returns `404 TRAINER_DIET_PLANS.ITEM.NOT_FOUND` on unknown `dietPlanId` and `400 VALIDATION.DTO.FAILED` on missing/non-string `dietPlanId`, plus `X-Cache: IDEMPOTENCY_HIT` replay header and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payload (Rule 98/103).
- RESOLVED (2026-12-29): FE Zod bounds & `maxLength` aligned with BE DTO/DB (`description` 300, `goal` 2..60, integer macros, `meals` max 30, meal `name` 100, meal `items`/`description` 200).
- OPEN (host DB drift, untouched): `smart_gym_tenant_demo.diet_plans` currently has 9 initial cols and lacks drift migration `1766483280000` (`smart_gym_tenant_audit_disposable` has all 20 cols).
- NOTE (`CONTRACT_MISSING`): `TenantContextService` does not yet expose `businessTimezone`; `orchestrator.service.ts` records `start_date` using UTC ISO date.

## 21. Portability & Host Requirements
Requires only `4/7` `@Global()` core contracts listed in `contracts/required-core-contracts.json`.

## 22. Verification Summary
- Updated 2026-12-29 (`1.0.1`): Extended `PaginationQueryDto` (Rule 94), escaped `ILIKE` search wildcards with `ESCAPE '\\'` (Rule 92), attached `ERROR_CATEGORIES` on typed exceptions (Rule 64), converted co-located HI error/message locales to Devanagari Hindi (Rule 107), and added unit/contract regression tests.
- Static type-check, ESLint, Jest unit/contract tests, SQL parity, and encoding verified locally; live PG/Redis runtime remains `DEFERRED_TO_HOST_RUNTIME`.
