---
feature: "admin-gyms-branches-directory"
owner_role: "admin"
module_version: "1.0.0"
api_contract_source: "gyms-branches-directory-backend-contract.md"
last_verified_date: "2026-12-29"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Admin Gyms Branches Directory — Backend Feature Map

## 1. Scope and Non-Scope
The `gyms-branches-directory` autonomous sub-module gives Gym Admins a strictly read-only operational directory of all gym branches belonging to their authenticated tenant (`gymId`), including date-windowed net revenue, approved expenses, active member/staff counts, real-time floor occupancy, and per-branch detail drawer breakdowns (settled revenue items, approved expenses, assigned staff with shifts, and member roster with active plan names).
- **In-Scope**:
  - Owns the authoritative TypeORM schema and additive migrations for `TENANT_DB.branches` (single table owner per `Rule 39A`).
  - Exposes `GET /api/v1/admin/branches/fetchBranches` for branch analytics cards and the authenticated shell branch selector.
  - Exposes `GET /api/v1/admin/branches/:branchId` with bounded detail drawer breakdowns (`revenueItems`, `expenseItems`, `staffList`, `studentList`).
  - Supports `weekly`, `monthly`, `yearly`, and validated `custom` (`YYYY-MM-DD`) reporting windows in each branch's IANA timezone, plus optional `search`/`status` filters and `?format=rag` markdown projections.
- **Non-Scope / Delegated**:
  - Branch creation, updates, and deletion are explicitly forbidden in this Admin read-only surface (`admin_gyms_branches_directory_forbidden.md` §1).
  - Authentication JWT issuance/verification (`JwtAuthGuard`), role checks (`RolesGuard`), tenant database pool routing (`TenantDataSourceManagerService`), rate limiting (`RedisRateLimitGuard`), and envelope wrapping (`ResponseInterceptor`) are host core responsibilities.
  - Financial mutations (`payments`, `payment_refunds`, `expenses`), staff roster writes (`staff`, `branch_staff`), member records (`members`), and attendance check-ins (`attendance_records`) are owned by their respective domain modules and queried strictly read-only here.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `branches-directory-controllers/admin-gyms-branches-directory-query.controller.ts` | Query Controller | Read-only REST endpoints (`GET fetchBranches`, `GET :branchId`), RBAC, Swagger, RAG metadata |
