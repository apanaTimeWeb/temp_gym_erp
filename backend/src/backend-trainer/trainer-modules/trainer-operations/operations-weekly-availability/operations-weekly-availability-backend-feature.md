---
role: trainer
domain: trainer-operations
submodule: operations-weekly-availability
tier: 4
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
runtime_status: DEFERRED_TO_HOST_RUNTIME
owned_tables:
  - TENANT_DB.trainer_availability
core_slots_used: 4
core_slots_budget: 7
---

# Backend Feature Specification — `operations-weekly-availability`

## 1. Purpose & Business Scope
Owns recurring 7-day weekly trainer availability reads and atomic replacement updates. Leave request mutations remain strictly owned by sibling `operations-leave-requests`.

## 2. 1:1 Frontend Mapping & Route Prefix
Maps 1:1 to `frontend/src/app/frontend_trainer/trainer_operations/operations_weekly_availability/` preserving exact mixed FE paths: `GET /api/v1/trainer/schedule` and `PATCH /api/v1/trainer/trainer_schedule/availability`.

## 3. Rule 0I Five-Gate Evaluation
- (a) Route/tab: Dedicated weekly availability route.
- (b) Entity lifecycle: `TENANT_DB.trainer_availability` lifecycle.
- (c) Source file count: `17` prod `.ts` files (`23` total `.ts` incl. tests/contracts; `5–20` target).
- (d) Standalone tests: Jest unit + contract + 8-state harness.
- (e) Isolation: Zero sibling imports, `4/7` core slots.
Decision: KEEP COHESIVE.

## 4. Directory Structure
Tier-4 `{cap}-{artifact}/` layout under `weekly-availability-*` with preserved entity/migration, `contracts/`, locales `{en,hi}`, docs, and tests.

## 5. Owned & Referenced Tables (Rules 39A/39B)
Owned: `TENANT_DB.trainer_availability` (`1766480760000`, `trainer-availability.entity.ts` — untouched & registered). Read-only SQL: `staff`, `trainer_leave_requests`. Infra: `events_outbox`, `audit_logs`, `idempotency_keys`.

## 6. API Endpoints
- `GET /api/v1/trainer/schedule` (`?format=rag`) -> `{ availability[7], leaves[] }`
- `PATCH /api/v1/trainer/trainer_schedule/availability` (`@Idempotent()`, raw 7-element JSON array) -> `availability[7]`

## 7. Authentication & RBAC
Global JWT guard + `@Roles(UserRole.TRAINER)`. Scoped strictly to active `staff.id` resolved from `jwt.sub`.

## 8. Multi-Tenancy Isolation
Dual-layer DB-per-tenant + `gym_id`, `staff_id`, and `deleted_at IS NULL` predicates on all queries.

## 9. DTO Validation & Input Sanitization
`ParseArrayPipe` with `WeeklyAvailabilitySlotDto` (`whitelist: true, forbidNonWhitelisted: true`) validating exact raw JSON array contract.

## 10. Domain Rules & PG CHECK Safety
Enforces exactly 7 unique days (`Monday..Sunday`). Available days require `endTime > startTime` (`400`). Off-days (`isAvailable: false`) with `endTime <= startTime` normalize safely to `'00:00'`/`'00:01'` to satisfy `CHK_tr_avail_time_range`.

## 11. Concurrency & Idempotency (Rule 103)
`PATCH` enforces UUIDv4 `Idempotency-Key` stored durably in `TENANT_DB.idempotency_keys` with `X-Cache: IDEMPOTENCY_HIT`.

## 12. Transactions, Outbox & Events (Rules 8A.1, 49, 50)
Single-DB `UnitOfWork` soft-deletes previous weekday slots + inserts new 7-day set + writes `events_outbox` (`TRAINER_AVAILABILITY.SCHEDULE.UPDATED`) + redacted `audit_logs`.

## 13. Ordering & Defaults
Always returns Monday..Sunday ordered array merging defaults for any missing day rows.

## 14. RAG Support (Rule 117)
`GET /api/v1/trainer/schedule?format=rag` returns Markdown summary without internal IDs or leave reasons.

## 15. Error Handling & Codes
4 typed exceptions (`TRAINER_AVAILABILITY.*`) using `HttpStatus.*`.

## 16. Localization (Rule 107)
Co-located `en` and `hi` JSON files covering all 4 error keys and 2 message keys.

## 17. Rule 75 Ceilings
All files strictly under Rule 75 ceilings.

## 18. Security & Privacy
Zero sibling imports, zero hard deletes, redacted `audit_logs` (counts only).

## 19. Mock Scenarios & Harness
8-state canonical catalog + standalone NestJS harness & seed fixture.

## 20. Known Contract Gaps & Conflicts
- `CONTRACT_MISSING`: `trainer_leave_requests` has no `leave_type` column (emits `'Other'`); `CANCELLED` rows filtered out to match FE Zod `PENDING|APPROVED|REJECTED`.
- FE `url_config.ts` omits `/api/v1` prefix; FE MSW returns `422` vs BE canonical `400 VALIDATION.DTO.FAILED` (Rule 98).

## 21. Portability & Host Requirements
Requires only `4/7` `@Global()` core contracts listed in `contracts/required-core-contracts.json`.

## 22. Verification Summary
Static type-check, ESLint, Jest unit/contract tests, SQL parity, and encoding verified locally; live PG/Redis runtime remains `DEFERRED_TO_HOST_RUNTIME`.
- `1.0.1` (`2026-12-29`): Unit 17 (FINAL 17/17) combined FE+BE audit fixes — added `ERROR_CATEGORIES.*` on all 4 typed exceptions (Rule 64), translated HI locale bundles to Devanagari Hindi (Rule 107) with contract tests, verified `trainer_availability` (11 cols, `CHK_tr_avail_dow`, `CHK_tr_avail_time_range`, 2 FKs) read-only on both `smart_gym_tenant_audit_disposable` and `smart_gym_tenant_demo`, and aligned FE `url_config.ts` (`/api/v1`), reactive `usePermissions()`, `@/lib/toast`, and MSW `400`/fingerprint `X-Cache: IDEMPOTENCY_HIT`/`409`.
