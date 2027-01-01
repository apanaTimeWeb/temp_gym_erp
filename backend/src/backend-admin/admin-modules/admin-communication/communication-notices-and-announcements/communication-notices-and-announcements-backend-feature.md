---
feature: "communication-notices-and-announcements"
owner_role: "admin"
domain: "admin-communication"
api_version: "v1"
route_prefix: "/api/v1/admin/announcements"
db_target: "TENANT_DB"
owned_tables:
  - "announcements"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 19
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# Communication Notices & Announcements — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Owns `TENANT_DB.announcements` and strictly 6 endpoints under `/api/v1/admin/announcements*`. Cross-gym `MANAGERS` audience is strictly prohibited. Zero sibling coupling or writes to `notifications`/`campaigns`.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/announcements` | `QueryController.fetchAnnouncements` | Not required | `TIER_2_STANDARD_CRUD` |
| `GET` | `/api/v1/admin/announcements/kpis` | `QueryController.fetchKpis` | Not required | `TIER_2_STANDARD_CRUD` |
| `POST` | `/api/v1/admin/announcements` | `CommandController.create` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` |
| `PATCH` | `/api/v1/admin/announcements/:id` | `CommandController.update` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` |
| `DELETE` | `/api/v1/admin/announcements/:id` | `CommandController.remove` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` |
| `PATCH` | `/api/v1/admin/announcements/:id/pin` | `CommandController.togglePin` | `Idempotency-Key` UUIDv4 | `TIER_2_STANDARD_CRUD` |

## 3. Permissions and Role Rules
`@Roles(UserRole.ADMIN)` on both controllers; missing actor throws `401 ANNOUNCEMENTS.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Database Isolation
`gymId` comes strictly from verified `TenantContextService.getGymId()`. Target branch UUIDs (`gymIds`) are verified active inside caller `gym_id` (`404 ANNOUNCEMENTS.BRANCH.NOT_FOUND` on foreign/deleted branch). Query `gymId` alias only filters `target_branch_ids` inside JWT `gym_id`.

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766479380000-AdminCommNotices-CreateAnnouncementsTable.ts`.
- Forward additive migration: `1766481840000-AdminCommNotices-AddAnnouncementMetadataAndTargeting.ts` (`priority`, `status`, `audience text[]`, `target_branch_ids uuid[]`, `expires_at`, `is_pinned`, `view_count`, `acknowledged_count`, `created_by_user_id`, `created_by_name`, 5 CHECK constraints incl. `MANAGERS` ban, 2 B-tree + 1 GIN index).
- `AnnouncementEntity` registered at `backend/src/database/tenant-entities.registry.ts:91`.

## 6. Same-DB Read-Only Joins
Read-only lookups against `branches` strictly scoped by `gym_id` and `deleted_at IS NULL`.

## 7. Monetary Scope (Rule 109)
Non-monetary module (zero currency/payment/ledger columns).

## 8. Concurrency & Atomicity
Mutations execute inside `UnitOfWorkService`. `update`, `remove`, and `togglePin` acquire row-level `FOR UPDATE` locks scoped by `(gym_id, id, deleted_at IS NULL)` before updating and emitting `events_outbox` + `audit_logs`.

## 9. Idempotency Contract (Rule 103)
All 4 mutating routes enforce `@Idempotent()` + `IdempotencyService.executeOnce` with `X-Cache: IDEMPOTENCY_HIT` replay header. GET routes exclude idempotency.

## 10. Events & Transactional Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN`: `COMM.ANNOUNCEMENT.CREATED`, `COMM.ANNOUNCEMENT.UPDATED`, `COMM.ANNOUNCEMENT.DELETED`, `COMM.ANNOUNCEMENT.PIN_TOGGLED`.

## 11. Caching & Invalidation (Rule 106)
Tenant-scoped Redis cache keys include `ver`, filters, and pagination. `ver` bumps strictly inside `session.onAfterCommit(...)`.

