---
role: trainer
domain: trainer-coaching
submodule: coaching-individual-progress
tier: 4
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
runtime_status: DEFERRED_TO_HOST_RUNTIME
owned_tables:
  - TENANT_DB.member_progress_logs
core_slots_used: 5
core_slots_budget: 7
---

# Backend Feature Specification — `coaching-individual-progress`

## 1. Purpose & Business Scope
Owns individual member progress measurement logging, paginated history, summary deltas, and encrypted medical notes management for PT-assigned members. Comparison view remains strictly owned by sibling `coaching-progress-comparison`.

## 2. 1:1 Frontend Mapping & Route Prefix
Maps 1:1 to `frontend/src/app/frontend_trainer/trainer_coaching/coaching_individual_progress/` at `/api/v1/trainer/trainer_progress_tracking/*`.

## 3. Rule 0I Five-Gate Evaluation
- (a) Route/tab: Dedicated individual progress screen.
- (b) Entity lifecycle: `TENANT_DB.member_progress_logs` lifecycle.
- (c) Source file count: `18` prod `.ts` files (`5–20` target).
- (d) Standalone tests: Jest unit + contract + 8-state harness.
- (e) Isolation: Zero sibling module imports, `5/7` core slots.
Decision: KEEP COHESIVE.

## 4. Directory Structure
Tier-4 `{cap}-{artifact}/` layout under `individual-progress-*` with preserved entity/migration, `contracts/`, locales `{en,hi}`, docs, and tests.

## 5. Owned & Referenced Tables (Rules 39A/39B)
Owned: `TENANT_DB.member_progress_logs` (`1766480580000`, `member-progress-log.entity.ts` — untouched & registered). Read-only joins: `staff`, `members`, `pt_assignments`. Infra: `events_outbox`, `audit_logs`, `idempotency_keys`.

## 6. API Endpoints
- `GET /api/v1/trainer/trainer_progress_tracking/members` (`?format=rag`)
- `GET /api/v1/trainer/trainer_progress_tracking/:memberId/entries` (`?format=rag`, `PaginationMeta`)
- `GET /api/v1/trainer/trainer_progress_tracking/:memberId/summary` (`?format=rag`)
- `POST /api/v1/trainer/trainer_progress_tracking/:memberId/entries` (`@Idempotent()`, `201`)
- `PATCH /api/v1/trainer/trainer_progress_tracking/:memberId/entries/:entryId` (`@Idempotent()`, `200`)
- `DELETE /api/v1/trainer/trainer_progress_tracking/:memberId/entries/:entryId` (`@Idempotent()`, `200`, `data: null`)

## 7. Authentication & RBAC
Global JWT guard + `@Roles(UserRole.TRAINER)`. Every member-scoped read/write requires active `staff` profile + `pt_assignments` ownership (`403` on denial).

## 8. Multi-Tenancy Isolation
Dual-layer DB-per-tenant + `gym_id`, `branch_id` (where scoped), `member_id`, and `deleted_at IS NULL` predicates on all queries.

## 9. DTO Validation & Input Sanitization
`class-validator` + `class-transformer` + `sanitizePlainText()` + `ValidationPipe`. Validates bounds (`weightKg 30..300`, `heightCm 100..300`, `bodyFatPercent 3..60`, `muscleMassKg 10..150`, `notes <=1000`).

## 10. Domain Rules & Unit Conversions
Single-conversion boundary: `weight_grams <-> weightKg` (`*1000`), `body_fat_bps <-> bodyFatPercent` (`*100`), authoritative `bmi = round2(weightKg / (heightM^2))`.

## 11. Concurrency & Idempotency (Rule 103)
All 3 mutations enforce UUIDv4 `Idempotency-Key` with SHA-256 digest of `notes` before hashing into `TENANT_DB.idempotency_keys`.

## 12. Transactions, Outbox & Events (Rules 8A.1, 49, 50)
Single-DB `UnitOfWork` writes mutation + `events_outbox` + redacted `audit_logs` (`hasNotes: boolean` only). Events: `TRAINER_PROGRESS.ENTRY.{CREATED,UPDATED,DELETED}`.

## 13. Pagination & Sorting
Server-side `page`, `limit` (`<=100`), allowlisted `sortBy` (`date|weight|bodyFat|bmi`), `sortDirection` (`asc|desc`), `PaginationMeta` matching FE `fetchTrainerProgressTrackingCompleteHistory`.

## 14. RAG Support (Rule 117)
All 3 `GET` routes support `?format=rag` (`text/markdown; charset=utf-8`), stripping encrypted medical notes and internal IDs.

## 15. Error Handling & Codes
5 typed exceptions (`TRAINER_PROGRESS.*`) using `HttpStatus.*`. Zero raw SQL/ciphertext leakage.

## 16. Localization (Rule 107)
Co-located `en` and `hi` JSON files covering all 5 error keys and 6 message keys.

## 17. Rule 75 Ceilings
All files strictly under Rule 75 ceilings (zero `ARCHITECTURE-EXCEPTION` needed).

## 18. Security & Privacy (Rule 53)
AES-256-GCM encryption via `AesEncryptionService` on `medical_notes_encrypted`; SHA-256 redacted before `idempotency_keys`; omitted from `audit_logs`, `events_outbox`, and RAG markdown.

## 19. Mock Scenarios & Harness
8-state canonical catalog + standalone NestJS harness & seed fixture.

## 20. Known Contract Gaps & Conflicts
- RESOLVED (2026-12-29): FE `url_config.ts` and MSW handlers now use canonical `/api/v1/trainer/trainer_progress_tracking/*` prefix (Rule 26).
- RESOLVED (2026-12-29): FE MSW returns `400 VALIDATION.DTO.FAILED` (`validationErrors[]`) instead of `422`, `201 Created` on POST, `totalPages: 0` on empty results, `X-Cache: IDEMPOTENCY_HIT` replay header, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` (Rules 98/103).
- RESOLVED (2026-12-29): FE Zod schema & modal HTML bounds aligned for `chestCm`/`waistCm`/`hipCm` (`10..300`).
- Optional summary goal fields (`targetWeightKg`, `targetBodyFatPercent`, `targetDate`, `goalStatus`) are not stored in `member_progress_logs` (omitted cleanly; optional in FE Zod).

## 21. Portability & Host Requirements
Requires only `5/7` `@Global()` core contracts listed in `contracts/required-core-contracts.json`.

## 22. Verification Summary
- Updated `2026-12-29` (`1.0.1`): Extended `PaginationQueryDto` (Rule 94), attached `ERROR_CATEGORIES` on typed exceptions (Rule 64), converted HI locales to Devanagari Hindi (Rule 107), and added contract regression tests.
- Static type-check, ESLint, Jest unit/contract tests, SQL parity, and encoding verified locally; both `smart_gym_tenant_audit_disposable` and `smart_gym_tenant_demo` match all 13 `member_progress_logs` columns and constraints; live PG/Redis & AES key runtime remains `DEFERRED_TO_HOST_RUNTIME`.
