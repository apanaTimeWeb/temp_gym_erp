---
feature: "manager-communications-automations"
owner_role: "manager"
module_version: "1.0.0"
api_contract_source: "communications-automations-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Manager Communications Automations Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Branch-scoped birthday/anniversary communication automation rule configuration (list, detail, create, update/toggle, soft-delete) with optional same-gym `campaign_templates` verification and scoped versioned caching.
- **Non-Scope**: Scheduled message dispatch workers (BullMQ/WhatsApp/SMTP adapters), campaign composition/history, churn recovery, and notifications inbox (owned by sibling submodules).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `automations-controllers/manager-communications-automations-query.controller.ts` | Query Controller | GET list and detail with `?format=rag` |
| `automations-controllers/manager-communications-automations-command.controller.ts` | Command Controller | Idempotent POST/PATCH/DELETE mutations |
| `automations-services/manager-communications-automations-query.service.ts` | Query Service | Pagination, filtering, versioned list cache |
| `automations-services/manager-communications-automations-orchestrator.service.ts` | Orchestrator | UnitOfWork TX, row locks, template check, outbox, audit |
| `automations-repositories/communication-automation.entity.ts` | ORM Entity | Authoritative `TENANT_DB.communication_automations` schema |
| `automations-repositories/manager-communications-automations-read.repository.ts` | Read Repository | Parameterized SQL reads & template scope check |
| `automations-repositories/manager-communications-automations-write.repository.ts` | Write Repository | Locked writes, soft-delete, outbox + audit |
| `automations-dto/*.ts` | DTOs | Query, create/update, Swagger response DTOs |
| `automations-mappers/*.ts` | Mappers | Entity ↔ Domain ↔ Wire & RAG Markdown formatters |
| `automations-domain/manager-communications-automations.domain.ts` | Domain | Pure domain model, type normalizer, PG `23505` helper |
| `automations-constants/*.ts` | Constants | Limits, patterns, allowlists, cache config, events, errors |
| `automations-exceptions/manager-communications-automations.exceptions.ts` | Exceptions | Typed domain HttpExceptions with i18n keys |
| `automations-types/manager-communications-automations.types.ts` | Types | Wire, filter, and audit/event contracts |
| `automations-locales/{en,hi}/*.json` | Locales | EN/HI localized errors and messages |
| `automations-migrations/*.ts` | Migrations | `CreateAutomationsTable` + `AddRuleConfigColumns` |
| `automations-tests/{fixtures,harness,unit}/` | Tests | 8-state mocks, harness, seed, unit & contract specs |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Guards |
|---|---|---|---|---|---|
| QueryController | GET | `/api/v1/manager/communications/automations` | List branch automation rules (`CommAutomation[]`) | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/communications/automations/:id` | Single rule detail | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| CommandController | POST | `/api/v1/manager/communications/automations` | Create rule | 201, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | PATCH | `/api/v1/manager/communications/automations/:id` | Update/toggle rule | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | DELETE | `/api/v1/manager/communications/automations/:id` | Soft-delete rule | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |

## 4. Frozen API Contract
See `communications-automations-backend-contract.md`. Exact 1:1 path parity with frontend `/api/v1/manager/communications/automations`.

## 5. UI-Required Fields Mapping (Rule 82A)
- `id`, `type` (`birthday|anniversary`), `title`, `description`, `enabled`, `channel` (`whatsapp|email`), `messageTemplate`, `sendTime` (`HH:mm`).

## 6. Query & Mutation Flow
1. `JwtAuthGuard` + `RolesGuard(MANAGER)` + `RedisRateLimitGuard`.
2. Global `ValidationPipe` trims and strips HTML tags; rejects unknown properties.
3. Tenant scope (`gymId`, `branchId`) sourced strictly from `TenantContextService` (verified JWT).
4. Mutations run through `IdempotencyService.executeOnce()` + `UnitOfWorkService.execute()` (`FOR UPDATE` lock + `events_outbox` + redacted `audit_logs`), then bump list cache version inside `onAfterCommit`.

## 7. Permissions, RBAC & Tenant Isolation
- `@Roles(UserRole.MANAGER)` on both controllers; `BRANCH_SCOPED` (`gym_id` + `branch_id` + `deleted_at IS NULL`). Optional `templateId` verified inside `campaign_templates` for caller `gym_id` and `branch_id IS NULL OR branch_id = :branchId`.

## 8. Data and State Architecture
- Owned `TENANT_DB.communication_automations` (`PK_communication_automations`, `FK_comm_auto_branches_br_id`, `FK_comm_auto_camp_tpl_tpl_id`, `CHK_comm_auto_send_time`, `UQ_comm_auto_br_trigger`, `IDX_comm_auto_gym_br_enabled`).
- Enum: `comm_auto_channel_enum` (`whatsapp`, `email`).
- `updated_by_id` is a logical actor UUID from `MASTER_DB` JWT (Rule 39B).

## 9. Repository Layer
- Concern-split: `read.repository.ts` & `write.repository.ts`. Parameterized SQL, explicit enum casts, allowlisted sort columns, `SET statement_timeout` with `finally` reset.

## 10. Caching Strategy
- Namespace: `manager-comm-automations`. Version key `list:ver` bumped strictly inside `session.onAfterCommit()`. TTL 60s.

## 11. Event Emitter & Consumer Registry
- Emits `COMM.AUTOMATION.{CREATED,UPDATED,DELETED}` via `events_outbox` (aggregated in `EVENT_REGISTRY.MANAGER`). Consumed events: none.

## 12. Background Jobs
None owned directly; runtime execution of rules is decoupled via outbox events.

## 13. Concurrency, Locks & Idempotency
- Pessimistic `FOR UPDATE` row lock + partial unique index `UQ_comm_auto_br_trigger` prevent duplicate active rules per branch/trigger.
- All 3 mutations require UUIDv4 `Idempotency-Key`.

## 14. Error & Exception Registry
| Exception | Error Code | HTTP Status |
|---|---|---|
| `CommAutomationUnauthenticatedException` | `COMM.AUTH.UNAUTHENTICATED` | `401` |
| `CommAutomationInvalidIdException` | `COMM.AUTOMATION.INVALID_ID` | `400` |
| `CommAutomationNotFoundException` | `COMM.AUTOMATION.NOT_FOUND` | `404` |
| `CommAutomationTemplateNotFoundException` | `COMM.TEMPLATE.NOT_FOUND` | `404` |
| `CommAutomationDuplicateTriggerException` | `COMM.AUTOMATION.DUPLICATE_TRIGGER` | `409` |
| `CommAutomationQueryFailedException` | `COMM.AUTOMATION.QUERY_FAILED` | `500` |
| `CommAutomationMutationFailedException` | `COMM.AUTOMATION.MUTATION_FAILED` | `500` |

## 15. Security, Privacy & PII Masking
- No raw internal errors or tokens logged. RAG projections omit internal tenant/actor UUIDs.

## 16. i18n Localization Coverage
- Co-located `automations-locales/{en,hi}/manager-communications-automations-{errors,messages}.json`.

## 17. Architecture Exceptions & Technical Debt
- None.

## 18. Known Contract Gaps
- Live PostgreSQL migration (`1766482740000`) and Redis idempotency race tests are `DEFERRED_TO_HOST_RUNTIME`.

## 19. Migration & Rollback Strategy
- `1766479740000`: initial table creation (untouched).
- `1766482740000`: additive forward migration adding `comm_auto_channel_enum`, 6 columns, `CHK_comm_auto_send_time`, partial unique index, and enabled lookup index. `down()` reverts cleanly.

## 20. Verification & Test Coverage
- Co-located Jest unit & contract tests (`service.spec.ts`, `contract.spec.ts`), standalone harness, seed, and 8-state mock catalog.

## 21. Rule Compliance Checklist (14 Freeze Gates)
- 4-tier tree, Depth=1, sibling firewall, WET/DRY, dual-layer tenancy, `ApiResponse<T>`, `HttpStatus.*`, harness+seed, 8-state mocks, stubs+manifest (`5/7`), safety guards, doc trio+22 §+`AI_REPAIR_SCOPE.md`, local `?format=rag`, CI checks passed (live DB/Redis deferred).

## 22. Module Portability & Host Integration
- `contracts/required-core-contracts.json` declares `5/7` consumed host contracts. `contracts/core-contracts.stub.ts` enables standalone compilation (excluded from production runtime).
