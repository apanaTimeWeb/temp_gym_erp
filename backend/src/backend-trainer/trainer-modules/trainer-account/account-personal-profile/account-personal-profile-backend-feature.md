---
feature: "trainer-account-personal-profile"
owner_role: "trainer"
module_version: "1.0.1"
api_contract_source: "account-personal-profile-backend-contract.md"
last_verified_date: "2026-12-29"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Trainer Account Personal Profile Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**:
  - Authenticated trainer personal profile retrieval (`GET /api/v1/trainer/profile`) including optional `?format=rag` PII-masked markdown projection.
  - Idempotent self-profile editing (`PATCH /api/v1/trainer/profile`) covering personal details (`name`, `phone`), coaching profile (`specialization`, `bio`, `experienceYears`), and encrypted banking/UPI payout details (`bankName`, `accountNumber`, `ifscCode`, `accountHolderName`, `upiId`).
  - Ownership of `TENANT_DB.trainer_profiles` schema, entity, reversible migration, and deterministic unit/contract tests.
- **Non-Scope / Delegated**:
  - Password changes, session rotation, and credential mutations are strictly owned by sibling `account-security`.
  - Notifications inbox is owned by sibling `account-notifications`.
  - `TENANT_DB.staff` and `TENANT_DB.branch_staff` DDL remain singly owned by `admin-hr/hr-staff-management` (Rule 39A).
  - `MASTER_DB.users` and `MASTER_DB.auth_user_tenant_memberships` DDL remain singly owned by `backend-auth`.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `personal-profile-controllers/trainer-account-personal-profile-query.controller.ts` | Query Controller | Read-only `GET /api/v1/trainer/profile` + `@RagResponse()` |
| `personal-profile-controllers/trainer-account-personal-profile-command.controller.ts` | Command Controller | Idempotent `PATCH /api/v1/trainer/profile` |
| `personal-profile-services/trainer-account-personal-profile-query.service.ts` | Domain Service | Loads profile inside JWT tenant scope + masks payout values |
| `personal-profile-services/trainer-account-personal-profile-orchestrator.service.ts` | Orchestrator | Coordinates hashed idempotency, TX, AES encryption, masked-echo preservation |
| `personal-profile-repositories/trainer-profile.entity.ts` | ORM Entity | Authoritative `TENANT_DB.trainer_profiles` definition |
| `personal-profile-repositories/trainer-account-personal-profile-read.repository.ts` | Read Repository | Scoped `staff LEFT JOIN trainer_profiles` + read-only `MASTER_DB` verify |
| `personal-profile-repositories/trainer-account-personal-profile-write.repository.ts` | Write Repository | `FOR UPDATE` staff lock, `trainer_profiles` upsert, outbox + redacted audit |
| `personal-profile-mappers/trainer-account-personal-profile.mapper.ts` | Mapper | Pure `toDomain`/`toEntity`/`toResponseDto` |
| `personal-profile-mappers/trainer-account-personal-profile-payout-mask.mapper.ts` | Mapper | Payout masking, masked-echo detection, safe http(s) URL check |
| `personal-profile-mappers/trainer-account-personal-profile-rag.mapper.ts` | RAG Mapper | Self-contained PII-masked markdown serializer (Rule 117) |
| `personal-profile-domain/trainer-account-personal-profile.domain.ts` | Domain Model | Framework-free pure domain model (Rule 89) |
| `personal-profile-dto/trainer-account-personal-profile-{query,write,response}.dto.ts` | DTOs | `class-validator` + Swagger OpenAPI schemas |
| `personal-profile-constants/trainer-account-personal-profile.constants.ts` | Constants | Events, error codes, i18n keys, validation bounds, regexes |
| `personal-profile-exceptions/trainer-account-personal-profile.exceptions.ts` | Exceptions | Typed HTTP exceptions w/ `errorCode` + `messageKey` |
| `personal-profile-types/trainer-account-personal-profile.types.ts` | Types | Isolated row, update, wire, and scope interfaces |
| `personal-profile-migrations/1766483460000-TrainerAccountProfile-CreateTrainerProfilesTable.ts` | Migration | Reversible `ADDITIVE` migration for `TENANT_DB.trainer_profiles` |
| `personal-profile-locales/{en,hi}/trainer-account-personal-profile-{errors,messages}.json` | Locales | Active EN/HI localized error and status strings (Rule 107) |
| `personal-profile-tests/{unit,fixtures,harness}/` | Tests | Unit specs, contract specs, 8-state mock catalog, standalone harness |
| `contracts/{core-contracts.stub.ts,required-core-contracts.json}` | Portability | Host contract stubs and manifest (6 / 7 slots) |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `TrainerAccountPersonalProfileQueryController` | GET | `/api/v1/trainer/profile` | Fetch own trainer profile (`?format=rag` supported) | `200`, `401`, `403`, `404` | `JwtAuthGuard`, `RolesGuard(TRAINER)` |
| `TrainerAccountPersonalProfileCommandController` | PATCH | `/api/v1/trainer/profile` | Idempotent self-profile update | `200`, `400`, `401`, `403`, `404`, `409` | `JwtAuthGuard`, `RolesGuard(TRAINER)` |

