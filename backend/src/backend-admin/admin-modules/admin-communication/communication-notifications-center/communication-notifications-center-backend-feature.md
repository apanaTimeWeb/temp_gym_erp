---
feature: "communication-notifications-center"
owner_role: "admin"
domain: "admin-communication"
api_version: "v1"
route_prefix: "/api/v1/admin/notifications"
db_target: "TENANT_DB"
owned_tables:
  - "notifications"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 17
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Communication Notifications Center — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `TENANT_DB.notifications` (per-recipient inbox) and strictly 3 endpoints under `/api/v1/admin/notifications*`. Zero sibling coupling or writes to `announcements`/`campaigns`.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/notifications` | `QueryController.fetchNotifications` | Not required | `TIER_2_STANDARD_CRUD` |
| `PATCH` | `/api/v1/admin/notifications/read-all` | `CommandController.markAllRead` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` |
| `PATCH` | `/api/v1/admin/notifications/:id/read` | `CommandController.markRead` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor throws `401 NOTIFICATIONS.AUTH.UNAUTHENTICATED`. Every query and mutation enforces `recipient_user_id = actor.userId`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Queries, locks, updates, and Redis cache keys are scoped by `(gymId, actor.userId)`.

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479440000-AdminCommNotifs-CreateNotificationsTable.ts`.
- Forward additive migration: `1766481900000-AdminCommNotifs-AddSeverityAndInboxIndexes.ts` (`severity`, `CHK_notifs_severity`, `CHK_notifs_title_nn`, `IDX_notifs_gym_recipient_dt`, `IDX_notifs_gym_unread`).
- `NotificationEntity` registered at `backend/src/database/tenant-entities.registry.ts:92`.

## 6. Same-DB Read-Only Joins
Read-only `LEFT JOIN branches` scoped strictly by `gym_id` and `deleted_at IS NULL`.

## 7. Monetary Scope (Rule 109)
Non-monetary module (zero currency/payment/ledger columns).

## 8. Concurrency & Atomicity
Mutations execute inside `UnitOfWorkService`. `markRead` locks row `FOR UPDATE` scoped by `(gym_id, recipient_user_id, id)` and uses `COALESCE(read_at, now())` so initial read timestamps remain immutable.

## 9. Idempotency Contract (Rule 103)
Both PATCH routes enforce `@Idempotent()` + `IdempotencyService.executeOnce` with `X-Cache: IDEMPOTENCY_HIT` replay header. GET excludes idempotency.

## 10. Events & Transactional Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN`: `COMM.NOTIFICATION.READ` (emitted on first unread->read transition) and `COMM.NOTIFICATION.READ_ALL` (emitted when `count > 0`).

## 11. Caching & Invalidation (Rule 106)
User+tenant-scoped Redis cache (`ver:${userId}` + query filters). Version bumps strictly inside `session.onAfterCommit(...)`.

## 12. Timestamps & Soft-Delete (Rules 111, 118)
UTC `created_at` / `read_at` timestamps; soft-deleted notifications (`deleted_at IS NOT NULL`) are excluded from reads, counts, and mutations.

## 13. Security & Sanitization
Logical `recipient_user_id` (zero cross-DB FK); strict per-user isolation (`404` on another user's notification); `statement_timeout` enforced & reset; zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate `read` (boolean transform), `branchId` (optional UUID or `ALL`), `page`, and `limit` (`1..100`).

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `NOTIFICATIONS.*` codes (`400`/`401`/`404`/`500`) plus `?format=rag` Markdown projection.

## 16. Localization (EN / HI)
`notifications-center-locales/{en,hi}/admin-communication-notifications-center-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_communication/communication_notifications_center`).
2. Entity/lifecycle: 1 aggregate (`notifications`).
3. Prod `.ts` source files: `17` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminCommunicationModule`; migration `1766481900000` (#62) in `tenant-runtime-migrations.registry.ts`; 3 SLA entries; 2 events in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-077..FCR-080` (`/api/v1` prefix, `readAt`/pagination `meta` support, `n1..n4` mock UUID replacement, `branchId` UUID validation).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `6/6` tests passed), 8-state catalog, DI harness (fixed per-call `hooks` scope), repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`99` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2127` files), `locales:merge=0` (`98` EN + `98` HI), and disposable PostgreSQL proof (`TENANT_MIGRATIONS_RUN=62`, `NOTIF_COLS=11`, `NOTIF_CHECKS=["CHK_notifs_severity","CHK_notifs_title_nn"]`, `NOTIF_IDXS=["IDX_notifs_gym_recipient_dt","IDX_notifs_gym_unread","IDX_notifs_recipient_read","PK_notifications"]`, `BAD_SEV_23514=true`, `BAD_TITLE_23514=true`, `LIST_A=2`, `CROSS_USR_DENY=true`, `CROSS_GYM_DENY=true`, `READ_AT_PRESERVED=true`, `MARKED_ALL=1`, `OTHER_USR_UNREAD=true`, `OUTBOX=1`, `AUDIT=1`, `PG_VERIFY_NOTIFICATIONS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 20 implemented, wired into `AdminCommunicationModule`, and verified against disposable PostgreSQL (`62` tenant migrations).
- `2026-12-29` — Deep FE+BE Unit 11 parity audit: added `NOTIFICATIONS_LIMITS.MAX_PAGE` (`10_000`) + `@Max` on `AdminNotificationsQueryDto.page`, replaced raw HTTP status literals in `command.controller.ts`, `mock-scenarios.ts`, and `service.spec.ts` with `HttpStatus.*`, added `MAX_PAGE` validation regression test.
