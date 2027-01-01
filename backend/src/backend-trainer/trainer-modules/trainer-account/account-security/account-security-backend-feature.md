---
feature: trainer-account-security
owner_role: trainer
module_version: "1.0.1"
api_contract_source: frontend/src/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config.ts
last_verified_date: "2026-12-29"
last_verified_commit: working-tree
documentation_status: VERIFIED_SOURCE_RUNTIME_DEFERRED
portability_score: "13/14 (live PG/Redis deferred)"
---

# Trainer Account Security — Backend Feature Specification

## 1. Scope & Non-Scope
This autonomous sub-module owns authenticated trainer password rotation and read-only account security posture reporting strictly on `MASTER_DB`. It enforces constant-time `scrypt` verification, anti-enumeration timing equalization, SHA-256-redacted durable idempotency, atomic revocation of other active device sessions/refresh tokens/push registrations, transactional outbox emission, and redacted immutable audit logging.
- **In Scope:** `PATCH /api/v1/trainer/trainer_profile/password`, `GET /api/v1/trainer/trainer_profile/security` (`?format=rag`), local crypto helper, session/token/push revocation, EN/HI locales, 8-state mocks, and unit/contract specs.
- **Non-Scope:** Personal profile editing and `GET /api/v1/trainer/profile` (owned by `account-personal-profile`), login/logout/refresh issuance (`backend-auth`), MFA enrollment/TOTP setup (not contracted by FE), and frontend/E2E/Selenium edits.
- **Zero Duplicate DDL:** Reuses `backend-auth` `MASTER_DB` tables without competing entities or migrations.

## 2. Sub-Module Directory & Component Inventory
- `account-security.module.ts` — Autonomous Tier-4 NestJS module (no `.forRoot()`).
- `AI_REPAIR_SCOPE.md` — Scoped repair boundary, 4/7 core slots, verification commands.
- `contracts/` — `core-contracts.stub.ts`, `required-core-contracts.json`.
- `security-constants/` — `trainer-account-security.constants.ts`.
- `security-controllers/` — `-query.controller.ts`, `-command.controller.ts`.
- `security-domain/` — `trainer-account-security.domain.ts` (zero ORM imports).
- `security-dto/` — `-query.dto.ts`, `-write.dto.ts`, `-response.dto.ts`.
- `security-exceptions/` — `trainer-account-security.exceptions.ts`.
- `security-locales/{en,hi}/` — errors & messages JSON bundles.
- `security-mappers/` — `.mapper.ts`, `-rag.mapper.ts`.
- `security-repositories/` — `-read.repository.ts`, `-write.repository.ts`.
- `security-services/` — `-crypto.service.ts`, `-query.service.ts`, `-orchestrator.service.ts`.
- `security-tests/{fixtures,harness,unit,integration}/` — 8-state catalog, seed, harness, service & contract specs.
- `security-types/` — `trainer-account-security.types.ts`.

## 3. Controller & Endpoint Inventory
| Method | Full Route | Controller | Auth / Guards | Rate Limit | SLA |
|---|---|---|---|---|---|
| `GET` | `/api/v1/trainer/trainer_profile/security` | `TrainerAccountSecurityQueryController.fetchSecurityPosture` | `@Roles(UserRole.TRAINER)` | `AUTHENTICATED_READ` | T2 `<200ms` |
| `PATCH` | `/api/v1/trainer/trainer_profile/password` | `TrainerAccountSecurityCommandController.updatePassword` | `@Roles(UserRole.TRAINER)` + `@Idempotent()` | `AUTHENTICATED_WRITE` | T3 `<500ms` |

## 4. Frozen API Contract
See [account-security-backend-contract.md](./account-security-backend-contract.md) for verbatim request/response envelopes, error codes, and `TRAINER_SECURITY.PASSWORD.UPDATED` event schema. `PATCH /password` strictly returns `data: null` for 1:1 parity with FE `TrainerAccountSecurityTrainerPasswordResponseSchema` (`z.null()`).

