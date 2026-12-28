---
feature: "manager-support-tickets"
owner_role: "manager"
module_version: "1.0.0"
api_contract_source: "support-tickets-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Manager Support Tickets Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Branch-scoped Manager support desk queue (search, status/priority/category filters, sorting, pagination), KPI stats, single-ticket detail with conversation thread, ticket creation, thread replies (`POST /:id/reply`), partial updates, and soft deletion.
- **Non-Scope**: Auth/JWT (`JwtAuthGuard`), RBAC (`RolesGuard`), tenant DB routing (`TenantDataSourceManagerService`), durable idempotency storage (`IdempotencyService`), and Superadmin global ticket desk (`backend-superadmin`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `support-tickets-controllers/manager-support-tickets-query.controller.ts` | Query Controller | GET stats, list, detail with `?format=rag` |
| `support-tickets-controllers/manager-support-tickets-command.controller.ts` | Command Controller | Idempotent POST/PATCH/DELETE mutations |
| `support-tickets-services/manager-support-tickets-query.service.ts` | Query Service | Pagination, filtering, versioned stats cache |
| `support-tickets-services/manager-support-tickets-orchestrator.service.ts` | Orchestrator | UnitOfWork TX, row locks, thread append, outbox, audit |
| `support-tickets-repositories/support-ticket.entity.ts` | ORM Entity | Authoritative `TENANT_DB.support_tickets` schema |
| `support-tickets-repositories/manager-support-tickets-read.repository.ts` | Read Repository | Parameterized SQL reads & KPI aggregation |
| `support-tickets-repositories/manager-support-tickets-write.repository.ts` | Write Repository | Locked writes, atomic message append, soft-delete, outbox + audit |
| `support-tickets-dto/*.ts` | DTOs | Query, create/reply/update, Swagger response DTOs |
| `support-tickets-mappers/*.ts` | Mappers | Entity ↔ Domain ↔ Wire & RAG Markdown formatters |
| `support-tickets-domain/manager-support-tickets.domain.ts` | Domain | Pure domain model, ticket number generator, status helpers |
| `support-tickets-constants/*.ts` | Constants | Categories, enums, allowlists, limits, cache config, events, errors |
| `support-tickets-exceptions/manager-support-tickets.exceptions.ts` | Exceptions | Typed domain HttpExceptions with i18n keys |
| `support-tickets-types/manager-support-tickets.types.ts` | Types | Wire, filter, raw SQL, and audit/event contracts |
| `support-tickets-locales/{en,hi}/*.json` | Locales | EN/HI localized errors and messages |
| `support-tickets-migrations/*.ts` | Migrations | `CreateSupportTicketsTable` + `AddTicketNumberCategoryAndMessages` |
| `support-tickets-tests/{fixtures,harness,unit}/` | Tests | 8-state mocks, harness, seed, unit & contract specs |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Guards |
|---|---|---|---|---|---|
| QueryController | GET | `/api/v1/manager/support-tickets/stats` | Queue KPI stats | 200, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/support-tickets` | Paginated filtered list (`SupportTicket[]`) | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/support-tickets/:id` | Single ticket + message thread | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| CommandController | POST | `/api/v1/manager/support-tickets` | Raise new ticket | 201, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | POST | `/api/v1/manager/support-tickets/:id/reply` | Append manager reply | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | PATCH | `/api/v1/manager/support-tickets/:id` | Update active ticket | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | DELETE | `/api/v1/manager/support-tickets/:id` | Soft-delete ticket | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |

## 4. Frozen API Contract
See `support-tickets-backend-contract.md`. Exact 1:1 path parity with frontend `/api/v1/manager/support-tickets`.

## 5. UI-Required Fields Mapping (Rule 82A)
- Ticket: `id`, `ticketNumber`, `subject`, `category`, `priority`, `status`, `createdAt`, `updatedAt`, `description`, `messages[]`.
- KPIs: `totalTickets`, `openTickets`, `inProgressTickets`, `resolvedTickets`.

## 6. Query & Mutation Flow
1. `JwtAuthGuard` + `RolesGuard(MANAGER)` + `RedisRateLimitGuard`.
2. Global `ValidationPipe` trims and strips HTML tags; rejects unknown properties.
3. Tenant scope (`gymId`, `branchId`) sourced strictly from `TenantContextService` (verified JWT).
4. Mutations run through `IdempotencyService.executeOnce()` + `UnitOfWorkService.execute()` (`FOR UPDATE` lock + `events_outbox` + redacted `audit_logs`), then bump stats cache version inside `onAfterCommit`.

## 7. Permissions, RBAC & Tenant Isolation
- `@Roles(UserRole.MANAGER)` on both controllers; `BRANCH_SCOPED` (`gym_id` + `branch_id` + `deleted_at IS NULL`) on every query, lock, reply, update, and soft-delete. `senderRole` is always server-attributed (`MANAGER`).

## 8. Data and State Architecture
- Owned `TENANT_DB.support_tickets` (`PK_support_tickets`, `FK_support_tkt_branches_br_id`, `UQ_support_tkt_gym_num`, `IDX_support_tkt_gym_br_status`, `IDX_support_tkt_gym_br_cat`, `IDX_support_tkt_gym_br_upd`).
- Enums: `support_tkt_priority_enum` (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), `support_tkt_status_enum` (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`).
- `created_by_id` is a logical actor UUID from `MASTER_DB` JWT (Rule 39B).

## 9. Repository Layer
- Concern-split: `read.repository.ts` & `write.repository.ts`. Parameterized SQL, explicit enum casts, allowlisted sort columns, `SET statement_timeout` with `finally` reset.

## 10. Caching Strategy
- Namespace: `manager-support-tickets`. Version key `stats:ver` bumped strictly inside `session.onAfterCommit()`. TTL 45s.

## 11. Event Emitter & Consumer Registry
- Emits `SUPPORT.TICKET.{CREATED,REPLIED,UPDATED,DELETED}` via `events_outbox` (aggregated in `EVENT_REGISTRY.MANAGER`). Consumed events: none.

## 12. Background Jobs
None owned directly; host `OutboxRelayService` relays outbox rows to Redis Streams.

## 13. Concurrency, Locks & Idempotency
- Pessimistic `FOR UPDATE` row lock + conditional SQL `status <> 'CLOSED'` prevent lost replies and post-close writes.
- Maximum thread cap (`500` messages) guards JSONB bloat.
- All 4 mutations require UUIDv4 `Idempotency-Key`.

## 14. Error & Exception Registry
| Exception | Error Code | HTTP Status |
|---|---|---|
| `SupportTicketUnauthenticatedException` | `SUPPORT.AUTH.UNAUTHENTICATED` | `401` |
| `SupportTicketInvalidIdException` | `SUPPORT.TICKET.INVALID_ID` | `400` |
| `SupportTicketNotFoundException` | `SUPPORT.TICKET.NOT_FOUND` | `404` |
| `SupportTicketClosedException` | `SUPPORT.TICKET.CLOSED` | `409` |
| `SupportTicketMessageLimitException` | `SUPPORT.TICKET.MESSAGE_LIMIT_REACHED` | `409` |
| `SupportTicketQueryFailedException` | `SUPPORT.TICKET.QUERY_FAILED` | `500` |
| `SupportTicketMutationFailedException` | `SUPPORT.TICKET.MUTATION_FAILED` | `500` |

## 15. Security, Privacy & PII Masking
- No raw internal errors or raw message bodies written to logs/audit. RAG projections omit internal tenant/ticket/message UUIDs.

## 16. i18n Localization Coverage
- Co-located `support-tickets-locales/{en,hi}/manager-support-tickets-{errors,messages}.json`.

## 17. Architecture Exceptions & Technical Debt
- Conversation thread uses `messages jsonb` with `FOR UPDATE` atomic append and 500-message cap (matches Unit 1 `follow_up_logs` pattern; no extra table ownership conflict).

## 18. Known Contract Gaps
- `CONTRACT_MISSING`: Frontend hotline constant `tel:+919876500000` awaits tenant/branch hotline source.
- Live PostgreSQL migration (`1766482680000`) and Redis idempotency race tests are `DEFERRED_TO_HOST_RUNTIME`.

## 19. Migration & Rollback Strategy
- `1766480040000`: initial table creation (untouched).
- `1766482680000`: additive forward migration adding `URGENT` priority label, 5 columns, partial unique index, and 3 lookup indexes. `down()` reverts cleanly.

## 20. Verification & Test Coverage
- Co-located Jest unit & contract tests (`service.spec.ts`, `contract.spec.ts`), standalone harness, seed, and 8-state mock catalog.

## 21. Rule Compliance Checklist (14 Freeze Gates)
- 4-tier tree, Depth=1, sibling firewall, WET/DRY, dual-layer tenancy, `ApiResponse<T>`, `HttpStatus.*`, harness+seed, 8-state mocks, stubs+manifest (`5/7`), safety guards, doc trio+22 §+`AI_REPAIR_SCOPE.md`, local `?format=rag`, CI checks passed (live DB/Redis deferred).

## 22. Module Portability & Host Integration
- `contracts/required-core-contracts.json` declares `5/7` consumed host contracts. `contracts/core-contracts.stub.ts` enables standalone compilation (excluded from production runtime).