## 12. Lifecycle & Timezone Semantics (Rule 118)
UTC `published_at` / `expires_at` timestamps; `expires_at >= published_at` enforced in domain and DB CHECK. Status derives deterministically (`DRAFT | SCHEDULED | EXPIRED | ACTIVE`).

## 13. Security & Sanitization
`sanitizePlainText` strips HTML/XSS from `title` & `body`; `escapeLikePattern` protects `ILIKE` search; logical `created_by_user_id` (zero cross-DB FK); `statement_timeout` enforced & reset; zero raw SQL leaks.

## 14. Validation
`class-validator` + `class-transformer` validate query pagination/filters and write body DTOs; uppercase transforms ensure safe transition from lowercase FE enums.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` with stable `ANNOUNCEMENTS.*` codes (`400`/`401`/`404`/`500`) plus `?format=rag` Markdown list projection.

## 16. Localization (EN / HI)
`notices-and-announcements-locales/{en,hi}/admin-communication-notices-and-announcements-{messages,errors}.json` — 1:1 parity verified by contract spec and `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_communication/communication_notices_and_announcements`).
2. Entity/lifecycle: 1 aggregate (`announcements`).
3. Prod `.ts` source files: `19` (within `5–20` target; Rule 7 split into `read` & `write` repos).
4. Standalone tests: 2 Jest specs, 8-state catalog, DI harness, repeat-safe seed helper.
5. DI/sibling isolation: zero sibling imports; `5/7` core slots.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Created `AdminCommunicationModule` aggregator and mounted it in `BackendAdminModule`; migration `1766481840000` (#61) in `tenant-runtime-migrations.registry.ts`; 6 SLA entries; 4 events in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-073..FCR-076` (`/api/v1` prefix, `SCREAMING_SNAKE_CASE` enums, rename query `gymId -> branchId` + real `draft`/`acknowledgedCount` fields, replace mock `ann1`/`g1` IDs with RFC UUIDs).

## 20. Test Coverage & Verification Evidence
Unit + contract specs (`2/2` suites, `7/7` tests passed), 8-state catalog, DI harness, repeat-safe seed, `type-check=0`, scoped `eslint=0`, `build=0`, `test:sql-parity=0` (`98` migrations / `101` entity files / `97` tables), `test:encoding=0` (`2097` files), `locales:merge=0` (`96` EN + `96` HI), and disposable PostgreSQL proof (`TENANT_MIGRATIONS_RUN=61`, `ANN_COLS=19`, `ANN_CHECKS=["CHK_announcements_audience","CHK_announcements_counts_nn","CHK_announcements_dates","CHK_announcements_priority","CHK_announcements_status"]`, `ANN_IDXS=["IDX_announcements_gym_list","IDX_announcements_gym_st_pri","IDX_announcements_target_br","PK_announcements"]`, `BAD_AUD_23514=true`, `BAD_PRI_23514=true`, `BAD_DT_23514=true`, `BR_FOUND=1`, `TOTAL_A=2`, `ESC_SEARCH=1`, `KPI_TOTAL=2`, `KPI_VIEWS=15`, `KPI_PINNED=2`, `OUTBOX=1`, `AUDIT=1`, `PG_VERIFY_ANNOUNCEMENTS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`). Zero Selenium / backend E2E / HTTP API testing per user rule.

## 21. Known Environment Caveats
Local Redis (`6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip host-deferred.

## 22. Version History
- `2026-12-24` — Unit 19 implemented, `AdminCommunicationModule` wired into `BackendAdminModule`, and verified against disposable PostgreSQL (`61` tenant migrations).
- `2026-12-29` — Deep FE+BE Unit 10 parity audit: added `ANNOUNCEMENTS_LIMITS.MAX_PAGE` (`10_000`) + `@Max` on `AdminAnnouncementsQueryDto.page`, explicit `deletedAt: IsNull()` predicates in `AdminCommNoticesWriteRepository.updateAnnouncement` & `setPinned`, replaced raw numeric HTTP statuses in mock scenarios & unit spec with `HttpStatus.*`, added `MAX_PAGE` validation regression test.
