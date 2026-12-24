---
feature: "members-blacklist-management"
owner_role: "admin"
domain: "admin-members"
api_version: "v1"
route_prefix: "/api/v1/admin/blacklist"
db_target: "TENANT_DB"
owned_tables:
  - "member_blacklist_entries"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 19
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-23"
---

# Members Blacklist Management — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Manages gym-wide (`GLOBAL`) and branch-specific (`SPECIFIC`) member blacklist entries, KPIs, lifecycle toggling, propagation, and soft-deletion. Never mutates sibling `TENANT_DB.members` rows directly; emits durable outbox events for downstream consumers.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/blacklist/kpis` | `QueryController.fetchKpis` | N/A (GET) | `TIER_3_COMPLEX_SYNC` (500ms) |
| `GET` | `/api/v1/admin/blacklist` | `QueryController.fetchBlacklist` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `POST` | `/api/v1/admin/blacklist` | `CommandController.addToBlacklist` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `DELETE` | `/api/v1/admin/blacklist/:id/remove` | `CommandController.removeFromBlacklist` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `PATCH` | `/api/v1/admin/blacklist/:id/propagate` | `CommandController.propagateToAllBranches` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |
| `PATCH` | `/api/v1/admin/blacklist/:id` | `CommandController.toggleBlacklist` | UUIDv4 Key | `TIER_2_STANDARD_CRUD` (200ms) |

## 3. Permissions and Role Rules
- `@Roles(UserRole.ADMIN)` enforced server-side on both controllers.
- Missing actor context throws `401 BLACKLIST.AUTH.UNAUTHENTICATED`.

## 4. Multi-Tenancy & Tenant Key Isolation
- `gymId` comes exclusively from verified `TenantContextService.getGymId()`.
- Legacy FE `gymId` query param on `GET /api/v1/admin/blacklist` is treated strictly as a branch UUID filter inside caller `gymId` (never overrides tenant).

## 5. Owned Schema & Migrations
- Base migration (unchanged): `1766478600000-AdminMembersBlacklist-CreateBlacklistTable.ts`.
- Forward additive migration: `1766481060000-AdminMembersBlacklist-AddScopeAndHistoryColumns.ts` (adds `mem_blacklist_scope_enum`, `scope`, `assigned_branch_ids`, `blacklisted_by_label`, `is_active`, `history`, 4 CHECKs, `UQ_mem_blacklist_mem_active`, `IDX_mem_blacklist_gym_scope`, `IDX_mem_blacklist_branches_gin`).
- Entity `MemberBlacklistEntryEntity` registered in `tenant-entities.registry.ts:75`.

## 6. Same-DB Read-Only Joins
Read-only joins only: `members` (authoritative name/code/phone/email), `branches` (branch names/ownership verification), `tenant_settings` (`business_timezone`). Zero sibling table writes.

## 7. Scope & Duplicate-Ban Invariants
- `GLOBAL` requires `assignedGyms = ['all']`.
- `SPECIFIC` requires 1–50 valid branch UUIDs belonging to caller `gymId` and forbids `'all'`.
- Partial unique index `UQ_mem_blacklist_mem_active` prevents concurrent active duplicates (`23505` -> `409 BLACKLIST.ENTRY.ALREADY_EXISTS`).
- `CHK_mem_blacklist_active_sync` enforces `(is_active = true AND lifted_at IS NULL) OR (is_active = false AND lifted_at IS NOT NULL)`.

## 8. Concurrency & Atomicity (UnitOfWork)
All mutations acquire `FOR UPDATE` pessimistic locks (`lockActiveById`) inside `UnitOfWorkService.execute()`, updating row + append-only `history` + redacted `audit_logs` + `events_outbox` atomically.

## 9. Idempotency Contract (Rule 103)
All 4 mutations enforce UUIDv4 `Idempotency-Key` via `IdempotencyService.executeOnce()` backed by `TENANT_DB.idempotency_keys` (payload mismatch `409`, exact replay sets `X-Cache: IDEMPOTENCY_HIT`). GET endpoints never require keys.

