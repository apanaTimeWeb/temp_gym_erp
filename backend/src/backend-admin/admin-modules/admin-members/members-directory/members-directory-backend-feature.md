---
feature: "members-directory"
owner_role: "admin"
domain: "admin-members"
api_version: "v1"
route_prefix: "/api/v1/admin/members"
access_mode: "READ_ONLY"
db_target: "TENANT_DB"
owned_tables:
  - "members"
rule_0i_verdict: "KEEP_AS_AUTONOMOUS_SUBMODULE"
prod_ts_source_files: 17
external_dependency_slots_used: 5
external_dependency_budget: 7
status: "SOURCE_COMPLETE_LOCAL_PG_VERIFIED"
last_verified_date: "2026-12-23"
---

# Members Directory — Backend Feature Contract (22 Sections)

## 1. Scope and Non-Scope
Strictly read-only administrative member directory for searching, filtering, paging, summarizing, inspecting profile drawer details, and exporting privacy-minimized 7-column CSVs. Write operations (`POST`, `PATCH`, `PUT`, `DELETE`) are **forbidden** in `backend-admin` and belong to `backend-manager`.

## 2. Endpoint Ownership Inventory (1:1)
| Method | Path | Controller Handler | Idempotency | SLA Tier |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/members/summary` | `AdminMembersDirectoryQueryController.fetchSummary` | N/A (GET) | `TIER_3_COMPLEX_SYNC` (500ms) |
| `GET` | `/api/v1/admin/members/list` | `AdminMembersDirectoryQueryController.fetchMembers` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |
| `GET` | `/api/v1/admin/members/export` | `AdminMembersDirectoryQueryController.exportMembers` | N/A (GET) | `TIER_4_ASYNC_BACKGROUND` (500ms) |
| `GET` | `/api/v1/admin/members/:id` | `AdminMembersDirectoryQueryController.fetchMemberById` | N/A (GET) | `TIER_2_STANDARD_CRUD` (200ms) |

Static routes (`summary`, `list`, `export`) are declared before `:id`.

## 3. Consumed Reference Endpoints
- `GET /api/v1/admin/branches/fetchBranches?consumer=members` — owned by `admin-gyms/gyms-branches-directory` (NOT duplicated here).

## 4. Permissions and Role Rules
- `@Roles(UserRole.ADMIN)` enforced server-side on the controller.
- Fail-closed `TenantContextService.getGymId()` — client headers/query/body never establish tenant authority.
- Missing actor context throws `401 MEMBERS_DIR.AUTH.UNAUTHENTICATED`.

## 5. Multi-Tenancy & Database Isolation
- Database target: `TENANT_DB` via `TenantDataSourceManagerService.getCurrentTenantDataSource()`.
- Every SQL query and lateral join includes `gym_id = $1::uuid` and `deleted_at IS NULL`.
- Optional `branchId` filter validates RFC UUID (`400 MEMBERS_DIR.BRANCH_ID.INVALID`) and restricts `m."branch_id" = $idx::uuid` inside caller `gym_id`.

## 6. Owned Schema & Migrations
- Base migration (unchanged): `1766478540000-AdminMembersDir-CreateMembersTable.ts`
- Additive forward migration: `1766481000000-AdminMembersDir-AddMemberProfileColumns.ts` (adds `address`, `blood_group`, `aadhaar_encrypted`, `medical_history`, `emergency_contact_name`, `emergency_contact_phone`, `photo_url`, `referral_source`, 3 CHECK constraints, and 3 scoped partial indexes).
- Single entity owner: `MemberEntity` (registered in `tenant-entities.registry.ts:74`).

## 7. Same-DB Read-Only Joins
Zero writes to sibling tables. Read-only joins only: `branches`, `member_subscriptions`, `membership_plans`, `member_blacklist_entries`, `attendance_records`, `pt_assignments`, `staff`, `tenant_settings`.

## 8. Analytics Metric Provenance (Rule 118)
All summary KPIs derive from the live operational read model (`TENANT_DB.members` + latest non-cancelled `member_subscriptions`):
- `totalMembers`: non-deleted rows in caller gym (+ optional branch).
- `activeMembers`: `status = 'ACTIVE'`.
- `expiredMembers`: `status = 'EXPIRED'`.
- `pendingMembers`: `cached_due_minor > 0 OR sub_status = 'PENDING'`.
- `expiringThisWeek`: `today <= end_date <= today + 7d` in tenant `business_timezone`.
- `expiringThisMonth`: `today <= end_date <= month_end` in tenant `business_timezone`.
- `totalOutstandingMinor` / `totalOutstanding`: `SUM(cached_due_minor)` for `primary_currency` only (never silently mixes currencies; emits `hasMixedCurrencies: boolean`).
- `newThisMonth`: `COALESCE(joined_date, created_at AT TIME ZONE tz)` within current tenant month.

## 9. Multi-Currency Monetary Contract (Rule 109)
Integer minor units (`cached_due_minor`, `totalOutstandingMinor`) paired with ISO-4217 `currency`. Backward-compatible aliases `pendingAmount` and `totalOutstanding` carry identical integer minor-unit values. Zero floating-point arithmetic.

## 10. Security, Encryption & PII Masking
- **List view:** masks `phone` (`98****3210`) and `email` (`a***@example.com`); omits `aadhaar`, `address`, `medicalHistory`, and `emergencyContact`.
- **Detail view:** returns contact fields (`phone`, `email`) for authenticated `ADMIN` drawer links (`forbidden.md` §2); decrypts `aadhaar_encrypted` via `AesEncryptionService` and masks trailing 4 digits (`••••XXXX`). Plaintext Aadhaar is never stored or emitted.
- **RAG (`?format=rag`):** strips `phone`, `email`, `aadhaar`, `address`, `medicalHistory`, and `emergencyContact` on all 4 endpoints.

## 11. CSV Export Safety & Audit Logging
- 7 non-PII, non-financial columns matching `AdminMembersCreateExportCsv.ts`: `ID, Name, Branch, Plan, Status, Join Date, Expiry Date`.
- Neutralizes spreadsheet formula injection (`/^[\u0000-\u0020\uFEFF]*[=+@-]/u` prefixed with `'`) + RFC4180 quote escaping.
- Bounded cap `MAX_EXPORT_ROWS = 5,000` (`400 MEMBERS_DIR.EXPORT.LIMIT_EXCEEDED` instead of silent truncation).
- Writes redacted `audit_logs` record (`MEMBERS.DIRECTORY.EXPORTED`) with `hasSearch` boolean — never stores raw search query strings that may contain phone/email.

