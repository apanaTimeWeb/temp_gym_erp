---
role: manager
domain: manager-reports-referrals
submodule: referrals-rewards
api_base: /api/v1/manager/referrals
owned_table: TENANT_DB.referrals
exec_ts_files: 20
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Referrals & Rewards — Backend Feature Spec (22 Sections)

## 1. Purpose & Business Context
Tracks member-to-member referral conversions, referral KPIs, and minor-unit reward claims strictly scoped to the manager's verified `gymId` and `branchId` on `TENANT_DB`.

## 2. 1:1 Frontend Contract Pairing
Mirrors `frontend_manager/manager_reports_referrals/referrals_rewards/` at `/api/v1/manager/referrals` (zero prefix drift).

## 3. Architecture & 4-Tier Tree
Follows `src/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/` (`kebab-case`, depth = 1, prefixed artifact folders, zero barrels, `EXEC_TS_COUNT=20`).

## 4. Database Placement & Single Table Ownership (Rule 39A)
Owns `TENANT_DB.referrals` exclusively via `ReferralEntity` and migrations `1766479980000` + `1766482860000`. Authorized read-only same-DB joins: `TENANT_DB.members` and `TENANT_DB.referral_sources`.

## 5. Multi-Tenancy & Isolation
Physical DB-per-tenant via `TenantDataSourceManagerService` + logical `gym_id` + `branch_id` + `deleted_at IS NULL` predicates derived exclusively from verified JWT/`TenantContext`.

## 6. Endpoint Inventory
- `GET /api/v1/manager/referrals/kpis` (`?format=json|rag`)
- `GET /api/v1/manager/referrals` (`page`, `limit`, `search`, `status`, `format`)
- `GET /api/v1/manager/referrals/:id` (`?format=json|rag`)
- `POST /api/v1/manager/referrals` (`Idempotency-Key` required, `201`)
- `POST /api/v1/manager/referrals/:id/claim` (`Idempotency-Key` required, `200`)

## 7. Authentication & RBAC
Centralized JWT guard + `@Roles(UserRole.MANAGER)`. Missing actor returns `401 REFERRALS.AUTH.UNAUTHENTICATED`.

## 8. Input Validation & Mass-Assignment Protection
DTOs enforce `class-validator` + `class-transformer` (`trim`, phone regex, UUID checks, integer minor units, ISO-4217 currency) under global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).

## 9. Response Envelope & Error Taxonomy
Host `ResponseInterceptor` wraps all JSON in canonical `ApiResponse<T>`. Typed exceptions map `400`, `401`, `404`, `409`, and `500` with stable `REFERRALS.*` error codes and zero SQL/stack leakage.

## 10. Four-Way Enum Parity (Rule 95)
- `status`: `PENDING`, `JOINED`, `REJECTED` (`referrals_status_enum`).
- `reward_status`: `PENDING`, `CLAIMED`, `NOT_APPLICABLE` (`referrals_reward_status_enum`); mapper serializes `NOT_APPLICABLE` <-> FE wire `'N/A'`.
- `reward_type`: `CASH`, `DISCOUNT`, `CREDIT` (`referrals_reward_type_enum`).

## 11. Money, Currency & Precision (Rule 109)
`reward_minor` stores non-negative integer minor units + ISO-4217 uppercase `currency` (`'INR'` default). Wire emits `rewardAmount` (integer minor units) and `currency`.

## 12. Business Invariants & Lifecycle Transitions
- New referral starts as `PENDING` / `NOT_APPLICABLE`.
- Referrer must exist in caller branch (`404`) and must not be `BLACKLISTED` (`409`).
- Duplicate active `PENDING` phone per branch is blocked by partial unique index `UQ_referrals_active_br_phone` (`409`).
- Reward claim requires `status = JOINED`, `reward_status = PENDING`, and non-expired `reward_expiry_date`; guarded by `FOR UPDATE` + conditional `UPDATE ... RETURNING`.

## 13. Concurrency, Transactions & Idempotency (Rule 103)
`UnitOfWorkService` wraps DB writes, `events_outbox`, and `audit_logs` atomically. `IdempotencyService` enforces UUIDv4 `Idempotency-Key` replay protection on both mutations.

## 14. Events & Audit Logging
Emits `REFERRALS.REFERRAL.CREATED` and `REFERRALS.REWARD.CLAIMED` to `events_outbox` and writes redacted entries to `audit_logs` (`entityType = 'referral'`).

## 15. Caching & Invalidation (Rule 106)
Branch-scoped Redis list-version key bumped strictly inside `session.onAfterCommit(...)`.

## 16. Background Jobs & External Integrations
None owned. No external HTTP adapters, webhooks, or BullMQ jobs.

## 17. Rule 0I & Rule 75 Compliance
20 executable TS source files (`5–20` Goldilocks target). Single cohesive lifecycle. All files strictly within Rule 75 line limits (no exceptions needed).

## 18. Internationalization (Rule 107)
Co-located `referrals-rewards-locales/{en,hi}/manager-referrals-rewards-{errors,messages}.json`. Stable error codes are never translated.

## 19. Universal RAG Projection (Rule 117)
All `GET` routes support `?format=rag` via local `manager-referrals-rewards-rag.mapper.ts` with mandatory phone masking (`maskPhoneForSafeOutput`).

## 20. Migrations & Rollback
- Initial: `1766479980000-ManagerReferrals-CreateReferralsTable.ts`
- Forward: `1766482860000-ManagerReferrals-AddStatusRewardAndAuditColumns.ts` (`ADDITIVE / REVERSIBLE`)
Registered chronologically in `src/database/tenant-runtime-migrations.registry.ts` (`78` total).

## 21. Verification & Test Coverage
Unit + contract Jest suites + 8-state mock scenarios + standalone harness/seed under `referrals-rewards-tests/`. Live PG/Redis execution is `DEFERRED_TO_HOST_RUNTIME`.

## 22. Known Gaps & Open Notes
- Referral reward default amount policy config is `CONTRACT_MISSING`; defaults to DB column default `0` minor units when omitted.
- Live disposable PostgreSQL migration run (`1766482860000`), `information_schema` diff, and PG/Redis concurrency tests remain `DEFERRED_TO_HOST_RUNTIME`.
- Sibling `reports-overview/` is intentionally untouched (different submodule/approval).