| `branches-directory-services/admin-gyms-branches-directory-query.service.ts` | Domain Service | Guard-clause UUID/date-window validation, orchestration of read + breakdown repos, DTO mapping |
| `branches-directory-services/admin-gyms-branches-directory-window.utils.ts` | Window Utility | Pure IANA timezone window resolver (`weekly`/`monthly`/`yearly`/`custom`) |
| `branches-directory-repositories/branch.entity.ts` | ORM Entity | Authoritative `TENANT_DB.branches` TypeORM entity (`BaseTenantEntity`) |
| `branches-directory-repositories/admin-gyms-branches-directory-read.repository.ts` | Read Repository | `GYM_SCOPED` `LATERAL` summary SQL with `SET LOCAL statement_timeout = 30000` |
| `branches-directory-repositories/admin-gyms-branches-directory-breakdown.repository.ts` | Breakdown Repository | Branch-scoped queries for revenue, expense, staff, and member drawer rows |
| `branches-directory-dto/admin-gyms-branches-directory-query.dto.ts` | Query DTO | `class-validator` rules for `range`, `startDate`, `endDate`, `search`, `status`, `format` |
| `branches-directory-dto/admin-gyms-branches-directory-response.dto.ts` | Response DTO | OpenAPI-annotated Branch summary/detail response contract |
| `branches-directory-dto/admin-gyms-branches-directory-breakdown-response.dto.ts` | Response DTO | OpenAPI-annotated revenue, expense, staff, and member drawer row DTOs |
| `branches-directory-mappers/admin-gyms-branches-directory.mapper.ts` | Mapper | Raw row -> pure domain -> DTO translation with list-view PII masking |
| `branches-directory-mappers/admin-gyms-branches-directory-breakdown.mapper.ts` | Mapper | Breakdown row -> domain/DTO helpers (`parseBranchMinorUnits`, status normalizers) |
| `branches-directory-mappers/admin-gyms-branches-directory-rag.mapper.ts` | RAG Mapper | Standalone `?format=rag` markdown formatter with mandatory PII masking |
| `branches-directory-domain/admin-gyms-branches-directory.domain.ts` | Domain Model | Framework-free pure domain models (zero ORM imports) |
| `branches-directory-constants/admin-gyms-branches-directory.constants.ts` | Constants | `BranchStatus`, `BranchTimeRange`, error codes, i18n keys, limits, SQL allowlist |
| `branches-directory-constants/admin-gyms-branches-directory-sql.constants.ts` | SQL Constants | Fan-out-free parameterized `LATERAL` summary SQL fragment (`Rule 92` & `Rule 118`) |
| `branches-directory-types/admin-gyms-branches-directory.types.ts` | Types | Raw SQL projection interfaces and filter types |
| `branches-directory-exceptions/admin-gyms-branches-directory.exceptions.ts` | Exceptions | Typed `HttpException` subclasses using `HttpStatus` enum and `DOMAIN.ENTITY.REASON` |
| `branches-directory-migrations/1766478300000-AdminGymsBranches-CreateBranchesTable.ts` | Migration | Initial reversible `ADDITIVE` table creation for `TENANT_DB.branches` |
| `branches-directory-migrations/1766480820000-AdminGymsBranches-AddBranchDirectoryColumns.ts` | Migration | Additive reversible migration for `gst_number`, `opening_time`, `closing_time`, `max_capacity`, checks, and index |
| `branches-directory-locales/{en,hi}/` | Locales | Co-located English and Hindi error/message JSON bundles (`Rule 107`) |
| `branches-directory-tests/{unit,fixtures,harness}/` | Tests | Unit/contract specs, 8-state mock catalog, standalone harness, deterministic seed |
| `contracts/{core-contracts.stub.ts,required-core-contracts.json}` | Portability | Ambient host stubs and dependency manifest (6 / 7 budget) |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `admin-gyms-branches-directory-query.controller.ts` | `GET` | `/api/v1/admin/branches/fetchBranches` | Lists gym branches with P&L aggregates, headcounts, occupancy, optional filters, and `?format=rag` | `200, 400, 401, 403, 429, 500` | `JwtAuthGuard`, `RolesGuard(ADMIN)`, `RedisRateLimitGuard` |
| `admin-gyms-branches-directory-query.controller.ts` | `GET` | `/api/v1/admin/branches/:branchId` | Returns one branch aggregate plus drawer breakdowns and `?format=rag` | `200, 400, 401, 403, 404, 429, 500` | `JwtAuthGuard`, `RolesGuard(ADMIN)`, `RedisRateLimitGuard` |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Method | Query DTO | Validated Parameters |
|---|---|---|---|
| `GET /api/v1/admin/branches/fetchBranches` | `GET` | `AdminGymsBranchesDirectoryQueryDto` | `range` (`weekly\|monthly\|yearly\|custom`, default `monthly`), `startDate` (`YYYY-MM-DD`), `endDate` (`YYYY-MM-DD`), `search` (`max 120`), `status` (`ALL\|ACTIVE\|INACTIVE`), `format` (`json\|rag`) |
| `GET /api/v1/admin/branches/:branchId` | `GET` | `AdminGymsBranchesDirectoryQueryDto` | Path `branchId` (UUID), plus same query DTO (`range`, `startDate`, `endDate`, `format`) |