## 5. UI-Required Fields Mapping (`Rule 82A`)
| UI / API Field | Source | Validation / Notes |
|---|---|---|
| `currentPassword` | Request body | `@IsString()`, `@MinLength(1)`, `@MaxLength(128)` |
| `newPassword` | Request body | `@IsString()`, `@MinLength(8)`, `@MaxLength(128)` |
| `confirmPassword` | Optional body | Validated for exact match when provided (FE strips before submit) |
| `data` (password response) | Envelope | Strictly `null` (`z.null()`) |
| `id`, `email`, `mfaEnabled`, `accountActive`, `activeSessionCount`, `passwordLastUpdatedAt` | `GET /security` | Safe posture card fields (zero hashes/secrets) |

## 6. Query & Mutation Flow / Key Sequences
- **Query (`GET /security`):** `JwtAuthGuard + RolesGuard(TRAINER)` -> `QueryController` -> `QueryService` reads `gymId`, optional `branchId` from `TenantContextService` -> `ReadRepository` parameterized `MASTER_DB` query -> `Mapper.toDomain()` -> `toPostureResponse()` -> `ResponseInterceptor` (JSON or `?format=rag` Markdown with masked email).
- **Mutation (`PATCH /password`):** `JwtAuthGuard + RolesGuard(TRAINER)` -> `ValidationPipe` -> `CommandController` -> `Orchestrator` computes SHA-256 digests -> `IdempotencyService.executeOnce(MASTER_DB)` -> validates `confirmPassword` & `newPassword !== currentPassword` -> reads `password_hash` -> constant-time `scrypt` check (dummy hash if user missing) -> hashes new password with 16B random salt -> `UnitOfWork(MASTER_DB)` updates `users.password_hash`, revokes OTHER active `auth_device_sessions`, rotates their `auth_refresh_tokens`, deactivates their `auth_push_devices`, inserts `events_outbox` + redacted `audit_logs` -> returns `ApiSuccess<null>` (`X-Cache: IDEMPOTENCY_HIT` on replay).

