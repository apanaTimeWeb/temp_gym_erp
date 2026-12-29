---
feature: trainer-members-trainer-notes
owner_role: trainer
module_version: "1.0.0"
api_contract_source: frontend/src/app/frontend_trainer/trainer_members/members_trainer_notes/config/trainer_members_trainer_notes.url_config.ts
last_verified_date: "2026-12-28"
last_verified_commit: working-tree
documentation_status: VERIFIED_SOURCE_RUNTIME_DEFERRED
portability_score: "13/14 (live PG/Redis deferred)"
---

# Trainer Members Trainer Notes — Backend Feature Specification

## 1. Scope & Non-Scope
This autonomous sub-module owns the `TENANT_DB.trainer_notes` entity/migration (`1766480640000`), the assigned member selector lookup (`GET /notes-members`), and trainer-authored note edits and soft-deletes (`PATCH`/`DELETE`).
- **In Scope:** `GET /api/v1/trainer/trainer_members/notes-members`, `PATCH` & `DELETE /api/v1/trainer/trainer_members/:memberId/notes/:noteId`, EN/HI locales, 8-state mocks, harness/seed, unit/contract specs.
- **Non-Scope:** Duplicate registration of `GET /:id` or `POST /:id/notes` (already served by Unit 4 `members-directory-and-profile` with full schema parity), and frontend/E2E/Selenium edits.
- **Table Owner:** Authoritative owner of `TENANT_DB.trainer_notes` (`trainer-note.entity.ts` + `1766480640000`).

## 2. Sub-Module Directory & Component Inventory
`members-trainer-notes.module.ts`, `AI_REPAIR_SCOPE.md`, `contracts/*`, `trainer-notes-{constants,types,domain,exceptions,dto,mappers,repositories,services,controllers,migrations,locales,tests}/`.

## 3. Controller & Endpoint Inventory
See [members-trainer-notes-backend-contract.md](./members-trainer-notes-backend-contract.md).

## 4. Frozen API Contract
`GET /notes-members` supports `?format=rag`. `PATCH` and `DELETE` require RFC-4122 UUIDv4 `Idempotency-Key` and emit `X-Cache: IDEMPOTENCY_HIT` on replay.

## 5. UI-Required Fields Mapping (`Rule 82A`)
Matches FE `TrainerMembersTrainerNotesMemberOptionSchema` (`id`, `name`, `status`) and `TrainerMembersTrainerNotesResponseSchema` (`id`, `name`, `trainerNotes`).

## 6. Query & Mutation Flow / Key Sequences
- **Selector:** `QueryController` -> `QueryService` -> `ReadRepository` (`staff.id` + `pt_assignments`) -> `Mapper` -> JSON or RAG Markdown.
- **Edit / Soft-Delete:** `CommandController` -> `Orchestrator` -> `IdempotencyService(TENANT_DB)` -> `UnitOfWork(TENANT_DB)` -> `WriteRepository` -> `events_outbox` + redacted `audit_logs` -> refreshed timeline.

## 7. Permissions, RBAC & Tenant Isolation
`@Roles(UserRole.TRAINER)`. Enforces `gym_id`, optional `branch_id`, `pt_assignments.trainer_staff_id = staff.id`, and author check `trainer_notes.trainer_staff_id = staff.id`.

## 8. Data & State Architecture
Owns `TENANT_DB.trainer_notes` (`1766480640000-TrainerNotes-CreateTrainerNotesTable.ts`, FKs `FK_tr_notes_branches_br_id`, `FK_tr_notes_members_mem_id`, `FK_tr_notes_staff_tr_id`). Reuses `staff`, `members`, `pt_assignments`, `events_outbox`, `audit_logs`, `idempotency_keys`.

## 9. Repository Layer & Query Methods
Concern-split (Rule 7): `TrainerNotesReadRepository` (4 methods) and `TrainerNotesWriteRepository` (3 methods). Parameterized SQL, `extractReturningRows()`.

## 10. Caching Strategy & Redis Key Registry
No read-through `GET` cache. Mutations emit `X-Cache: IDEMPOTENCY_HIT` on replay.

## 11. Event Emitter & Consumer Registry
Emits `TRAINER_NOTES.NOTE.UPDATED`, `TRAINER_NOTES.NOTE.DELETED` (registered in `EVENT_REGISTRY.TRAINER`).