### Response Shapes
| Endpoint | Envelope | Data Fields |
|---|---|---|
| `GET /api/v1/admin/branches/fetchBranches` | `ApiSuccess<AdminGymsBranchesDirectoryResponseDto[]>` | `id, name, branchCode, gstNumber?, address?, location, contactPhone? (masked), contactEmail? (masked), openingTime?, closingTime?, maxCapacity?, currentOccupancy, currency, status (ACTIVE\|INACTIVE), revenue (minor), expenses (minor), studentsCount, staffCount` (no `meta`, bounded list per `Rule 17` / `Rule 94`) |
| `GET /api/v1/admin/branches/:branchId` | `ApiSuccess<AdminGymsBranchesDirectoryResponseDto>` | Same fields (unmasked `contactPhone`/`contactEmail` for authorized detail view) plus `revenueItems[]`, `expenseItems[]`, `staffList[]`, `studentList[]` |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- **Branch Card Metrics**: `id`, `name`, `location`, `status`, `revenue` (minor units), `expenses` (minor units), `currency` (`ISO-4217`), `studentsCount`, `staffCount`, `currentOccupancy`, `maxCapacity`, `branchCode`, `gstNumber`, `address`, `openingTime`, `closingTime`, `contactPhone`, `contactEmail`.
- **Detail Drawer Views**: `revenueItems[]` (`id, label, amount, currency, method, date`), `expenseItems[]` (`id, label, amount, currency, category, date`), `staffList[]` (`id, name, role, shift, status`), `studentList[]` (`id, name, plan, status, joinDate`).
- **Header Selector**: Reuses `GET /api/v1/admin/branches/fetchBranches` (`id`, `name`).
- **Filter Inputs**: `range`, `startDate`, `endDate`, optional `search`, optional `status`.

## 6. Query & Mutation Flow / Key Sequences
1. Request enters `JwtAuthGuard` + `RolesGuard(UserRole.ADMIN)` + `RedisRateLimitGuard(AUTHENTICATED_READ)`.
2. `ValidationPipe` validates `AdminGymsBranchesDirectoryQueryDto` (`whitelist: true, forbidNonWhitelisted: true`).
3. `AdminGymsBranchesDirectoryQueryController` verifies `@CurrentUser()` actor exists and delegates to `QueryService`.
4. `QueryService` validates `branchId` UUID (on detail) and resolves tenant-TZ window via `resolveBranchDateWindow()`.
5. `ReadRepository` pulls `gymId` from `TenantContextService` (AsyncLocalStorage JWT) and acquires tenant pool from `TenantDataSourceManagerService`, executing fan-out-free `LATERAL` queries with `SET LOCAL statement_timeout = 30000`.
6. On detail, `BreakdownRepository` fetches `revenueItems`, `expenseItems`, `staffList`, and `studentList` in parallel via `Promise.all` scoped by `gym_id` + `branch_id`.
7. `Mapper` translates raw rows into pure domain objects then into ResponseDTOs (masking contact PII in list view).
8. `ResponseInterceptor` wraps JSON in `ApiSuccess<T>` with `requestId`, or invokes the local RAG mapper when `?format=rag`.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Endpoint | Required Roles | Tenant Scoping Filter |
|---|---|---|
| `GET /api/v1/admin/branches/fetchBranches` | `UserRole.ADMIN` | Layer 1 tenant `DataSource` + Layer 2 `b."gym_id" = $1 AND b."deleted_at" IS NULL` |
| `GET /api/v1/admin/branches/:branchId` | `UserRole.ADMIN` | Layer 1 tenant `DataSource` + Layer 2 `b."gym_id" = $1 AND b."id" = $4 AND b."deleted_at" IS NULL` (cross-tenant returns `404`) |

