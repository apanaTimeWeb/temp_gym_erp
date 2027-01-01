---
feature: trainer-members-directory-and-profile
owner_role: trainer
module_version: "1.0.0"
api_contract_source: frontend/src/app/frontend_trainer/trainer_members/members_directory_and_profile/config/trainer_members_directory_and_profile.url_config.ts
last_verified_date: "2026-12-28"
last_verified_commit: working-tree
documentation_status: VERIFIED_SOURCE_RUNTIME_DEFERRED
portability_score: "13/14 (live PG/Redis deferred)"
---

# Trainer Members Directory & Profile — Backend Feature Specification

## 1. Scope & Non-Scope
This autonomous sub-module owns trainer-assigned member directory browsing, KPI stats, member profile inspection (overview, PT package, diet/workout snapshots, monthly attendance calendar, progress logs, trainer notes, blacklist flag), restricted profile edits, diet/workout plan assignment, quick note creation, and broadcast event queuing strictly on `TENANT_DB`.
- **In Scope:** All 11 endpoints matching `trainer_members_directory_and_profile.url_config.ts` 1:1 (8 GET w/ `?format=rag` + 3 `@Idempotent()` mutations), EN/HI locales, 8-state mocks, harness/seed, unit/contract specs.
- **Non-Scope:** Dedicated standalone notes CRUD (`members-trainer-notes`, Unit 5), full member lifecycle/payments/renewals (`backend-manager`/`backend-admin`), external WhatsApp/Email/Push provider calls (downstream outbox relay), and frontend/E2E/Selenium edits.
- **Zero Duplicate DDL:** Reuses authoritative `TENANT_DB` tables owned by `backend-admin`, `backend-manager`, and `trainer-members/members-trainer-notes`.

## 2. Sub-Module Directory & Component Inventory
- `members-directory-and-profile.module.ts`, `AI_REPAIR_SCOPE.md`, `contracts/*`
- `directory-and-profile-{constants,types,domain,exceptions,dto,mappers,repositories,services,controllers,locales,tests}/`

## 3. Controller & Endpoint Inventory
See [members-directory-and-profile-backend-contract.md](./members-directory-and-profile-backend-contract.md). Static routes (`stats`, `broadcast`, `diet-plans`, `workout-plans`) are registered strictly before dynamic `:id` routes in both query and command controllers.

## 4. Frozen API Contract
All 8 GETs support `?format=rag` (`text/markdown; charset=utf-8` with `maskEmail()`/`maskPhone()`). All 3 mutations require RFC-4122 UUIDv4 `Idempotency-Key` and emit `X-Cache: IDEMPOTENCY_HIT` on replay.

## 5. UI-Required Fields Mapping (`Rule 82A`)
Matches FE `TrainerMembersMemberSchema`, `TrainerMembersMemberStatsSchema`, `TrainerMembersBroadcastSummarySchema`, `TrainerMembersTrainerMemberDietPlanListItemSchema`, `TrainerMembersTrainerMemberWorkoutPlanSchema`, `TrainerMembersTrainerMemberAttendanceDaySchema`, and `TrainerMembersTrainerMemberProgressEntrySchema`.

## 6. Query & Mutation Flow / Key Sequences
- **Reads:** `QueryController` -> `QueryService` resolves `staff.id` from `jwt.sub` -> `ReadRepository` / `PlansRepository` (scoped `pt_assignments`) -> `Mapper` -> JSON or RAG Markdown.
- **Writes:** `CommandController` -> `Orchestrator` -> `IdempotencyService(TENANT_DB)` -> `UnitOfWork(TENANT_DB)` -> `WriteRepository` -> `events_outbox` + redacted `audit_logs` -> refreshed detail.

## 7. Permissions, RBAC & Tenant Isolation
`@Roles(UserRole.TRAINER)` on both controllers. `gymId` + optional `branchId` sourced from `TenantContextService`. Member access requires active `pt_assignments` row linking `member_id` to caller's `staff.id`.

## 8. Data & State Architecture
Zero owned tables / zero duplicate DDL. Reuses `members`, `branches`, `staff`, `member_subscriptions`, `membership_plans`, `pt_assignments`, `pt_packages`, `diet_plans`, `assigned_diet_plans`, `workout_plans`, `assigned_workout_plans`, `attendance_records`, `member_progress_logs`, `member_blacklist_entries`, `trainer_notes`, `events_outbox`, `audit_logs`, `idempotency_keys`.

## 9. Repository Layer & Query Methods
Concern-split (Rule 7):
- `TrainerMembersReadRepository`: staff lookup, paginated roster, detail, stats, broadcast summary.
- `TrainerMembersPlansRepository`: diet/workout plans, attendance, progress logs, notes, plan existence checks.
- `TrainerMembersWriteRepository`: allowlisted field patch, diet/workout replacement, note insert, outbox+audit.

## 10. Caching Strategy & Redis Key Registry
No read-through `GET` cache. Mutations emit `X-Cache: IDEMPOTENCY_HIT` on durable PG `idempotency_keys` replay.