## 4. Frozen API Contract
Mirrors `frontend/src/app/frontend_trainer/trainer_account/account_personal_profile/trainer_account_personal_profile_features.md` and `api/TrainerAccountPersonalProfileProfileApi.ts`. See `account-personal-profile-backend-contract.md` for full JSON examples.

- **PATCH Request DTO:** `UpdateTrainerAccountPersonalProfileDto` (`name?`, `phone?`, `specialization?`, `bio?`, `experienceYears?`, `bankName?`, `accountNumber?`, `ifscCode?`, `accountHolderName?`, `upiId?`). Rejects `email`, `role`, `id`, `gymId`, `branchId`, `password` (`400 VALIDATION.DTO.FAILED`).
- **Response Envelope:** `ApiSuccess<TrainerAccountPersonalProfileResponseDto>` with `success`, `message`, `data`, `requestId`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- **Header & Snapshot:** `id`, `name`, `email`, `phone`, `role`, `joinedAt`, `avatarInitial`, `experienceYears`, `specialization`.
- **Coaching Section:** `specialization` (up to 10 items), `bio` (max 500 chars), `certifications?`, `specialties?`, `languagesSpoken?`, `profilePhotoUrl?`.
- **Payout Section (Nested + Flat Compatibility):** `bankDetails.{bankName,accountNumber,ifscCode,accountHolderName,upiId}` plus mirrored flat fields `bankName`, `accountNumber`, `ifscCode`, `accountHolderName`, `upiId` (masked on read; masked echo preserved on write).
- **Emergency Contact:** `emergencyContact? { name, phone, relation }` (assembled from `staff` + `trainer_profiles.emergency_contact_relation`).