## 8. Data and State Architecture
- **Owned Table**: `TENANT_DB.branches` (`GYM_SCOPED`, `BaseTenantEntity`).
- **Constraints (`<= 63 bytes`)**: `PK_branches`, `UQ_branches_gym_code_active` (partial unique `gym_id, code WHERE deleted_at IS NULL`), `CHK_branches_max_cap_nn`, `CHK_branches_open_time_fmt`, `CHK_branches_close_time_fmt`, `IDX_branches_gym_active`.
- **Same-DB Read-Only Joins**: `payments`, `payment_refunds`, `expenses`, `members`, `member_subscriptions`, `membership_plans`, `branch_staff`, `staff`, `trainer_shifts`, `attendance_records`.
- **Soft-Delete Policy**: `deleted_at IS NULL` enforced on `branches` and every joined table (`Rule 29`).
- **Metric Provenance (`Rule 118`)**: Net `revenue` = `SUM(payments.amount_minor + payments.fee_minor)` (`PAID|COMPLETED|SETTLED`) minus `SUM(payment_refunds.amount_minor)` (`PROCESSED|DISBURSED`), matching `branch.currency`. `expenses` = `SUM(expenses.amount_minor)` (`APPROVED` strictly). `currentOccupancy` = today's `attendance_records` (`MEMBER`, `PRESENT|LATE`, `check_out_at IS NULL`) in `branch.timezone`.

## 9. Repository Layer & Query Methods
- Split by concern into `ReadRepository` (`findAll`, `findById`, `findByIdOrThrow`) and `BreakdownRepository` (`findRevenueItems`, `findExpenseItems`, `findStaffList`, `findStudentList`).
- Zero N+1 queries (`LATERAL` subqueries keep branch cards to a single SQL round-trip; detail runs 4 bounded parallel queries).
- Explicit PostgreSQL enum casts (`::public."payments_status_enum"`, etc.) and strict allowlist sort column (`BRANCH_ALLOWED_SORT_COLUMNS`).

## 10. Caching Strategy & Redis Key Registry
- Infrastructure rate limiting uses `RATE_LIMIT_TIERS.AUTHENTICATED_READ` via host `RedisRateLimitGuard`.
- Business `GET` read-through response caching is intentionally **not** enabled for this initial version (real-time occupancy stays live; `X-Cache` is not set to `HIT`). When heavy multi-branch reporting warrants caching, key pattern will be `admin:gyms:branches-directory:{gymId}:{range}:{startDate}:{endDate}` with post-commit invalidation owned by mutation sub-modules (`Rule 106`).

## 11. Event Emitter & Consumer Registry
- **Emitted Events**: None (strictly read-only sub-module).
- **Consumed Events**: None.

## 12. Background Jobs & Distributed Queue Tasks
- None. Both endpoints execute synchronously within `EndpointSlaTier.TIER_3_COMPLEX_SYNC` (`500ms` budget, `SET LOCAL statement_timeout = 30000`).

## 13. Concurrency, Locks & Idempotency Rules
- Strictly read-only (`GET`); idempotency keys are not required (`Rule 103`: GET endpoints never require `Idempotency-Key`).
- No write locks needed because zero mutations exist in this sub-module.

## 14. Error & Exception Registry
| Exception Class | Domain Error Code | HTTP Status | i18n Key |
|---|---|---|---|
| `AdminGymsBranchesDirectoryUnauthenticatedException` | `GYMS.BRANCH.UNAUTHENTICATED` | `HttpStatus.UNAUTHORIZED` | `errors.gyms_branches_directory.unauthenticated` |
| `AdminGymsBranchesDirectoryNotFoundException` | `GYMS.BRANCH.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.gyms_branches_directory.notFound` |
| `AdminGymsBranchesDirectoryInvalidBranchIdException` | `GYMS.BRANCH.INVALID_ID` | `HttpStatus.BAD_REQUEST` | `errors.gyms_branches_directory.invalidId` |
| `AdminGymsBranchesDirectoryInvalidDateRangeException` | `GYMS.BRANCH.INVALID_DATE_RANGE` | `HttpStatus.BAD_REQUEST` | `errors.gyms_branches_directory.invalidDateRange` |
| `AdminGymsBranchesDirectoryQueryFailedException` | `GYMS.BRANCH.QUERY_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.gyms_branches_directory.queryFailed` |

