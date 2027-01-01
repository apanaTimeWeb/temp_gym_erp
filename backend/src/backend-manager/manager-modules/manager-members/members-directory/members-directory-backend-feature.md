---
role: manager
domain: manager-members
submodule: members-directory
api_base: /api/v1/manager/members
db_placement: TENANT_DB (rw: members, member_subscriptions, payments, assigned_diet_plans, assigned_workout_plans; ro: branches, staff, membership_plans, attendance_records, diet_plans, workout_plans, tenant_settings)
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Members Directory — Backend Feature Spec

## 1. Module Purpose
Central branch member lifecycle backend mirroring `frontend_manager/manager_members/members_directory` 1:1 across 17 endpoints.

## 2. Role Plane & Scope
Operational `MANAGER` role authenticated via JWT; scoped to `(tenantContext.gymId, tenantContext.branchId)`.

## 3. Owned Entities & Tables
None (0 owned tables). Uses existing authoritative `TENANT_DB` tables owned by `admin-members`, `admin-billing`, `admin-finance`, `admin-attendance`, `admin-hr`, `membership-lifecycle`, and `manager-workout-diet-library`.

## 4. API Endpoints
10 GET endpoints (static before `:id`) + 7 `@Idempotent()` mutations (`POST /`, `PATCH /:id`, `DELETE /:id`, `POST /:id/renew`, `POST /:id/payments`, `POST /:id/diet-plans`, `POST /:id/workouts`).

## 5. Request DTOs & Validation
`MembersListQueryDto`, `MembersFormatQueryDto`, `CreateManagerMemberDto`, `UpdateManagerMemberDto`, `RenewMemberDto`, `CreateMemberPaymentDto`, `AssignDietPlanDto`, `AssignWorkoutPlanDto`.

## 6. Response Envelopes
Standard `ApiSuccess<T>` / `ApiFailure`; list/export return `meta: PaginationMeta`.

## 7. Security & Multi-Tenancy
Every query/write binds `gym_id` + `branch_id` + `deleted_at IS NULL` (`staff` uses `primary_branch_id`).

## 8. Aadhaar Encryption (Rule 53)
12-digit Aadhaar encrypted via `AesEncryptionService.encrypt()`, redacted in `idempotency_keys`, never returned or audited in plaintext.

## 9. Pricing, Money & Renewal (Rules 109, 119)
Integer minor units strictly; authoritative plan charges read from `membership_plans`; renewals lock member row `FOR UPDATE` and carry forward prior dues.

## 10. Transactions & Outbox
`UnitOfWorkService.execute()` wraps multi-table writes + `events_outbox` + redacted `audit_logs`.

## 11. Caching Strategy
No read cache on live member balances/directory to prevent stale financial dues.

## 12. Background Jobs & Schedulers
None.

## 13. External Adapters & Circuit Breakers
None.

## 14. RAG Projection (`?format=rag`)
Supported on list, export, stats, and detail with `maskEmail()` / `maskPhone()`.

## 15. Localization (`en` / `hi`)
Co-located bundles in `directory-locales/{en,hi}/`.

## 16. Error Taxonomy
`MEMBERS.AUTH.UNAUTHENTICATED` (401), `MEMBERS.MEMBER.NOT_FOUND` (404), `MEMBERS.PLAN.NOT_FOUND` (404), `MEMBERS.DIET_PLAN.NOT_FOUND` (404), `MEMBERS.WORKOUT_PLAN.NOT_FOUND` (404), `MEMBERS.MEMBER.DUPLICATE` (409), `MEMBERS.FILTER.INVALID_DATE_RANGE` (400), `MEMBERS.MEMBER.EMPTY_UPDATE` (400), `MEMBERS.MEMBER.VALIDATION_FAILED` (400), `MEMBERS.QUERY.FAILED` (500).

## 17. Rule 75 File Ceilings & Exceptions
All source files verified against hard ceilings (`controller<=200`, `service<=300`, `repo<=200`, `dto<=150`, `module<=100`, `mapper<=120`).

## 18. Core Dependencies (`5/7`)
`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`.

## 19. Known Conflicts & Gaps
See `members-directory-backend-contract.md` §4 (`status` enum bridge, `freezeUntil` column gap, FE split note).

## 20. Test Strategy & Harness
Jest unit + contract specs covering 8-state catalog, RBAC, all 7 `@Idempotent()` mutations, Aadhaar encryption/redaction, authoritative pricing, PG `23505` mapping, inverted date filter, DB error bubbling, and RAG PII masking.

## 21. Standalone Compilation & Portability
`contracts/core-contracts.stub.ts` and `contracts/required-core-contracts.json` (`5/7`, zero sibling imports).

## 22. Change History
- Initial implementation as Unit 26/31 in `backend-manager` (1:1 from `frontend_manager/manager_members/members_directory`).
