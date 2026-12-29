---
role: trainer
domain: trainer-coaching
submodule: coaching-sessions
tier: 4
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
runtime_status: DEFERRED_TO_HOST_RUNTIME
owned_tables:
  - TENANT_DB.coaching_sessions
core_slots_used: 4
core_slots_budget: 7
---

# Backend Feature Specification — `coaching-sessions`

## 1. Purpose & Business Scope
Owns trainer coaching session scheduling, listing, rescheduling, soft-cancellation, attendance/no-show transitions, PT-assigned member lookup with remaining session balance, and booking-request read/response endpoints.

## 2. 1:1 Frontend Mapping & Route Prefix
Maps 1:1 to `frontend/src/app/frontend_trainer/trainer_coaching/coaching_sessions/` preserving mixed FE prefixes (`/api/v1/trainer/sessions` and `/api/v1/trainer/trainer_sessions/*`).

## 3. Rule 0I Five-Gate Evaluation
- (a) Route/tab: Dedicated coaching sessions screen.
- (b) Entity lifecycle: `TENANT_DB.coaching_sessions` lifecycle.
- (c) Source file count: `17` prod `.ts` files (`5–20` target).
- (d) Standalone tests: Jest unit + contract + 8-state harness.
- (e) Isolation: Zero sibling module imports, `4/7` core slots.
Decision: KEEP COHESIVE.

## 4. Directory Structure
Tier-4 `{cap}-{artifact}/` layout under `sessions-*` with preserved entity/migration, `contracts/`, locales `{en,hi}`, docs, and tests.

## 5. Owned & Referenced Tables (Rules 39A/39B)
Owned: `TENANT_DB.coaching_sessions` (`1766480520000`, `coaching-session.entity.ts` — untouched & registered). Read-only joins: `staff`, `members`, `pt_assignments`. Infra: `events_outbox`, `audit_logs`, `idempotency_keys`. Zero direct writes to `pt_assignments`.

## 6. API Endpoints
- `GET /api/v1/trainer/sessions` (`?format=rag`)
- `GET /api/v1/trainer/trainer_sessions/members` (`?format=rag`)
- `GET /api/v1/trainer/trainer_sessions/booking-requests` (`?format=rag`, honest `[]`)
- `POST /api/v1/trainer/sessions` (`@Idempotent()`, `201`)
- `PATCH /api/v1/trainer/trainer_sessions/:id` (`@Idempotent()`, `200`)
- `DELETE /api/v1/trainer/trainer_sessions/:id` (`@Idempotent()`, `200`, `data: null`)
- `POST /api/v1/trainer/trainer_sessions/:id/attendance` (`@Idempotent()`, dual-intent attendance/no-show, `200`, `data: null`)
- `POST /api/v1/trainer/trainer_sessions/booking-requests/:id/{accept,decline}` (`@Idempotent()`, honest `404` until table exists)

## 7. Authentication & RBAC
Global JWT guard + `@Roles(UserRole.TRAINER)`. Every operation resolves active `staff.id` from `jwt.sub` and scopes sessions to `trainer_staff_id = staff.id`.

## 8. Multi-Tenancy Isolation
Dual-layer DB-per-tenant + `gym_id`, `branch_id` (where scoped), `trainer_staff_id`, and `deleted_at IS NULL` predicates on all queries.

## 9. DTO Validation & Input Sanitization
`class-validator` + `class-transformer` + `sanitizePlainText()` + `ValidationPipe`. Validates calendar `YYYY-MM-DD` and `HH:mm` / `h:mm AM/PM` times.

## 10. Domain Rules & Slot Overlap Guard
`hasOverlappingSession()` rejects colliding `SCHEDULED` intervals with `409`. Transitions out of `COMPLETED`/`MISSED`/`CANCELLED` throw `409`.

## 11. Concurrency & Idempotency (Rule 103)
All 6 mutation routes enforce UUIDv4 `Idempotency-Key` stored durably in `TENANT_DB.idempotency_keys` with `X-Cache: IDEMPOTENCY_HIT`.

## 12. Transactions, Outbox & Events (Rules 8A.1, 49, 50)
Single-DB `UnitOfWork` writes mutation + `events_outbox` + redacted `audit_logs`. Emits `TRAINER_SESSIONS.SESSION.{CREATED,UPDATED,CANCELLED,COMPLETED,NO_SHOW}` (consumers own downstream `pt_assignments` balance decrements).

## 13. Filtering & Ordering
Supports `date` (UTC `YYYY-MM-DD`) and `filter` (`All|PT|Group`). Ordered chronologically by `scheduled_at ASC, id ASC`.

## 14. RAG Support (Rule 117)
All 3 `GET` endpoints support `?format=rag` (`text/markdown; charset=utf-8`), masking phone numbers via `maskPhone()` and omitting internal IDs.

## 15. Error Handling & Codes
9 typed exceptions (`TRAINER_SESSIONS.*`) using `HttpStatus.*`. Zero raw SQL/stack leakage.

## 16. Localization (Rule 107)
Co-located `en` and `hi` JSON files covering all 9 error keys and 8 message keys.

## 17. Rule 75 Ceilings
All files strictly under Rule 75 ceilings (zero `ARCHITECTURE-EXCEPTION` needed).

## 18. Security & Privacy
Zero sibling table writes, zero direct deletes (soft-cancel preserves audit trail), masked phone in RAG, zero fake booking-request records.

## 19. Mock Scenarios & Harness
8-state canonical catalog + standalone NestJS harness & seed fixture.

## 20. Known Contract Gaps & Conflicts
- `CONTRACT_MISSING`: No `booking_requests` table exists (`GET` returns `[]`, `accept/decline` throw honest `404`).
- `CONTRACT_MISSING`: `coaching_sessions` models 1:1 PT sessions (`member_id NOT NULL`); no group-class capacity, `is_online`, or `recurrence_rule` columns (`filter=Group` returns `[]`).
- `location`/`room` packed concisely into `notes varchar(500)`.
- Resolved in v1.0.1: FE `url_config.ts` now uses canonical `/api/v1` prefix on all 10 routes; FE MSW returns canonical `400 VALIDATION.DTO.FAILED` with `error` and `validationErrors[]`, `201` on create, `X-Cache: IDEMPOTENCY_HIT`, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.

## 21. Portability & Host Requirements
Requires only `4/7` `@Global()` core contracts listed in `contracts/required-core-contracts.json`.

## 22. Verification Summary
- v1.0.1 (2026-12-29): Added `ERROR_CATEGORIES.*` on all 9 typed exceptions (Rule 64), converted HI locale JSON files to Devanagari (Rule 107), and added contract unit assertions.
- Read-only PostgreSQL probe confirmed both `smart_gym_tenant_audit_disposable.coaching_sessions` and `smart_gym_tenant_demo.coaching_sessions` match all 12 columns, `coach_sess_status_enum`, PK/FK, and `CHK_coach_sess_dur_pos`.
- Static type-check, ESLint, Jest unit/contract tests, SQL parity, encoding, and build verified locally; live Redis/browser runtime remains `DEFERRED_TO_HOST_RUNTIME`.