## 12. Validation & Sorting
- `AdminMembersListQueryDto` / `AdminMembersFilterQueryDto` enforce `class-validator`, `class-transformer`, trimmed inputs, enum bounds (`SCREAMING_SNAKE_CASE` Rule 95), civil ISO date checks rejecting Feb-30, `from <= to`, `page` (`1..10000`), `limit` (`1..100`), and allowlisted `sortKey` (`name`, `joinDate`, `expiryDate`, `pendingAmount`, `status`) with `m."id" ASC` tie-breaker.

## 13. Caching & Resilience (Rule 106)
- `RedisCacheService` keys scoped by `admin-members-directory:{gymId}:{list|summary}:...`, TTL `60s`, stores masked projections only.
- Graceful noop when `REDIS_ENABLED=false`.
- Read repos enforce `SET statement_timeout` from `TIMEOUT_CONFIG` and always `RESET statement_timeout` + `release()` in `finally`.

## 14. Events & Background Jobs
None emitted. Strictly read-only GET endpoints; audit logging writes synchronously to `TENANT_DB.audit_logs` via `UnitOfWorkService`.

## 15. Error Handling & Envelope
Standard `ApiResponse<T>` / `ApiError` via global `ResponseInterceptor` & `GlobalExceptionFilter`. Machine-readable error codes `MEMBERS_DIR.*`. Zero raw SQL, entity, secret, or stack leaks.

## 16. Localization (EN / HI)
`directory-locales/{en,hi}/admin-members-directory-{messages,errors}.json` — 1:1 key parity verified by contract spec and `npm run locales:merge`. Stable error codes are never translated.

## 17. Rule 0I Modularity Audit (5 Gates)
1. Frontend route/tab: 1 canonical route (`/frontend_admin/admin_members/members_directory`).
2. Entity/lifecycle: 1 owned table (`TENANT_DB.members`, read-only surface in Admin).
3. Prod `.ts` source file count: `17` (inside `5–20` target; split not triggered).
4. Standalone tests: Jest unit + contract specs, 8-state fixture catalog, DI harness, disposable-DB seed.
5. DI/sibling isolation: zero sibling business module imports; `5/7` core contract slots used.
- **Verdict:** `KEEP_AS_AUTONOMOUS_SUBMODULE`.

## 18. Dependencies & Host Wiring
- Mounted via `AdminMembersModule` inside `BackendAdminModule`.
- Migration `1766481000000` registered at position #47 in `tenant-runtime-migrations.registry.ts`.
- 4 SLA entries registered in `endpoint-sla.registry.ts`.
- `MemberEntity` already registered in `tenant-entities.registry.ts:74`.

## 19. Frontend Contract Parity & FCRs
Open frontend alignment items logged in `backend/FRONTEND_CHANGE_REQUIRED.md`:
- `FCR-017`: `/api/v1` URL prefix.
- `FCR-018`: `SCREAMING_SNAKE_CASE` enum parity (`status`, `gender`, `expiryFilter`).
- `FCR-019`: pass `currency` into `AdminMembersFormatCurrency(...)` + consume `pendingAmountMinor`/`totalOutstandingMinor`/`hasMixedCurrencies`.
- `FCR-020`: UUID mock IDs + replace hardcoded blacklist badge `12` with Unit 6 API data.

## 20. Test Coverage & Verification Evidence
- Unit & contract specs: `directory-tests/unit/admin-members-directory.{service,contract}.spec.ts`.
- 8-state mock catalog: `directory-tests/fixtures/admin-members-directory-mock-scenarios.ts`.
- Standalone harness & seed: `directory-tests/harness/members-directory.{harness,seed}.ts`.
- Disposable local PostgreSQL run verifies 47-migration chain, `information_schema` columns/CHECKs/indexes, A/B tenant isolation, lateral joins, timezone boundaries, export limit/audit, and cleanup.

## 21. Known Environment Caveats
- Local Redis (`127.0.0.1:6379`) is not installed (`REDIS_ENABLED=false` noop mode); live Redis HIT/MISS network roundtrip remains host-deferred.
- Live `backend-auth` JWT HTTP roundtrip remains host-deferred.

## 22. Version History
- `2026-12-23` — Unit 5 implemented, audited, wired, and locally verified against disposable PostgreSQL (`47` tenant migrations).
