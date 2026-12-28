---
feature: "manager-maintenance-requests"
owner_role: "manager"
module_version: "1.0.0"
api_contract_source: "maintenance-requests-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Manager Maintenance Requests Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Branch-scoped equipment and facility maintenance queue (search, status/priority/date filters, sorting, pagination), KPI stats (including open estimated cost in integer minor units), single-ticket detail, creation, partial update (`OPEN -> IN_PROGRESS`, vendor, cost), atomic resolve (`POST /:id/resolve`), and soft deletion.
- **Non-Scope**: Auth/JWT (`JwtAuthGuard`), RBAC (`RolesGuard`), tenant DB pool routing (`TenantDataSourceManagerService`), durable idempotency storage (`IdempotencyService`), vendor billing/accounting ledger, and equipment catalog CRUD (`admin-gyms`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `maintenance-requests-controllers/manager-maintenance-requests-query.controller.ts` | Query Controller | GET list, stats, detail with `?format=rag` |
| `maintenance-requests-controllers/manager-maintenance-requests-command.controller.ts` | Command Controller | Idempotent POST/PATCH/DELETE mutations |
| `maintenance-requests-services/manager-maintenance-requests-query.service.ts` | Query Service | Tenant-TZ filtering, versioned stats cache, pagination |
| `maintenance-requests-services/manager-maintenance-requests-orchestrator.service.ts` | Orchestrator | UnitOfWork TX, row locks, minor-unit guards, outbox, audit |
| `maintenance-requests-repositories/maintenance-request.entity.ts` | ORM Entity | Authoritative `TENANT_DB.maintenance_requests` schema |
| `maintenance-requests-repositories/manager-maintenance-requests-read.repository.ts` | Read Repository | Parameterized SQL reads, TZ lookup, open-cost sum |
| `maintenance-requests-repositories/manager-maintenance-requests-write.repository.ts` | Write Repository | Locked writes, atomic resolve, soft-delete, outbox + audit |
| `maintenance-requests-dto/*.ts` | DTOs | Query, create/update, Swagger response DTOs |
| `maintenance-requests-mappers/*.ts` | Mappers | Entity ↔ Domain ↔ Wire & RAG Markdown formatters |
| `maintenance-requests-domain/manager-maintenance-requests.domain.ts` | Domain | Pure domain model, status guards, minor-unit alias resolver |
| `maintenance-requests-constants/*.ts` | Constants | Enums, allowlists, limits, cache config, events, errors |
| `maintenance-requests-exceptions/manager-maintenance-requests.exceptions.ts` | Exceptions | Typed domain HttpExceptions with i18n keys |
| `maintenance-requests-types/manager-maintenance-requests.types.ts` | Types | Wire, filter, raw SQL, and audit/event contracts |
| `maintenance-requests-locales/{en,hi}/*.json` | Locales | EN/HI localized errors and messages |
| `maintenance-requests-migrations/*.ts` | Migrations | `CreateMaintenanceTable` + `AddVendorCostAndResolution` |
| `maintenance-requests-tests/{fixtures,harness,unit}/` | Tests | 8-state mocks, harness, seed, unit & contract specs |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Guards |
|---|---|---|---|---|---|
| QueryController | GET | `/api/v1/manager/maintenance/stats` | Queue KPI & open cost stats | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/maintenance` | Paginated filtered list (`MaintenanceTicket[]`) | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/maintenance/:id` | Single ticket detail | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| CommandController | POST | `/api/v1/manager/maintenance` | Log new maintenance issue | 201, 400, 401, 403, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | POST | `/api/v1/manager/maintenance/:id/resolve` | Mark issue as RESOLVED | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | PATCH | `/api/v1/manager/maintenance/:id` | Update active issue | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | DELETE | `/api/v1/manager/maintenance/:id` | Soft-delete issue | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |

## 4. Frozen API Contract
See `maintenance-requests-backend-contract.md`. All JSON responses use canonical `ApiResponse<T>` envelope with `requestId`.

## 5. UI-Required Fields Mapping (Rule 82A)
- Ticket list/detail: `id`, `title`, `equipment`, `status`, `priority`, `assignedVendor?`, `estimatedCost?`, `estimatedCostMinor?`, `currency`, `reportedAt`, `resolvedAt?`.
- Filters: `search`, `status`, `priority`, `startDate`, `endDate`, `sortBy`, `sortOrder`, `page`, `limit`.

## 6. Query & Mutation Flow
1. `JwtAuthGuard` + `RolesGuard(MANAGER)` + `RedisRateLimitGuard`.
2. Global `ValidationPipe` trims and strips HTML tags; rejects unknown properties.
3. Tenant scope (`gymId`, `branchId`) read strictly from `TenantContextService` (verified JWT).
4. Mutations run through `IdempotencyService.executeOnce()` + `UnitOfWorkService.execute()` (`FOR UPDATE` lock + `events_outbox` + redacted `audit_logs`), then bump stats cache version inside `onAfterCommit`.

## 7. Permissions, RBAC & Tenant Isolation
- `@Roles(UserRole.MANAGER)` on both controllers; `BRANCH_SCOPED` (`gym_id` + `branch_id` + `deleted_at IS NULL`) on every read, lock, update, resolve, and soft-delete.

## 8. Data and State Architecture
- Owned `TENANT_DB.maintenance_requests` (`PK_maintenance_requests`, `FK_maint_req_branches_br_id`, `CHK_maint_req_est_cost_nonneg`, `IDX_maint_req_gym_br_status`, `IDX_maint_req_gym_br_created`).
- Enums: `maint_req_priority_enum` (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), `maint_req_status_enum` (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `COMPLETED`, `CANCELLED`).
- `estimated_cost_minor` (`BIGINT NULL`) + `currency` (`CHAR(3) NOT NULL DEFAULT 'INR'`); `resolved_by_id` logical UUID from `MASTER_DB` JWT (Rule 39B).

## 9. Repository Layer
- Concern-split: `read.repository.ts` & `write.repository.ts`. Parameterized SQL, explicit enum casts, allowlisted sort columns, `SET statement_timeout` with `finally` reset.

## 10. Caching Strategy
- Namespace: `manager-maintenance-requests`. Version key `stats:ver` bumped strictly inside `session.onAfterCommit()`. TTL 45s.

## 11. Event Emitter & Consumer Registry
- Emits `MAINTENANCE.TICKET.{CREATED,UPDATED,RESOLVED,DELETED}` via `events_outbox` (aggregated in `EVENT_REGISTRY.MANAGER`). Consumed events: none.

## 12. Background Jobs
None owned directly; host `OutboxRelayService` relays outbox rows to Redis Streams.

## 13. Concurrency, Locks & Idempotency
- Pessimistic `FOR UPDATE` row lock + conditional SQL `status = ANY(['OPEN','IN_PROGRESS'])` prevent double-resolve races.
- All 4 mutations require UUIDv4 `Idempotency-Key` (or `X-Idempotency-Key`).

## 14. Error & Exception Registry
| Exception | Error Code | HTTP Status |
|---|---|---|
| `MaintenanceUnauthenticatedException` | `MAINTENANCE.AUTH.UNAUTHENTICATED` | `401` |
| `MaintenanceInvalidIdException` | `MAINTENANCE.TICKET.INVALID_ID` | `400` |
| `MaintenanceInvalidDateRangeException` | `MAINTENANCE.FILTER.INVALID_DATE_RANGE` | `400` |
| `MaintenanceCostMismatchException` | `MAINTENANCE.TICKET.COST_MISMATCH` | `400` |
| `MaintenanceNotFoundException` | `MAINTENANCE.TICKET.NOT_FOUND` | `404` |
| `MaintenanceAlreadyResolvedException` | `MAINTENANCE.TICKET.ALREADY_RESOLVED` | `409` |
| `MaintenanceInvalidStatusTransitionException` | `MAINTENANCE.TICKET.INVALID_STATUS_TRANSITION` | `409` |
| `MaintenanceQueryFailedException` | `MAINTENANCE.TICKET.QUERY_FAILED` | `500` |
| `MaintenanceMutationFailedException` | `MAINTENANCE.TICKET.MUTATION_FAILED` | `500` |

## 15. Security, Privacy & PII Masking
- No raw internal errors or tokens logged. RAG projections omit tenant/actor UUIDs and explicitly label minor units.

## 16. i18n Localization Coverage
- Co-located `maintenance-requests-locales/{en,hi}/manager-maintenance-requests-{errors,messages}.json`.

## 17. Architecture Exceptions & Technical Debt
- Legacy FE alias `estimatedCost` accepted alongside `estimatedCostMinor` (mismatch rejected with `400`).

## 18. Known Contract Gaps
- `CONFIG_DRIFT` #1: FE `url_config.ts` uses `/manager/maintenance` without `/api/v1` (BE serves `/api/v1/manager/maintenance`).
- `CONFIG_DRIFT` #2: FE sends minor-unit integer as `estimatedCost` without `_minor`/`currency`.
- Live PostgreSQL migration (`1766482620000`) and Redis idempotency race tests are `DEFERRED_TO_HOST_RUNTIME`.

## 19. Migration & Rollback Strategy
- `1766479920000`: initial table creation (untouched).
- `1766482620000`: additive forward migration adding `RESOLVED` enum label, 5 columns, non-negative CHECK constraint, and 2 composite indexes. `down()` reverts cleanly.

## 20. Verification & Test Coverage
- Co-located Jest unit & contract tests (`service.spec.ts`, `contract.spec.ts`), standalone harness, seed, and 8-state mock catalog including anti-100x money fidelity assertions.

## 21. Rule Compliance Checklist (14 Freeze Gates)
- 4-tier tree, Depth=1, sibling firewall, WET/DRY, dual-layer tenancy, `ApiResponse<T>`, `HttpStatus.*`, harness+seed, 8-state mocks, stubs+manifest (`5/7`), safety guards, doc trio+22 §+`AI_REPAIR_SCOPE.md`, local `?format=rag`, CI checks passed (live DB/Redis deferred).

## 22. Module Portability & Host Integration
- `contracts/required-core-contracts.json` declares `5/7` consumed host contracts. `contracts/core-contracts.stub.ts` enables standalone compilation (excluded from production runtime).