## 7. Permissions, RBAC & Tenant Isolation
- `@Roles(UserRole.TRAINER)` enforced at controller class level (Rule 83).
- `gymId` obtained exclusively from `TenantContextService.getGymId()` (JWT claim; never client headers/body).
- Optional `branchId` read from `TenantContextService.getTenantScope().branchId ?? null`; SQL requires `m.gym_id = $2::uuid AND ($3::uuid IS NULL OR m.branch_id = $3::uuid OR m.branch_id IS NULL) AND m.role = 'TRAINER'`.
- `userId` sourced exclusively from `@CurrentUser().userId` (cannot target another user's ID).

## 8. Data & State Architecture
- **Owned Tables:** None (zero competing DDL, zero migrations in this module).
- **Authorized `MASTER_DB` Tables (owned by `backend-auth` / `src/core/`):**
  - `users` (`id`, `email`, `password_hash`, `mfa_enabled`, `is_active`, `updated_at`, `deleted_at`)
  - `auth_user_tenant_memberships` (`user_id`, `gym_id`, `branch_id`, `role`, `is_active`, `deleted_at`)
  - `auth_device_sessions` (`id`, `user_id`, `revoked_at`, `updated_at`, `deleted_at`)
  - `auth_refresh_tokens` (`session_id`, `rotated_at`)
  - `auth_push_devices` (`session_id`, `is_active`, `updated_at`, `deleted_at`)
  - `events_outbox`, `audit_logs`, `idempotency_keys`

## 9. Repository Layer & Query Methods
Concern-split per Rule 7:
- `TrainerAccountSecurityReadRepository`: `findPostureByUserAndScope`, `findCredentialsByUserAndScope`.
- `TrainerAccountSecurityWriteRepository`: `updatePasswordAndRevokeOtherSessions` (delegates private `revokeOtherSessions`, `recordOutboxAndAudit`).
All SQL is parameterized (`$1`..`$6`), quoted identifiers, `extractReturningRows()` normalized (Rule 70), zero string interpolation.

## 10. Caching Strategy & Redis Key Registry
- No read-through `GET` cache (`X-Cache` unused on `GET /security`; always fresh session count).
- Mutating `PATCH /password` emits `X-Cache: IDEMPOTENCY_HIT` strictly on durable PG `idempotency_keys` replay (Rule 103).

## 11. Event Emitter & Consumer Registry
- **Emitted:** `TRAINER_SECURITY.PASSWORD.UPDATED` (v1, registered in `src/core/event-registry.constants.ts` and `security-constants/`).
- **Consumed:** None.

## 12. Background Jobs & Distributed Queue Tasks
- None owned by this sub-module (`NOT_APPLICABLE` — outbox relay to Redis Streams is host-owned in `src/infrastructure/`).

## 13. Concurrency, Locks & Idempotency Rules
- `@Idempotent()` enforces UUIDv4 `Idempotency-Key` / `X-Idempotency-Key` backed by durable `MASTER_DB.idempotency_keys` (`UNIQUE(actorId, tenantScope, endpoint, idempotencyKey)`).
- Request fingerprint hashes `userId + '\0' + password` via SHA-256 (raw passwords never stored).
- Same key + changed password payload returns `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.
- Session revocation uses `COALESCE("revoked_at", $3)` and `COALESCE("rotated_at", $2)` for concurrent safety.
- Failed password checks throw before idempotency persistence, allowing clean retry.

## 14. Error & Exception Registry
| Exception | HTTP Status | `errorCode` | Trigger |
|---|---|---|---|
| `TrainerAccountSecurityUnauthenticatedException` | `HttpStatus.UNAUTHORIZED` | `TRAINER_SECURITY.AUTH.REQUIRED` | Missing actor |
| `TrainerAccountSecurityNotFoundException` | `HttpStatus.NOT_FOUND` | `TRAINER_SECURITY.ACCOUNT.NOT_FOUND` | Missing/inactive membership or 0-row update |
| `TrainerAccountSecurityInvalidPasswordException` | `HttpStatus.UNAUTHORIZED` | `TRAINER_SECURITY.PASSWORD.CURRENT_INVALID` | Constant-time scrypt mismatch |
| `TrainerAccountSecurityPasswordMismatchException` | `HttpStatus.BAD_REQUEST` | `TRAINER_SECURITY.PASSWORD.MISMATCH` | Optional `confirmPassword !== newPassword` |
| `TrainerAccountSecurityPasswordUnchangedException` | `HttpStatus.BAD_REQUEST` | `TRAINER_SECURITY.PASSWORD.UNCHANGED` | `newPassword === currentPassword` |

## 15. Security, PII & Audit Logging
- `scrypt` 16-byte random salt + 64-byte key + `timingSafeEqual` + `DUMMY_TRAINER_SCRYPT_HASH`.
- Structured logger records `{ context, requestId, tenantId, action, revokedOtherSessions }` only.
- `audit_logs` stores `oldValue: null`, `newValue: { passwordChanged: true, revokedOtherSessions }`, `ipAddress`, `correlationId`.
- `?format=rag` masks email (`t***@example.com`) and emits zero secrets.

## 16. Approved External & Infra Dependencies
- **Core slots (`4/7`):** `MasterDataSourceProvider`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`.
- **Sibling dependencies:** `NONE`.
- **Third-party packages:** Zero new dependencies added (uses Node built-in `node:crypto`).

## 17. File Responsibility Map & Exceptions
All files strictly within Rule 75 line ceilings (no `ARCHITECTURE-EXCEPTION` required):
- Controllers: `<=200` lines; Services: `<=300` lines; Repositories: `<=200` lines; DTOs: `<=150` lines; Module: `<=100` lines; Mappers: `<=120` lines.

## 18. ADR & Known Contract Gaps
1. **RESOLVED (2026-12-29) — 1:1 `GET /api/v1/trainer/trainer_profile/security` Ownership:** Frontend `account_security` now calls `GET /api/v1/trainer/trainer_profile/security` (zero sibling calls to `account-personal-profile`'s `/api/v1/trainer/profile`) and renders `mfaEnabled`, `activeSessionCount`, and `accountActive`.
2. **RESOLVED (2026-12-29) — FE MSW `400 VALIDATION.DTO.FAILED`:** Aligned from `422` to canonical `400` with `validationErrors[]`, `X-Cache: IDEMPOTENCY_HIT`, and `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`.
3. **RESOLVED (2026-12-29) — FE `url_config.ts` `/api/v1` Prefix:** Both `SECURITY` and `PASSWORD` now include `/api/v1`.
4. **Password complexity:** FE strength meter displays uppercase/number/symbol as advisory UI checks; FE Zod enforces `min(8)` / `max(128)` (`ERR_PASSWORD_TOO_LONG`). BE matches `min(8)` / `max(128)` 1:1.
5. **Host Runtime Note (`2026-12-29`):** Read-only PG `information_schema` verified all 8 `MASTER_DB` tables (`users`, `auth_user_tenant_memberships`, `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`, `events_outbox`, `audit_logs`, `idempotency_keys`) exist in `smart_gym_master`. Redis `6379` is down locally (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist
Complies with Rules `0A.1`, `0A.2`, `0E`, `0F`, `0G`, `0G-B`, `0H`, `0I`, `1–7`, `8A.1`, `8B`, `8C`, `9`, `10`, `12`, `14`, `15`, `18`, `19`, `26`, `28`, `30`, `35`, `36`, `37`, `38`, `39A`, `39B`, `44`, `48`, `49`, `50`, `52`, `56`, `57`, `62`, `64`, `69`, `70`, `71`, `75`, `76`, `78`, `79`, `80`, `82`, `82A`, `83`, `84`, `85`, `86`, `87`, `88`, `89`, `92`, `98`, `101`, `103`, `107`, `115`, `116`, `117`, `123`. Live PG/Redis runtime checks remain `DEFERRED_TO_HOST_RUNTIME`.

## 20. Standalone Run, Mock & Test Harness
- Harness: `security-tests/harness/account-security.harness.ts` (`createAccountSecurityTestHarness`)
- Seed: `security-tests/harness/account-security.seed.ts` (`seedTrainerAccountSecurity`)
- 8-state catalog: `security-tests/fixtures/trainer-account-security-mock-scenarios.ts`
- Run: `npx jest "src/backend-trainer/trainer-modules/trainer-account/account-security"`

## 21. Module Portability & 4-Step Host Integration Guide
1. Copy `account-security/` into `src/backend-{role}/{role}-modules/{role}-{domain}/`.
2. Verify 4 core providers in `contracts/required-core-contracts.json` are globally exported.
3. Add `TRAINER_SECURITY.PASSWORD.UPDATED` to `src/core/event-registry.constants.ts`.
4. Import `AccountSecurityModule` in `TrainerAccountModule`.

## 22. Deliverables & Version History
- `1.0.0` (`2026-12-28`): Initial full implementation & verification (Unit 2/17 of `backend-trainer`). No Selenium/E2E artifacts (`EXPLICITLY_SKIPPED_BY_USER`). Live PG/Redis runtime checks `DEFERRED_TO_HOST_RUNTIME`.
- `1.0.1` (`2026-12-29`): Added explicit `::auth_user_role_enum` casts (Rule 95), switched exception `error` categories to `ERROR_CATEGORIES`, converted `hi/*.json` locales to Hindi Devanagari (Rule 107), expanded contract/service regression specs, and resolved FE 1:1 `/api/v1` + `GET /security` + `400` + `max(128)` parity.