## 6. Query & Mutation Flow / Key Sequences
- **GET:** `JwtAuthGuard` → `RolesGuard(TRAINER)` → `QueryController` → `QueryService` → `MASTER_DB` active trainer membership check → `TENANT_DB` `staff LEFT JOIN trainer_profiles` → in-memory AES decrypt strictly for masked display → `Mapper.toResponseDto()` → `ResponseInterceptor` (JSON or `?format=rag` markdown).
- **PATCH:** `JwtAuthGuard` → `RolesGuard(TRAINER)` → `ValidationPipe` (sanitize + whitelist) → `CommandController` → `Orchestrator` → `MASTER_DB` membership check → SHA-256 digest of `accountNumber`/`upiId` → `IdempotencyService.executeOnce()` (`TENANT_DB.idempotency_keys`) → `UnitOfWork(TENANT_DB)` → `FOR UPDATE` lock on `staff` → preserve masked echo / AES-256-GCM encrypt new payout → update `staff` + upsert `trainer_profiles` → insert `events_outbox` + redacted `audit_logs` → commit → return masked `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Endpoint | Required Roles | Tenant Scoping Filter |
|---|---|---|
| `GET /api/v1/trainer/profile` | `UserRole.TRAINER` | `MASTER_DB` membership `(user_id, gym_id, branch_id, TRAINER)` + `TENANT_DB` `(user_id, gym_id, branch_id/branch_staff, deleted_at IS NULL)` |
| `PATCH /api/v1/trainer/profile` | `UserRole.TRAINER` | Same JWT-derived scope with `FOR UPDATE` lock; `gymId`/`branchId` never accepted from body/headers/query |

## 8. Data and State Architecture
- **Owned Table:** `TENANT_DB.trainer_profiles` (`TrainerProfileEntity`).
- **Authorized Shared Tables (NO duplicate DDL):** `TENANT_DB.staff`, `TENANT_DB.branch_staff` (owned by `admin-hr/hr-staff-management`); `MASTER_DB.users`, `MASTER_DB.auth_user_tenant_memberships` (owned by `backend-auth`).
- **Constraints (`<= 63 bytes`):** `PK_trainer_profiles`, `FK_trainer_profiles_staff_st_id` (`staff.id`, `ON DELETE RESTRICT`), `UQ_trainer_profiles_gym_staff` (partial `WHERE deleted_at IS NULL`), `CHK_trainer_profiles_exp_range` (`0..50` or `NULL`).
- **Soft-Delete:** `deleted_at IS NULL` enforced on `staff`, `branch_staff`, `trainer_profiles`, `users`, `auth_user_tenant_memberships`.

## 9. Repository Layer & Query Methods
- Concern-split into `ReadRepository` (`findByUserId`, `findByUserIdOrThrow`, `findActiveMasterIdentity`) and `WriteRepository` (`lockStaffRowOrThrow`, `applyProfileUpdate`).
- Single `LEFT JOIN` eliminates N+1 queries (Rule 34). All SQL uses parameterized placeholders `$1..$N`.

## 10. Caching Strategy & Redis Key Registry
- Read-through `GET` caching is intentionally disabled on this low-cardinality PII-bearing self-profile endpoint (`X-Cache: BYPASS`).
- Redis is used strictly for `IdempotencyService` distributed locks (`lock:idempotency:{actorId}:{tenantScope}:{endpoint}:{key}`, TTL 15s) and centralized rate limiting (`AUTHENTICATED_READ` / `AUTHENTICATED_WRITE`).

## 11. Event Emitter & Consumer Registry
- **Emitted Event:** `TRAINER_PROFILE.ACCOUNT.UPDATED` (defined locally in `personal-profile-constants/`, aggregated in `src/core/event-registry.constants.ts` under `EVENT_REGISTRY.TRAINER`).
- **Transport:** Transactional Outbox (`TENANT_DB.events_outbox`) → Redis Streams (Rule 8 Edge Case A.1).
- **Payload Safety:** Carries `{ staffId, userId, fieldsChanged, bankAccountUpdated, upiIdUpdated }` — zero raw bank/UPI/phone PII.
- **Consumed Events:** None.

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queues or scheduled cron jobs owned by this sub-module.

## 13. Concurrency, Locks & Idempotency Rules
- **Pessimistic Lock:** `SELECT ... FROM "staff" ... FOR UPDATE` inside `UnitOfWorkService.execute(tenantDs)` (Rule 41).
- **Idempotency:** `@Idempotent()` + `IdempotencyService.executeOnce()` backed durably by `TENANT_DB.idempotency_keys` (`409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH` on divergent payload; `X-Cache: IDEMPOTENCY_HIT` on exact replay). Bank/UPI values are SHA-256 digested before entering `idempotency_keys` (Rule 103).

## 14. Error & Exception Registry
| Exception Class | Domain Error Code | HTTP Status | i18n Key |
|---|---|---|---|
| `TrainerAccountPersonalProfileUnauthenticatedException` | `TRAINER_PROFILE.AUTH.UNAUTHENTICATED` | `HttpStatus.UNAUTHORIZED` | `errors.trainer_account_personal_profile.unauthenticated` |
| `TrainerAccountPersonalProfileNotFoundException` | `TRAINER_PROFILE.ACCOUNT.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.trainer_account_personal_profile.notFound` |
| `TrainerAccountPersonalProfileInvalidPhoneException` | `TRAINER_PROFILE.ACCOUNT.INVALID_PHONE` | `HttpStatus.BAD_REQUEST` | `errors.trainer_account_personal_profile.invalidPhone` |
| `TrainerAccountPersonalProfileInvalidIfscException` | `TRAINER_PROFILE.ACCOUNT.INVALID_IFSC` | `HttpStatus.BAD_REQUEST` | `errors.trainer_account_personal_profile.invalidIfsc` |
| `TrainerAccountPersonalProfilePersistenceException` | `TRAINER_PROFILE.ACCOUNT.PERSISTENCE_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.trainer_account_personal_profile.persistenceFailed` |

## 15. Security, PII & Audit Logging Requirements
- **Encryption at Rest (Rule 53):** `bank_account_encrypted` and `upi_id_encrypted` encrypted via `AesEncryptionService` (`aes-256-gcm`).
- **Response Masking (Rule 35):** Bank account returned as `**********7890` (last 4 only), UPI as `mi***@oksbi`. Masked echo submitted back on `PATCH` preserves ciphertext unchanged.
- **RAG Masking (Rule 117):** Email (`t***@example.com`), phone (`***10`), and payout setup (`Configured (masked)`) redacted in markdown.
- **Audit Redaction (Rule 30):** `audit_logs` records masked phone and boolean update flags only — zero raw account/UPI/email/secrets.

## 16. Approved External & Infrastructure Dependencies
- **Core Dependencies (6/7):** `MasterDataSourceProvider`, `TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`.
- **Sibling Sub-Module Dependencies:** **NONE**.
- **External Adapters:** None.

## 17. File Responsibility Map & Architecture Exceptions
- Every controller, service, repository, mapper, DTO, entity, migration, and constant file declares `// RESPONSIBILITY:` + `// FLOW:` headers (Rules 76, 79).
- Zero Rule 75 file-size exceptions needed (all files fit within strict ceilings: Controller ≤200, Service ≤300, Repo ≤200, Entity/DTO ≤150, Module ≤100, Mapper ≤120 — check verified counts).

