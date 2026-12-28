---
role: manager
domain: manager-communications
submodule: notifications-inbox
api_prefix: /api/v1/manager/notifications
owned_tables: []
shared_owner_table: TENANT_DB.notifications
read_only_tables:
  - TENANT_DB.tenant_settings
core_slots_used: 5
core_slots_budget: 7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Notifications Inbox — Backend Feature Specification

## 1. Purpose & Bounded Context
Autonomous `manager-communications` leaf providing the authenticated manager's branch/gym notification inbox, KPI counts, read/read-all state updates, and Rule 111 soft-delete dismissal.

## 2. Role & 1:1 Frontend Ownership
Mirrors `frontend_manager/manager_communications/notifications_inbox/` 1:1 across all 5 endpoints with zero sibling imports.

## 3. Registered Endpoints
- `GET /api/v1/manager/notifications` (`?search`, `?type`, `?priority`, `?status`, `?page`, `?limit`, `?format=rag`)
- `GET /api/v1/manager/notifications/kpis` (`?format=rag`)
- `PATCH /api/v1/manager/notifications/read-all` (`Idempotency-Key` UUIDv4 mandatory; registered BEFORE `:id/read`)
- `PATCH /api/v1/manager/notifications/:id/read` (`Idempotency-Key` UUIDv4 mandatory)
- `DELETE /api/v1/manager/notifications/:id` (`Idempotency-Key` UUIDv4 mandatory; Rule 111 soft-delete)

## 4. Owned Tables & Migrations
None — `TENANT_DB.notifications` remains singly owned by `admin-communication/communication-notifications-center` (`1766479440000`, `1766481900000`, Rule 39A).

## 5. Read-Only Same-DB References
`TENANT_DB.tenant_settings` (`business_timezone` lookup scoped to `gym_id` + `deleted_at IS NULL`).

## 6. Domain Rules & Soft-Delete Semantics (Rule 111)
- Maps DB `severity` (`CRITICAL`/`WARNING`/`INFO`) <-> FE `priority` (`HIGH`/`MEDIUM`/`LOW`).
- `markReadIfUnread` uses `COALESCE(read_at, now())` so initial read timestamps remain immutable.
- `DELETE /:id` performs Rule 111 soft-delete (`SET deleted_at = now(), updated_at = now()`), never hard-delete.
- `todayCount` uses tenant IANA `business_timezone` (`AT TIME ZONE $4`), never PG server timezone.

## 7. Authentication & RBAC
JWT auth + `@Roles(UserRole.MANAGER)` on both controllers; `401 COMM.NOTIFICATION.UNAUTHENTICATED` when actor missing.

## 8. Multi-Tenancy & Recipient Isolation
Every read and mutation strictly binds `gym_id = $1::uuid AND (branch_id = $2::uuid OR branch_id IS NULL) AND recipient_user_id = $3::uuid AND deleted_at IS NULL`. Cross-user or cross-branch `:id` returns `404`.

## 9. Validation & Sanitization
`ValidationPipe` + `NotifsInboxListQueryDto` (empty/`ALL` normalization, enum allowlists, `limit <= 100`) and UUID checks (`400 COMM.NOTIFICATION.INVALID_ID`).

## 10. Idempotency & Transactions (Rule 103)
All 3 mutations wrap `UnitOfWorkService.execute()` inside `IdempotencyService.executeOnce()` with durable PG `idempotency_keys`.

## 11. Outbox Events & Audit Logging
Atomically emits `COMM.NOTIFICATION.READ` (only when transitioning unread -> read), `COMM.NOTIFICATION.READ_ALL`, and `COMM.NOTIFICATION.DELETED` alongside redacted `audit_logs`.

## 12. Caching & Invalidation
Versioned per-user cache (`${gymId}:${branchId}:${userId}`), TTL `45s`, invalidated strictly inside `session.onAfterCommit()`.

## 13. Minor-Unit Money & Formatting
Not applicable (no monetary fields).

## 14. RAG Markdown Support (Rule 117)
Both `GET` endpoints support `?format=rag` returning `text/markdown; charset=utf-8`.

## 15. Error Handling & i18n
Typed `NotifsInboxDomainException` subclasses with `DOMAIN.ENTITY.REASON` codes and co-located EN/HI JSON files (`notifications-inbox-locales/{en,hi}/`).

## 16. Known Conflicts & Contract Gaps
- `CONTRACT_MISSING`: `TENANT_DB.notifications` lacks `type`, `member_id`, and `member_name` columns. `type` maps honestly to `'SYSTEM'`, `memberId`/`memberName` return `null`, and filtering by non-`'SYSTEM'` types returns `{ notifications: [], total: 0 }`.

## 17. File Size & Architecture Exceptions
Zero Rule 75 exceptions. All 16 executable TS files stay strictly below configured line limits.

## 18. Rule 0I 5-Gate Matrix
1. FE route/tab: YES (`notifications_inbox`)
2. Entity/lifecycle: YES (recipient inbox read/dismiss lifecycle)
3. Source file count: `16` executable TS files (`5-20` Goldilocks target)
4. Standalone tests: YES (unit + contract specs, harness, seed, 8-state catalog)
5. DI/sibling isolation: YES (`0` sibling imports, `0` `.forRoot()`)

## 19. Test Coverage Summary
Jest unit & contract suites verify `severity <-> priority` mapping, honest `SYSTEM` type, empty KPI defaults, DB failure `500`, RAG output, invalid UUID `400`, cross-user/missing `404`, unread -> read outbox event, mark-all-read, soft-delete, post-commit cache invalidation, 8-state catalog, RBAC metadata, and DTO filter validation.

## 20. Security & Privacy Controls
Parameterized SQL only. Strict recipient isolation prevents horizontal privilege escalation (IDOR).

## 21. Runtime Verification Status (Rule 113)
`SOURCE_COMPLETE_LOCAL_TREE_VERIFIED`. Live PostgreSQL SQL queries, `information_schema` diff, and Redis `SETNX` / PG `idempotency_keys` race checks are `DEFERRED_TO_HOST_RUNTIME`.

## 22. Version History
- `2026-12-26`: Initial autonomous implementation mirroring `frontend_manager/manager_communications/notifications_inbox` 1:1 (completes 5/5 in `manager-communications`).