## 11. Event Emitter & Consumer Registry
Emits `TRAINER_MEMBERS.MEMBER.UPDATED`, `TRAINER_MEMBERS.DIET.ASSIGNED`, `TRAINER_MEMBERS.WORKOUT.ASSIGNED`, `TRAINER_MEMBERS.NOTE.CREATED`, `TRAINER_MEMBERS.BROADCAST.REQUESTED`.

## 12. Background Jobs & Distributed Queue Tasks
None owned locally (`NOT_APPLICABLE` — broadcast delivery consumer is host-owned).

## 13. Concurrency, Locks & Idempotency Rules
`@Idempotent()` UUIDv4 backed by `TENANT_DB.idempotency_keys`. Diet/workout replacement executes atomically inside `UnitOfWork`.

## 14. Error & Exception Registry
`401 TRAINER_MEMBERS.AUTH.REQUIRED`, `404 TRAINER_MEMBERS.TRAINER.NOT_FOUND`, `404 TRAINER_MEMBERS.MEMBER.NOT_FOUND`, `404 TRAINER_MEMBERS.PLAN.NOT_FOUND`, `400 TRAINER_MEMBERS.NOTE.INVALID`, `400 TRAINER_MEMBERS.BROADCAST.INVALID`.

## 15. Security, PII & Audit Logging
`aadhaar_encrypted` and `medical_notes_encrypted` never selected. `search`, `note`, `subject`, and `message` sanitized via `sanitizePlainText()`. `audit_logs` stores zero raw note/broadcast bodies.

## 16. Approved External & Infra Dependencies
`4/7` core slots: `TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`. Zero sibling dependencies.

## 17. File Responsibility Map & Exceptions
All files strictly under Rule 75 ceilings (no `ARCHITECTURE-EXCEPTION`).

## 18. ADR & Known Contract Gaps
1. **No `progress_status` column (`CONTRACT_MISSING`):** Filtering by `Good|Average|Needs Attention` returns `[]` honestly; `broadcast.attentionCount` returns `0`.
2. **No general non-PT trainer roster table (`VERIFIED`):** Roster scopes strictly via `pt_assignments` (`trainer_staff_id = staff.id`) per Rule 83 least privilege.
3. **No PAR-Q/assessment columns on `members` (`CONTRACT_MISSING`):** Only `assessment.medicalHistory` maps to `members.medical_history`.
4. **Mixed FE URL prefixes:** `/api/v1/trainer/members` (list) vs `/api/v1/trainer/trainer_members/*` (all others) matched verbatim 1:1 with `encodeURIComponent(id)` (resolved v1.0.1).
5. **FE MSW `400` parity (resolved v1.0.1):** Updated MSW validation failures from `422` to canonical `400 VALIDATION.DTO.FAILED` with `error` + `validationErrors[]`, `X-Cache: IDEMPOTENCY_HIT`, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.
6. **Broadcast delivery:** Queues durable `TRAINER_MEMBERS.BROADCAST.REQUESTED` outbox event; external WhatsApp/Email/Push dispatch handled downstream by host worker.

## 19. Rule Compliance Checklist
Complies with Rules `0A.1`, `0A.2`, `0E`, `0F`, `0G`, `0G-B`, `0H`, `0I`, `1–7`, `8A.1`, `8B`, `8C`, `9`, `10`, `12`, `14`, `15`, `17`, `18`, `19`, `26`, `28`, `29`, `30`, `35`, `36`, `37`, `38`, `39A`, `39B`, `44`, `46`, `48`, `49`, `50`, `53`, `56`, `57`, `62`, `64`, `69`, `70`, `71`, `75`, `76`, `78`, `79`, `80`, `82`, `82A`, `83`, `84`, `85`, `86`, `87`, `88`, `89`, `92`, `94`, `95`, `98`, `101`, `103`, `107`, `115`, `116`, `117`.

## 20. Standalone Run, Mock & Test Harness
Harness: `directory-and-profile-tests/harness/members-directory-and-profile.harness.ts`. Seed: `members-directory-and-profile.seed.ts`. 8-state mocks: `trainer-members-directory-and-profile-mock-scenarios.ts`. Run: `npx jest "src/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile"`.

## 21. Module Portability & 4-Step Host Integration Guide
Copy folder, ensure 4 global core providers, register 5 `TRAINER_MEMBERS.*` events in `EVENT_REGISTRY.TRAINER`, import in `TrainerMembersModule`.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-28`): Initial full implementation & verification (Unit 4/17 of `backend-trainer`). No Selenium/E2E (`EXPLICITLY_SKIPPED_BY_USER`). Live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.
- `1.0.1` (`2026-12-29`): Added `escapeLikePattern()` + `ESCAPE '\\'` on `ILIKE` search (Rule 92), `ERROR_CATEGORIES.*` on all 6 exceptions (Rule 64), Devanagari HI locales (Rule 107), and contract unit assertions. Read-only PG probe confirmed all 15 referenced tables, 4 enums, and 9 key `members` columns present on `smart_gym_tenant_audit_disposable`.