## 18. ADR & Known Contract Gaps
- **ADR-001 (Rule 39A Extension Table):** Trainer coaching profile fields (`specialization`, `bio`, `experience_years`, `profile_photo_url`, `languages_spoken`, `account_holder_name`, `emergency_contact_relation`) live in `TENANT_DB.trainer_profiles` rather than adding competing DDL migrations to `admin-hr`'s `staff` table.
- **ADR-002 (Masked Payout Echo Preservation):** Returning raw bank/UPI on `GET` violates Rule 35/53; returning masked values while preserving stored ciphertext when the caller echoes `*` protects PII without overwriting payout data on unrelated profile saves.
- **ADR-003 (Single-DB TX Boundary):** `PATCH` commits strictly in `TENANT_DB` and emits `TRAINER_PROFILE.ACCOUNT.UPDATED` to `events_outbox` rather than attempting a cross-DB transaction with `MASTER_DB.users`.
- **Contract Notes:**
  1. `RESOLVED (2026-12-29)`: Frontend `url_config.ts` aligned to `/api/v1/trainer/profile` matching backend `@Controller('trainer/profile')` + global prefix `api` + URI version `1` and `next.config.ts` rewrite.
  2. `RESOLVED (2026-12-29)`: Frontend MSW validation handler aligned from `422` to canonical `400 VALIDATION.DTO.FAILED` with `validationErrors[]` per Rule 98, plus `X-Cache: IDEMPOTENCY_HIT` replay and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.
  3. `RESOLVED (2026-12-29)`: Frontend Zod schema now mirrors backend normalized phone bounds (`>= 7` digits and `<= 20` stored chars), `ifscCode` alphanumeric `4..20`, and integer `experienceYears` (`0..50`).
  4. `CONTRACT_MISSING`: Password change remains owned by sibling `account-security`. No cross-DB consumer syncing `MASTER_DB.users` from `TRAINER_PROFILE.ACCOUNT.UPDATED` is wired in `backend-auth` yet.
  5. **Host Runtime Note (Gate 0.04/0.06, 2026-12-29):** Live PG `smart_gym_tenant_audit_disposable` has `trainer_profiles` with all columns/constraints matching `TrainerProfileEntity`; `smart_gym_tenant_demo` does not yet have `trainer_profiles` migrated (left untouched per safety policy).
  6. **Edge Cases / AI Warnings:** (a) Never accept `email`/`role`/`gymId`/`password` in `UpdateTrainerAccountPersonalProfileDto` (Rule 37); (b) Never pass raw `accountNumber`/`upiId` to `IdempotencyService` or `events_outbox` (Rule 35/53/103); (c) Never return raw `bank_account_encrypted` or plaintext account numbers in JSON or RAG markdown (Rule 35/117).

