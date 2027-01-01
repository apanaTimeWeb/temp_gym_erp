---
role: manager
domain: manager-dashboard
submodule: profile-and-security
api_base: /api/v1/manager/profile
db_placement: MASTER_DB (rw: users, sessions, outbox, audit, idempotency) + TENANT_DB (ro: branches)
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Profile & Security — Backend Feature Spec

## 1. Module Purpose
Owns the authenticated manager's self-service profile read/update and password rotation workflows (1:1 parity with `frontend_manager/manager_dashboard/profile_and_security`).

## 2. Role Plane & Scope
Operational `MANAGER` role authenticated via JWT; scoped to `(actor.userId, tenantContext.gymId, tenantContext.branchId)`.

## 3. Owned Entities & Tables
None (0 owned tables). Reuses `MASTER_DB` auth tables owned by `backend-auth` and reads `TENANT_DB.branches` owned by `admin-gyms`.

## 4. API Endpoints
- `GET /api/v1/manager/profile` (`?format=json|rag`)
- `PATCH /api/v1/manager/profile` (`@Idempotent()`)
- `PATCH /api/v1/manager/profile/password` (`@Idempotent()`)

## 5. Request DTOs & Validation
- `ManagerProfileFormatQueryDto` (`format?: 'json' | 'rag'`)
- `UpdateManagerProfileDto` (`name` 2–120 trimmed, `phone` 7–32 trimmed -> normalized 7–20)
- `UpdateManagerPasswordDto` (`currentPassword` 1–128, `newPassword` 8–128, `confirmPassword` 1–128; untrimmed)

## 6. Response Envelopes
Standard `ApiSuccess<T>` / `ApiFailure` via `ResponseInterceptor` and `ValidationExceptionFilter`; replay returns `X-Cache: IDEMPOTENCY_HIT`.

## 7. Security & Multi-Tenancy
- `MASTER_DB` membership predicate requires `gym_id = JWT gymId`, `(branch_id = JWT branchId OR branch_id IS NULL)`, `role = 'MANAGER'`, `is_active = true`, `deleted_at IS NULL`.
- `TENANT_DB.branches` query binds both `id = JWT branchId` and `gym_id = JWT gymId`.

## 8. Password Security
- Uses `node:crypto scrypt` (16-byte random salt, 64-byte key, `scrypt$salt$hash` format matching `auth-login`) + `timingSafeEqual` + `DUMMY_MANAGER_SCRYPT_HASH`.
- Revokes all OTHER active `auth_device_sessions`, `auth_refresh_tokens`, and `auth_push_devices` on rotation.

## 9. Idempotency & Concurrency
- Both `PATCH` endpoints enforce UUIDv4 `Idempotency-Key` stored durably in `MASTER_DB.idempotency_keys` scoped to `(actor.userId, gymId, endpoint, key)`.
- Password endpoint hashes passwords with SHA-256 into the fingerprint payload so plaintext never touches `idempotency_keys`.
- Profile update uses `SELECT ... FOR UPDATE` before `UPDATE`.

## 10. Transactions & Outbox
- Single-DB `UnitOfWorkService.execute(masterDataSource, ...)` commits domain write + `events_outbox` + redacted `audit_logs` atomically.
- Events: `PROFILE.ACCOUNT.UPDATED`, `PROFILE.PASSWORD.UPDATED`.

## 11. Caching Strategy
No Redis read cache needed for single-row PK lookup; avoids stale profile/credential views.

## 12. Background Jobs & Schedulers
None.

## 13. External Adapters & Circuit Breakers
None.

## 14. RAG Projection (`?format=rag`)
`mapProfileToRag()` returns Markdown with `maskEmail()` and `maskPhone()` (no raw PII).

## 15. Localization (`en` / `hi`)
Co-located bundles in `profile-and-security-locales/{en,hi}/manager-profile-and-security-{errors,messages}.json`.

## 16. Error Taxonomy
`PROFILE.AUTH.UNAUTHENTICATED` (401), `PROFILE.ACCOUNT.NOT_FOUND` (404), `PROFILE.ACCOUNT.INVALID_NAME` (400), `PROFILE.ACCOUNT.INVALID_PHONE` (400), `PROFILE.PASSWORD.INVALID_CURRENT` (401), `PROFILE.PASSWORD.MISMATCH` (400), `PROFILE.PASSWORD.UNCHANGED` (400), `PROFILE.QUERY.FAILED` (500).

## 17. Rule 75 File Ceilings & Exceptions
Zero exceptions; all source files strictly within limits (`controller<=200`, `service<=300`, `repo<=200`, `dto<=150`, `module<=100`, `mapper/util<=120`).

## 18. Core Dependencies (`5/7`)
`MasterDataSourceProvider`, `TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`.

## 19. Known Conflicts & Gaps
- `SOURCE_CONFLICT`: `role` returns `UserRole.MANAGER` (`'MANAGER'`) vs FE mock `'Branch Manager'`.
- `SOURCE_CONFLICT`: FE raw phone max 32 vs `MASTER_DB.users.phone` `varchar(20)` (normalized length check).
- `DEFERRED_TO_HOST_RUNTIME`: Live PG/Redis execution.

## 20. Test Strategy & Harness
- Unit + Contract Jest specs covering 8-state catalog, RBAC, `@Idempotent()`, DTO bounds, HTML sanitization, phone normalization, DB error bubbling, password verification/mismatch/unchanged, SHA-256 fingerprint safety, and RAG PII masking.
- Harness + read-only seed helper in `profile-and-security-tests/harness/`.

## 21. Standalone Compilation & Portability
`contracts/core-contracts.stub.ts` and `contracts/required-core-contracts.json` (`5/7` core slots, zero sibling imports).

## 22. Change History
- Initial implementation as Unit 23/31 in `backend-manager` (1:1 from `frontend_manager/manager_dashboard/profile_and_security`).