## 15. Security, PII & Audit Logging Requirements
- List view masks `contactPhone` (`***XX`) and `contactEmail` (`a***@domain`) per `Rule 43`; detail view reveals full authorized branch contact fields.
- `?format=rag` markdown mapper masks `contactPhone` and `contactEmail` unconditionally (`Rule 117`).
- Errors log only structured context messages without dumping raw rows, headers, or credentials (`Rule 14`).
- No mutation audit log entries are emitted because this sub-module performs zero writes (`Rule 30`).

## 16. Approved External & Infrastructure Dependencies
- Core/Infra slots (`6 / 7` budget): `ApiResponse`, `TenantContext`, `TenantDataSourceManagerService`, `PinoLogger`, `AuthGuard`, `RateLimitGuard`.
- Sibling sub-module TypeScript imports: **NONE** (`Zero` cross-submodule imports).
- External third-party HTTP adapters: **NONE**.

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` source file declares `// RESPONSIBILITY:` and `// FLOW:` headers (`Rules 76 & 79`) and JSDoc blocks (`Rules 80 & 115`).
- Zero `ARCHITECTURE-EXCEPTION` overrides required — every file sits within its `Rule 75` line ceiling.

## 18. ADR & Known Contract Gaps
- **ADR-001 (No speculative write routes)**: Admin is read-only per frontend `_forbidden.md`; write endpoints belong to branch-management ownership.
- **ADR-002 (Canonical SCREAMING_SNAKE_CASE enums)**: Per owner decision, API emits `ACTIVE`/`INACTIVE`/`ON_LEAVE`/`FROZEN`/`EXPIRED`; frontend schema alignment tracked in `FCR-002`.
- **ADR-003 (Canonical `/api/v1` prefix)**: Frontend `url_config.ts` omits `/api/v1`; tracked in `FCR-001`.
- **ADR-004 (ISO-4217 currency included)**: Backend returns `currency` per branch and sums same-currency rows only; frontend hardcoded `'INR'` and `Minor` naming tracked in `FCR-003`.
- **Known Contract Gap (`CONTRACT_MISSING`)**: `equipmentCount` (optional in frontend `branchSchema`) is omitted because no `equipment` inventory table exists in `TENANT_DB`. Never fabricated as `0`.

## 19. Rule Compliance Checklist
- [x] `Rule 0A.2` / `0H` / `0I`: Autonomous sub-module at depth 1; zero root business code; zero sibling imports.
- [x] `Rule 0G` / `39`: Dual-layer multi-tenancy (`TenantDataSourceManagerService` + `gym_id` from JWT).
- [x] `Rule 7` / `34` / `92`: Concern-split read/breakdown repos, `LATERAL` N+1 prevention, parameterized SQL + explicit enum casts + sort allowlist.
- [x] `Rule 9`: `HttpStatus` enum everywhere (including pytest `HTTPStatus`).
- [x] `Rule 10` / `84` / `88`: `@/` absolute imports, zero barrel files, strict ESLint import order.
- [x] `Rule 11` / `27` / `101`: Co-located Jest specs + `backend-e2e` pytest + `backend-selenium` suite with realistic minor-unit assertions.
- [x] `Rule 12` / `59` / `116`: Swagger/OpenAPI annotations + `ENDPOINT_SLA_REGISTRY` entries.
- [x] `Rule 17` / `26` / `28` / `82` / `82A` / `94`: Versioned `/api/v1`, canonical `ApiSuccess<T>` envelope, optional server-side `search`/`status`, complete UI fields (except documented `equipmentCount` gap).
- [x] `Rule 19` / `78` / `115`: Complete 22-section doc trio, `AI_REPAIR_SCOPE.md`, `contracts/`, column comments, JSDoc.
- [x] `Rule 24` / `24A` / `39A` / `39B` / `100`: Additive reversible migration registered in `tenant-runtime-migrations.registry.ts`, `<= 63-byte` constraints, zero cross-DB FKs.
- [x] `Rule 29` / `35` / `43` / `105`: Soft-delete `deleted_at IS NULL`, list & RAG PII masking.
- [x] `Rule 48` / `62` / `75` / `76` / `79` / `80` / `85`–`89`: Query-only CQRS-lite controller, explicit return types, ceilings met, `RESPONSIBILITY`/`FLOW`, mapper separation.
- [x] `Rule 71` / `109` / `118` / `124`: Branch IANA TZ window math, minor-unit integer money + ISO-4217 `currency`, canonical P&L formula (net of finalized refunds; `APPROVED` expenses only).
- [x] `Rule 95` / `97` / `107` / `117`: `SCREAMING_SNAKE_CASE` enums, `TIMEOUT_CONFIG.DB_QUERY_REPORT_MS`, `en`+`hi` co-located locales, local `?format=rag` mapper.

