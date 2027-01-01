---
role: trainer
domain: trainer-coaching
submodule: coaching-progress-comparison
tier: 4
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
runtime_status: DEFERRED_TO_HOST_RUNTIME
owned_tables: []
core_slots_used: 2
core_slots_budget: 7
---

# Backend Feature Specification — `coaching-progress-comparison`

## 1. Purpose & Business Scope
Read-only cross-member progress comparison workspace returning eligible trainer-assigned members and side-by-side trend snapshots (`improving|plateau|declining|insufficient`) without reading or exposing encrypted medical notes.

## 2. 1:1 Frontend Mapping & Route Prefix
Maps 1:1 to `frontend/src/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/` at `/api/v1/trainer/trainer_progress_comparison/{members,snapshots}` (active comparison screen switched from sibling N+1 fan-out to single server aggregation on 2026-12-29).

## 3. Rule 0I Five-Gate Evaluation
- (a) Route/tab: Dedicated progress comparison screen.
- (b) Entity lifecycle: Read-only analytics/comparison slice over `member_progress_logs`.
- (c) Source file count: `12` prod `.ts` files (`18` total `.ts` incl. tests/contracts; `5–20` target).
- (d) Standalone tests: Jest unit + contract + 8-state harness.
- (e) Isolation: Zero sibling module imports, `2/7` core slots.
Decision: KEEP COHESIVE.

## 4. Directory Structure
Tier-4 `{cap}-{artifact}/` layout under `progress-comparison-*` with `contracts/`, locales `{en,hi}`, docs, and tests.

## 5. Owned & Referenced Tables (Rules 39A/39B)
Owned: NONE (zero duplicate DDL). Read-only SQL: `TENANT_DB.member_progress_logs` (omits `medical_notes_encrypted`!), `staff`, `members`, `pt_assignments`.

## 6. API Endpoints
- `GET /api/v1/trainer/trainer_progress_comparison/members` (`?format=rag`)
- `GET /api/v1/trainer/trainer_progress_comparison/snapshots?memberIds=uuid1,uuid2` (`?format=rag`, 1..10 UUIDs)

## 7. Authentication & RBAC
Global JWT guard + `@Roles(UserRole.TRAINER)`. Every requested `memberId` is verified against `pt_assignments` (`403` if any member is unauthorized).

## 8. Multi-Tenancy Isolation
Dual-layer DB-per-tenant + `gym_id`, `branch_id` (where scoped), and `deleted_at IS NULL` predicates on all queries.

## 9. DTO Validation & Input Sanitization
`ComparisonSnapshotsQueryDto` validates `memberIds` string bounds + `format`; `parseMemberIdList()` filters & deduplicates UUIDs (`1..10` enforced).

## 10. Domain Rules & Trend Classification
Exact 1:1 parity with FE `TrainerProgressTrackingComparisonSnapshotBuilder`: weight delta (`round1`), body-fat/muscle deltas, `improving`/`plateau`/`declining`/`insufficient`.

## 11. Concurrency & Idempotency
Read-only GET endpoints only — no mutations, no `Idempotency-Key` required (Rule 103).

## 12. Transactions, Outbox & Events
Read-only — zero writes, zero emitted/consumed events.

## 13. Filtering & Batch Query Hygiene
Single `ANY($2::uuid[])` query loads all selected members' measurements without N+1 loops.

## 14. RAG Support (Rule 117)
Both `GET` routes support `?format=rag` (`text/markdown; charset=utf-8`), omitting internal IDs and medical notes.

## 15. Error Handling & Codes
4 typed exceptions (`TRAINER_COMPARISON.*`) using `HttpStatus.*`.

## 16. Localization (Rule 107)
Co-located `en` and `hi` JSON files covering all 4 error keys and 2 message keys.

## 17. Rule 75 Ceilings
All files strictly under Rule 75 ceilings.

## 18. Security & Privacy (Rule 53)
`medical_notes_encrypted` is NEVER selected or decrypted in comparison queries. Zero PII/IDs in RAG markdown.

## 19. Mock Scenarios & Harness
8-state canonical catalog + standalone NestJS harness & seed fixture.

## 20. Known Contract Gaps & Conflicts
- RESOLVED (2026-12-29): FE `url_config.ts` and active comparison screen (`useTrainerCoachingProgressComparisonComparisonScreen`) now call `/api/v1/trainer/trainer_progress_comparison/{members,snapshots}` 1:1 (eliminating sibling `/trainer/trainer_progress_tracking/*` calls and N+1 fan-out).
- NOTE: Dormant legacy helper functions retained in FE under Zero Feature Eviction are marked `@deprecated` and excluded from `url_config.ts`.

## 21. Portability & Host Requirements
Requires only `2/7` `@Global()` core contracts listed in `contracts/required-core-contracts.json`.

## 22. Verification Summary
- Updated `2026-12-29` (`1.0.1`): Attached `ERROR_CATEGORIES` on typed exceptions (Rule 64), converted HI locales to Devanagari Hindi (Rule 107), and added contract regression tests.
- Static type-check, ESLint, Jest unit/contract tests, SQL parity, and encoding verified locally; both local DBs match all 13 `member_progress_logs` columns and constraints; live PG runtime remains `DEFERRED_TO_HOST_RUNTIME`.