## 19. Rule Compliance Checklist
- [x] Rule 0A.2: Universal 4-tier sub-module tree, Domain Quarantine, zero parent shared folders
- [x] Rule 0A.2 #4: Zero sibling imports; password stays in `account-security`
- [x] Rule 0G / 39: Dual-layer multi-tenancy (`TenantContext` + SQL predicates)
- [x] Rule 7: Concern-split `read` / `write` repositories
- [x] Rule 8A.1 / 8B: Transactional Outbox in single `TENANT_DB` `UnitOfWork`
- [x] Rule 9: `HttpStatus.*` enums everywhere
- [x] Rule 10 / 18 / 84 / 88: `@/` aliases, ESM, zero barrels, strict import order
- [x] Rule 12 / 116: Swagger/OpenAPI annotations on all endpoints & DTOs
- [x] Rule 24 / 24A / 39A / 39B / 100: Single table owner `trainer_profiles`, `<= 63-byte` constraints, registered in `TENANT_RUNTIME_MIGRATIONS`
- [x] Rule 28 / 82 / 82A / 98: Canonical `ApiResponse<T>` + full FE field parity + `400` validation shape
- [x] Rule 30 / 35 / 46 / 53: Redacted audit, input sanitization, AES-256-GCM encryption
- [x] Rule 41 / 103: `FOR UPDATE` row lock + durable PG `idempotency_keys` w/ hashed PII
- [x] Rule 44 / 48 / 83: Central rate-limit tiers, CQRS-Lite split, `@Roles(UserRole.TRAINER)`
- [x] Rule 75 / 76 / 79 / 80 / 89 / 115: Line ceilings, headers, JSDoc, Entity/Domain/Mapper split
- [x] Rule 101 / 107 / 117: Real behavioral tests, EN/HI locales, local RAG PII-masked mapper

## 20. Standalone Run, Mock & Test Harness
1. **Harness:** `personal-profile-tests/harness/trainer-account-personal-profile.harness.ts` (`@nestjs/testing` standalone module with mocked core contracts; zero SQLite).
2. **Seed:** `personal-profile-tests/harness/trainer-account-personal-profile.seed.ts`.
3. **8-State Catalog:** `personal-profile-tests/fixtures/trainer-account-personal-profile-mock-scenarios.ts` (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`).
4. **Command:** `npm test -- src/backend-trainer/trainer-modules/trainer-account/account-personal-profile/`

## 21. Module Portability & Host Integration Guide
1. Place folder at `src/backend-trainer/trainer-modules/trainer-account/account-personal-profile/`.
2. Import `AccountPersonalProfileModule` inside `TrainerAccountModule`, mounted in `BackendTrainerModule` and `AppModule`.
3. Register `TrainerProfileEntity` in `TENANT_HOST_ENTITIES` and `TrainerAccountProfileCreateTrainerProfilesTable1766483460000` in `TENANT_RUNTIME_MIGRATIONS`, then run `npm run db:migrate`.
4. Ensure `ENCRYPTION_KEY_BASE64`, `ENCRYPTION_KEY_VERSION`, DB, and Redis env vars exist in host `ConfigService`.

## 22. Deliverables & Version History
- 10/10 Source Portability Checklist complete (autonomous tree, zero sibling imports, standalone harness+seed, local DTOs, local repos, Doc Trio w/ 22 sections, frozen FE contract parity, core stubs ≤7, 8-state mocks, standalone testable).
- **Selenium/E2E Handoff:** `EXPLICITLY_SKIPPED_BY_USER` in current run.

| Version | Date | Author | Changes |
|---|---|---|---|
| `1.0.0` | `2026-12-28` | Antigravity | Initial complete implementation of `trainer-account/account-personal-profile` with `TENANT_DB.trainer_profiles` migration, masked payout echo safety, hashed idempotency, EN/HI locales, RAG mapper, harness, and unit/contract tests |
| `1.0.1` | `2026-12-29` | Antigravity | Added explicit `::auth_user_role_enum` cast (Rule 95), trimmed whitespace payout clear safety, expanded contract/service regression specs (enum cast, Devanagari parity, phone >20, payout clear), and aligned §18 with FE 1:1 `/api/v1` + `400` + Zod parity fixes |