## 10. Events & Outbox (Rule 50)
Registered in `EVENT_REGISTRY.ADMIN` and emitted transactionally (zero PII in payload):
- `MEMBERS.BLACKLIST.ADDED`
- `MEMBERS.BLACKLIST.REMOVED`
- `MEMBERS.BLACKLIST.TOGGLED`
- `MEMBERS.BLACKLIST.PROPAGATED`

## 11. Caching & Invalidation (Rule 106)
- Tenant-scoped version-stamp key `cache:admin-members-blacklist:{gymId}:ver` + `kpis` key, TTL `60s`.
- Raw search strings are SHA-256 hashed (`searchHash`) in cache keys.
- Invalidation executes strictly inside `session.onAfterCommit(...)` (`delMany([kpiKey])` + rotating `ver`).

## 12. Analytics Metric Provenance (Rule 118)
All 4 KPI counters (`totalBlacklisted`, `globalBans`, `gymSpecificBans`, `addedThisMonth`) query live `TENANT_DB.member_blacklist_entries` (`deleted_at IS NULL`) with `addedThisMonth` bounded in tenant `business_timezone`.

## 13. Security & PII Masking
- Client-supplied `memberName`/`memberPhone`/`memberEmail` on `POST` are ignored authoritatively; values come from `TENANT_DB.members`.
- List responses mask `memberPhone` (`XX****XXXX`) and `memberEmail` (`x***@domain`).
- `?format=rag` strips phone and email completely.

## 14. Validation & Sorting
`class-validator` + `class-transformer` validate `page` (`1..10000`), `limit` (`1..100`), `scope`, `isActive`, `reason` (`10..300`), UUIDs, and allowlisted `sortKey` with `mb."id" ASC` tie-breaker.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` via `GlobalExceptionFilter` & `ResponseInterceptor`. Machine-readable `BLACKLIST.*` error codes; zero raw SQL/exception leaks.

## 16. Localization (EN / HI)
`blacklist-management-locales/{en,hi}/admin-members-blacklist-management-{messages,errors}.json` — 1:1 key parity verified by contract spec & `locales:merge`.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route: 1 canonical route (`/frontend_admin/admin_members/members_blacklist_management`); tabs are in-page view switches (FE §17 `PASS_COHESIVE_WORKFLOW_EXCEPTION`).
2. Entity/lifecycle: 1 owned table (`TENANT_DB.member_blacklist_entries`).
3. Prod `.ts` source files: `19` (within `5–20` target).
4. Standalone tests: 2 Jest specs, 8-state fixture catalog, DI harness, disposable-DB seed.
5. DI/sibling isolation: zero sibling business module imports; `5/7` core slots used.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
Mounted in `AdminMembersModule`; migration `1766481060000` (#48) registered in `tenant-runtime-migrations.registry.ts`; 6 SLA entries in `endpoint-sla.registry.ts`; 4 events in `event-registry.constants.ts`.

## 19. Frontend Contract Parity & FCRs
Logged `FCR-021..FCR-024` in `backend/FRONTEND_CHANGE_REQUIRED.md` (`/api/v1` prefix, `GLOBAL/SPECIFIC` enum casing, rename `gymId` query param -> `branchId`, UUID fixtures).

## 20. Test Coverage & Verification Evidence
Unit + contract specs, 8-state catalog, standalone harness, repeat-safe seed, and disposable PostgreSQL verification (48 migrations, CHECKs, `23505` dup active ban, toggle/propagate/remove, outbox/audit, PG idempotency replay/`409`).

## 21. Known Environment Caveats
Local Redis (`127.0.0.1:6379`) is absent (`REDIS_ENABLED=false` noop); live `backend-auth` JWT HTTP roundtrip remains host-deferred.

## 22. Version History
- `2026-12-23` — Unit 6 implemented, wired, and verified against disposable PostgreSQL (`48` tenant migrations).
