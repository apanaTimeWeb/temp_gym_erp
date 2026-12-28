---
feature: "manager-grievance-resolution"
owner_role: "manager"
module_version: "1.0.0"
api_contract_source: "grievance-resolution-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Manager Grievance Resolution Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Branch-scoped member grievance queue listing (search, status/category/date filters, sorting, pagination), KPI stats, single-ticket detail, ticket creation (with optional branch-verified `memberId`), ticket update (e.g. `OPEN -> RESOLVING`), atomic resolution & closure (`POST /:id/resolve` with note), and soft deletion.
- **Non-Scope**: Auth/JWT (`JwtAuthGuard`), RBAC (`RolesGuard`), tenant DB pool routing (`TenantDataSourceManagerService`), durable idempotency storage (`IdempotencyService`), and member CRUD (`admin-members`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `grievance-resolution-controllers/manager-grievance-resolution-query.controller.ts` | Query Controller | GET list, stats, detail with `?format=rag` |
| `grievance-resolution-controllers/manager-grievance-resolution-command.controller.ts` | Command Controller | Idempotent POST/PATCH/DELETE mutations |
| `grievance-resolution-services/manager-grievance-resolution-query.service.ts` | Query Service | Tenant-TZ bounds, versioned stats cache, pagination |
| `grievance-resolution-services/manager-grievance-resolution-orchestrator.service.ts` | Orchestrator | UnitOfWork TX, row locks, state guards, outbox, audit |
| `grievance-resolution-repositories/grievance.entity.ts` | ORM Entity | Authoritative `TENANT_DB.grievances` schema |
| `grievance-resolution-repositories/manager-grievance-resolution-read.repository.ts` | Read Repository | Parameterized SQL reads, TZ lookup, member branch check |
| `grievance-resolution-repositories/manager-grievance-resolution-write.repository.ts` | Write Repository | Locked writes, atomic resolve, soft-delete, outbox + audit |
| `grievance-resolution-dto/*.ts` | DTOs | Query, create/update/resolve, Swagger response DTOs |
| `grievance-resolution-mappers/*.ts` | Mappers | Entity ↔ Domain ↔ Wire & PII-masked RAG formatters |
| `grievance-resolution-domain/manager-grievance-resolution.domain.ts` | Domain | Pure domain model, TZ bounds, state rules, subject derivation |
| `grievance-resolution-constants/*.ts` | Constants | Enums, allowlists, limits, cache config, events, errors |
| `grievance-resolution-exceptions/manager-grievance-resolution.exceptions.ts` | Exceptions | Typed domain HttpExceptions with i18n keys |
| `grievance-resolution-types/manager-grievance-resolution.types.ts` | Types | Wire, filter, raw SQL, and audit/event contracts |
| `grievance-resolution-locales/{en,hi}/*.json` | Locales | EN/HI localized errors and messages |
| `grievance-resolution-migrations/*.ts` | Migrations | `CreateGrievancesTable` + `AddCategoryMemberNameAndResolution` |
| `grievance-resolution-tests/{fixtures,harness,unit}/` | Tests | 8-state mocks, harness, seed, unit & contract specs |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Guards |
|---|---|---|---|---|---|
| QueryController | GET | `/api/v1/manager/grievance/stats` | Queue KPI stats | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/grievance` | Paginated filtered list (`GrievanceTicket[]`) | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/grievance/:id` | Single ticket detail | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| CommandController | POST | `/api/v1/manager/grievance` | Log new complaint | 201, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | POST | `/api/v1/manager/grievance/:id/resolve` | Resolve & close complaint | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | PATCH | `/api/v1/manager/grievance/:id` | Update active complaint | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | DELETE | `/api/v1/manager/grievance/:id` | Soft-delete complaint | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |

## 4. Frozen API Contract
See `grievance-resolution-backend-contract.md`. All JSON responses use canonical `ApiResponse<T>` envelope with `requestId`.

## 5. UI-Required Fields Mapping (Rule 82A)
- Ticket list/detail fields: `id`, `memberName`, `category`, `issue`, `status`, `loggedAt`, `resolvedAt?`, `resolutionNote?`, plus additive `memberId?`, `subject`.
- Filters: `search`, `status` (`ALL|OPEN|RESOLVING|INVESTIGATING|RESOLVED|CLOSED`), `category` (`ALL|HYGIENE|STAFF_BEHAVIOUR|EQUIPMENT|OTHER`), `date` (`all|this_month|last_month|this_year`), `startDate`, `endDate`, `sortBy`, `sortOrder`, `page`, `limit`.

## 6. Query & Mutation Flow
1. `JwtAuthGuard` + `RolesGuard(MANAGER)` + `RedisRateLimitGuard`.
2. Global `ValidationPipe` trims and strips HTML tags; rejects unknown properties.
3. Tenant scope (`gymId`, `branchId`) sourced strictly from `TenantContextService` (verified JWT).
4. Mutations run through `IdempotencyService.executeOnce()` + `UnitOfWorkService.execute()` (`FOR UPDATE` lock + `events_outbox` + redacted `audit_logs`), followed by `onAfterCommit` stats cache version bump.

## 7. Permissions, RBAC & Tenant Isolation
- `@Roles(UserRole.MANAGER)` on both controllers.
- `BRANCH_SCOPED`: every read, lock, update, resolve, soft-delete, and optional `memberId` existence check filters `gym_id = :gymId AND branch_id = :branchId AND deleted_at IS NULL`.

## 8. Data and State Architecture
- Owned `TENANT_DB.grievances` (`PK_grievances`, `FK_grievances_branches_br_id`, `FK_grievances_members_mem_id`, `IDX_grievances_gym_br_status`, `IDX_grievances_gym_br_created`).
- Enums: `grievances_status_enum` (`OPEN`, `RESOLVING`, `INVESTIGATING`, `RESOLVED`, `CLOSED`), `grievances_category_enum` (`HYGIENE`, `STAFF_BEHAVIOUR`, `EQUIPMENT`, `OTHER`).
- `resolved_by_id` is a logical actor UUID from `MASTER_DB` JWT (no cross-DB FK — Rule 39B).

## 9. Repository Layer
- Concern-split: `read.repository.ts` & `write.repository.ts`. Parameterized SQL (`$1..$N`), explicit enum casts, allowlisted sort columns, `SET statement_timeout` with `finally` reset.

## 10. Caching Strategy
- Namespace: `manager-grievance-resolution`. Version key `stats:ver` bumped strictly inside `session.onAfterCommit()`. TTL 45s.

## 11. Event Emitter & Consumer Registry
- Emits `GRIEVANCES.TICKET.{CREATED,UPDATED,RESOLVED,DELETED}` via `events_outbox` (aggregated in `EVENT_REGISTRY.MANAGER`). Consumed events: none.

## 12. Background Jobs
None owned directly; host `OutboxRelayService` relays outbox rows to Redis Streams.

## 13. Concurrency, Locks & Idempotency
- Pessimistic `FOR UPDATE` row lock + conditional SQL `status = ANY(['OPEN','RESOLVING','INVESTIGATING'])` prevent double-resolve races.
- All 4 mutations require UUIDv4 `Idempotency-Key` (or `X-Idempotency-Key`).

## 14. Error & Exception Registry
| Exception | Error Code | HTTP Status |
|---|---|---|
| `GrievanceUnauthenticatedException` | `GRIEVANCES.AUTH.UNAUTHENTICATED` | `401` |
| `GrievanceInvalidIdException` | `GRIEVANCES.TICKET.INVALID_ID` | `400` |
| `GrievanceInvalidDateRangeException` | `GRIEVANCES.FILTER.INVALID_DATE_RANGE` | `400` |
| `GrievanceNotFoundException` | `GRIEVANCES.TICKET.NOT_FOUND` | `404` |
| `GrievanceMemberNotFoundException` | `GRIEVANCES.MEMBER.NOT_FOUND` | `404` |
| `GrievanceAlreadyClosedException` | `GRIEVANCES.TICKET.ALREADY_CLOSED` | `409` |
| `GrievanceInvalidStatusTransitionException` | `GRIEVANCES.TICKET.INVALID_STATUS_TRANSITION` | `409` |
| `GrievanceQueryFailedException` | `GRIEVANCES.TICKET.QUERY_FAILED` | `500` |
| `GrievanceMutationFailedException` | `GRIEVANCES.TICKET.MUTATION_FAILED` | `500` |

## 15. Security, Privacy & PII Masking
- No raw complaint bodies or reporter PII logged in server logs or `audit_logs`.
- RAG Markdown projections mask `memberName` (`R*** S***`) and omit internal UUIDs.

## 16. i18n Localization Coverage
- Co-located `grievance-resolution-locales/{en,hi}/manager-grievance-resolution-{errors,messages}.json`.

## 17. Architecture Exceptions & Technical Debt
- None beyond host-level prefix drift note (`CONFIG_DRIFT` / `FRONTEND_CHANGE_REQUIRED` on FE `url_config.ts` omitting `/api/v1`).

## 18. Known Contract Gaps
- `CONFIG_DRIFT`: Frontend `manager_grievance_resolution.url_config.ts` uses `/manager/grievance` without `/api/v1`. Backend strictly serves `/api/v1/manager/grievance` per Rule 26.
- Live PostgreSQL migration (`1766482560000`) and Redis idempotency race tests are `DEFERRED_TO_HOST_RUNTIME`.

## 19. Migration & Rollback Strategy
- `1766479860000`: initial table creation (untouched).
- `1766482560000`: additive forward migration adding `RESOLVING` enum label, `grievances_category_enum`, 4 columns, and 2 composite indexes. `down()` reverts indexes, columns, and category enum cleanly.

## 20. Verification & Test Coverage
- Co-located Jest unit & contract tests (`service.spec.ts`, `contract.spec.ts`), standalone `grievance-resolution.harness.ts`, `grievance-resolution.seed.ts`, and 8-state mock catalog.

## 21. Rule Compliance Checklist (14 Freeze Gates)
- 4-tier tree, Depth=1, sibling firewall, WET/DRY, dual-layer tenancy, `ApiResponse<T>`, `HttpStatus.*`, harness+seed, 8-state mocks, stubs+manifest (`5/7`), safety guards, doc trio+22 §+`AI_REPAIR_SCOPE.md`, local `?format=rag`, CI checks passed (live DB/Redis deferred).

## 22. Module Portability & Host Integration
- `contracts/required-core-contracts.json` declares `5/7` consumed host contracts. `contracts/core-contracts.stub.ts` enables standalone compilation (excluded from production runtime).
