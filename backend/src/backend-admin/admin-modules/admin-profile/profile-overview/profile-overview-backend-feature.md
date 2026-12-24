---
feature: "profile-overview"
owner_role: "admin"
owner_domain: "admin-profile"
module_version: 1
api_version: "v1"
route_count: 3
read_only: false
core_infra_slots: "6/7"
emitted_events:
  - "ADMIN.PROFILE.UPDATED"
  - "ADMIN.PROFILE.PASSWORD_UPDATED"
consumed_events: []
owned_tables: []
last_verified_date: "2026-12-24"
documentation_status: "current"
---

# Admin Profile Overview — Backend Feature Specification

## 1. Scope and Non-Scope
Self-service authenticated Admin profile view, profile update (`name`, `phone`), and password rotation (with revocation of all other active device sessions). Out of scope: other users' accounts, login/logout/refresh flows (`backend-auth`), MFA enrollment.

## 2. Owned Endpoint Inventory
- `GET /api/v1/admin/adminProfile/fetchProfile` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`, `?format=json|rag`)
- `POST /api/v1/admin/adminProfile/updateProfile` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: true`)
- `POST /api/v1/admin/adminProfile/updatePassword` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: true`, returns `data: null`)

## 3. Navigation & Ownership Mapping
1:1 autonomous backend counterpart for `frontend/src/app/frontend_admin/admin_profile/profile_overview`.

## 4. API Request & Response Contract
See `profile-overview-backend-contract.md`. Exact field parity with FE `adminProfileDataSchema` and `adminProfilePasswordUpdateResponseSchema = z.null()`.

## 5. Authentication & Authorization
`@Roles(UserRole.ADMIN)` + explicit actor check throwing `AdminProfileUnauthenticatedException` (`401`). All SQL statements enforce active `ADMIN` membership in verified `gymId`.

## 6. Multi-Tenancy & Branch Isolation
`TenantContextService.getGymId()` scopes every `auth_user_tenant_memberships` join and `TENANT_DB.branches` lookup. Zero cross-DB physical FKs.

## 7. Database Ownership & Placement
Zero owned migrations/entities. Reads/updates authoritative `MASTER_DB` auth/user tables; reads `TENANT_DB.branches.name` for branch display label.

## 8. Password Security & Session Revocation
Uses Node `node:crypto` `scrypt` (`scrypt$salt$hash`) + `timingSafeEqual` + `DUMMY_PROFILE_SCRYPT_HASH` anti-enumeration timing equalization. Password update atomically revokes all OTHER active `auth_device_sessions`, rotates their `auth_refresh_tokens`, and deactivates their `auth_push_devices`.

## 9. Validation Rules
- `updateProfile`: `name` trimmed `2..100`, `phone` trimmed `7..20` matching `/^[+0-9()\s.-]+$/` with `7..15` digits.
- `updatePassword`: `currentPassword` `1..128`, `newPassword` & `confirmPassword` `8..128`, must match, and must differ from `currentPassword`.

## 10. Caching Strategy
Redis cache (`admin_profile_overview`, `TTL=60s`), scoped by `gymId` + `userId`. Invalidated strictly inside `onAfterCommit` on `updateProfile`.

## 11. RAG Projection
Local `admin-profile-overview-rag.mapper.ts` masks email & phone using `maskEmail` / `maskPhone` (`Content-Type: text/markdown; charset=utf-8`).

## 12. Error Codes & Safe Responses
`ADMIN_PROFILE.{AUTH.UNAUTHENTICATED,ACCOUNT.NOT_FOUND,PHONE.INVALID,PASSWORD.INVALID,PASSWORD.MISMATCH,PASSWORD.UNCHANGED,OPERATION.FAILED}`. Zero raw password/hash/SQL leaks.

## 13. Security & PII Rules
Never selects/serializes `password_hash` or `mfa_secret_encrypted`. Redacts passwords from `idempotency_keys` (SHA-256 non-reversible digests only), outbox payloads, and `audit_logs`. Masks phone in audit/outbox payloads.

## 14. SLA Registry Entries
All 3 routes registered in `backend/src/core/config/endpoint-sla.registry.ts` (`TIER_2_STANDARD_CRUD`, `200ms`).

## 15. Concurrency & Idempotency (Rule 103)
- `GET fetchProfile`: `idempotencyRequired: false`.
- `POST updateProfile` & `POST updatePassword`: UUIDv4 `Idempotency-Key` enforced via `IdempotencyService.executeOnce` scoped to `actorId`, `gymId`, and endpoint.

## 16. Events & Transactional Outbox
Commits `ADMIN.PROFILE.UPDATED` and `ADMIN.PROFILE.PASSWORD_UPDATED` atomically inside `UnitOfWorkService` alongside `audit_logs`.

## 17. Internationalization (EN/HI)
1:1 nested EN/HI locale parity in `overview-locales/{en,hi}/admin-profile-overview-{messages,errors}.json`.

## 18. Repository Split (Rule 7)
Cleanly split into `admin-profile-overview-read.repository.ts` (3 methods) and `admin-profile-overview-write.repository.ts` (2 atomic transactional methods).

## 19. Core Dependency Budget
Uses `6/7` approved core slots: `TenantContextService`, `MasterDataSourceProvider`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.

## 20. Verification Evidence
- `PROD_TS_COUNT=16`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`, `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `10/10` tests), `sp=0` (`102/101/97`), `en=0` (`2648` UTF-8 files), `lm=0` (`134/134` EN/HI locales).
- Dual-DB Disposable PG (`pg=0`): `MASTER_MIGRATIONS_RUN=38`, `TENANT_MIGRATIONS_RUN=65`, `FETCH_OK=true`, `FOREIGN_NULL=true`, `BRANCH=Downtown Main`, `UPDATED=Aarav Updated`, `REVOKED_OTHER=1`, `NEW_OK=true`, `OLD_REJECTED=true`, `CUR_ACTIVE=true`, `OTH_REVOKED=true`, `OUTBOX=2`, `AUDIT=2`, `PG_VERIFY_PROFILE_OVERVIEW_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- Local Redis `6379` unavailable (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip deferred (zero Selenium/E2E/API testing per user instruction).

## 21. Known Frontend Contract Deltas
Logged as `FCR-147`..`FCR-149` in `backend/FRONTEND_CHANGE_REQUIRED.md`.

## 22. Rollback & Maintenance
Revert `admin-profile/`, `BackendAdminModule` mount, and `endpoint-sla.registry.ts` entries; zero DB migrations to revert.