## 20. Standalone Run, Mock & Test Harness
1. **Harness**: `branches-directory-tests/harness/gyms-branches-directory.harness.ts` exports `createGymsBranchesDirectoryTestModule()` using stubbed `TenantContextService` and `TenantDataSourceManagerService` only.
2. **Seed Descriptor**: `branches-directory-tests/harness/gyms-branches-directory.seed.ts` exports deterministic idempotent branch fixture descriptors (realistic minor units: `18500000` paise).
3. **8-State Mock Catalog**: `branches-directory-tests/fixtures/admin-gyms-branches-directory-mock-scenarios.ts` implements `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`.
4. **Execution Command**:
   ```bash
   npm test -- src/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/
   ```

## 21. Module Portability & Host Integration Guide
1. Copy `gyms-branches-directory/` into `src/backend-admin/admin-modules/admin-gyms/`.
2. Import & export `GymsBranchesDirectoryModule` in `admin-gyms.module.ts`, and import `AdminGymsModule` inside `backend-admin.module.ts` (mounted in `AppModule`).
3. Ensure `TENANT_HOST_ENTITIES` includes `BranchEntity` and `TENANT_RUNTIME_MIGRATIONS` includes `1766478300000` and `1766480820000`.
4. Verify `contracts/core-contracts.stub.ts` matches host `src/core/*` and `src/infrastructure/*` signatures; run `npm run db:migrate` against a tenant DB before serving traffic.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Source Portability)
- [x] 1. Autonomous `{submodule}-{artifact}/` layout; zero root business code in `admin-gyms/`.
- [x] 2. Zero cross-submodule imports.
- [x] 3. Standalone test harness and deterministic seed descriptor present.
- [x] 4. Local `class-validator` DTOs (zero shared business DTOs).
- [x] 5. Concern-split repositories with tenant filtering and zero leaked ORM entities.
- [x] 6. Documentation Trio (22 sections) + `AI_REPAIR_SCOPE.md` present.
- [x] 7. Complete UI contract mapped (`FCR-001`..`FCR-003` + `equipmentCount` gap documented).
- [x] 8. Ambient `contracts/core-contracts.stub.ts` + `required-core-contracts.json` (`6 / 7` budget).
- [x] 9. 8-state mock scenario catalog implemented.
- [x] 10. Isolated compilation, lint, parity, and Jest unit/contract tests verified cleanly (`backend-e2e` / `backend-selenium` runtime execution tracked separately as `DEFERRED_TO_HOST_RUNTIME`).

| Version | Date | Author | Changes |
|---|---|---|---|
| `1.0.0` | `2026-12-23` | AI Architect | Complete read-only implementation, additive migration, 22-section doc trio, harness, Jest specs, and E2E/Selenium suites |
| `1.0.1` | `2026-12-29` | Audit Parity | Added `class-validator` DTO test covering `AdminGymsBranchesDirectoryQueryDto` (`range`, `startDate`, `status`, `format`, `forbidNonWhitelisted`). |