## 12. Background Jobs & Distributed Queue Tasks
None (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
`@Idempotent()` UUIDv4 backed by `TENANT_DB.idempotency_keys`. 0-row guarded `UPDATE` throws `404`.

## 14. Error & Exception Registry
`401 TRAINER_NOTES.AUTH.REQUIRED`, `404 TRAINER_NOTES.TRAINER.NOT_FOUND`, `404 TRAINER_NOTES.MEMBER.NOT_FOUND`, `404 TRAINER_NOTES.NOTE.NOT_FOUND`, `400 TRAINER_NOTES.NOTE.INVALID`.

## 15. Security, PII & Audit Logging
`sanitizePlainText()` strips HTML/control chars; blank post-sanitize rejects `400`. `audit_logs` & `events_outbox` omit raw note text.

## 16. Approved External & Infra Dependencies
`4/7` core slots: `TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`. Zero sibling dependencies.

## 17. File Responsibility Map & Exceptions
All files strictly under Rule 75 ceilings (no `ARCHITECTURE-EXCEPTION`).

## 18. ADR & Known Contract Gaps
1. **Shared `GET /:id` & `POST /:id/notes` (`VERIFIED`):** Served by Unit 4 `members-directory-and-profile` with `.passthrough()` Zod compatibility; avoids NestJS route collision.
2. **Module Order Invariant:** `MembersTrainerNotesModule` is imported BEFORE `MembersDirectoryAndProfileModule` in `TrainerMembersModule` so static `GET /trainer/trainer_members/notes-members` wins Express matching ahead of `:id`.
3. **FE `fitnessGoal` option field (`CONTRACT_MISSING`):** `members` table has no `fitness_goal` column; omitted cleanly (optional in FE Zod).
4. **FE MSW `422` vs BE `400` (`CONTRACT_CONFLICT`):** Rule 98 canonical `400 VALIDATION.DTO.FAILED`.

## 19. Rule Compliance Checklist
Complies with Rules `0A.1`, `0A.2`, `0E`, `0F`, `0G`, `0G-B`, `0H`, `0I`, `1–7`, `8A.1`, `8B`, `8C`, `9`, `10`, `12`, `14`, `15`, `18`, `19`, `24`, `26`, `28`, `29`, `30`, `36`, `37`, `38`, `39A`, `39B`, `44`, `46`, `48`, `49`, `50`, `56`, `57`, `60`, `62`, `64`, `69`, `70`, `71`, `75`, `76`, `78`, `79`, `80`, `82`, `82A`, `83`, `84`, `85`, `86`, `87`, `88`, `89`, `92`, `98`, `100`, `101`, `103`, `107`, `115`, `116`, `117`.

## 20. Standalone Run, Mock & Test Harness
Harness: `trainer-notes-tests/harness/members-trainer-notes.harness.ts`. Seed: `members-trainer-notes.seed.ts`. 8-state catalog: `trainer-members-trainer-notes-mock-scenarios.ts`. Run: `npx jest "src/backend-trainer/trainer-modules/trainer-members/members-trainer-notes"`.

## 21. Module Portability & 4-Step Host Integration Guide
Copy folder, keep `TrainerNoteEntity` + `1766480640000` registered, register 2 events in `EVENT_REGISTRY.TRAINER`, mount `MembersTrainerNotesModule` before `MembersDirectoryAndProfileModule`.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-28`): Initial full implementation & verification (Unit 5/17 of `backend-trainer`; completes **2/2** in `trainer-members`!). No Selenium/E2E (`EXPLICITLY_SKIPPED_BY_USER`). Live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.
- `1.0.1` (`2026-12-29`): Unit 13 combined FE+BE audit fixes — replaced string literals with `ERROR_CATEGORIES.*` on all 5 typed exceptions (Rule 64), translated HI locale bundles from Roman Hinglish to Devanagari Hindi (Rule 107), added contract regression assertions for `ERROR_CATEGORIES.*` and Devanagari script, verified `trainer_notes` / `members` / `pt_assignments` / `staff` / `events_outbox` / `audit_logs` / `idempotency_keys` read-only on `smart_gym_tenant_audit_disposable` (and `trainer_notes` / `members` on `smart_gym_tenant_demo`), and resolved FE MSW `422` → `400 VALIDATION.DTO.FAILED` plus `/api/v1` prefix parity.
