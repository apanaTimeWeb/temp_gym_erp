---
feature: "manager-inquiries-pipeline"
owner_role: "manager"
module_version: "1.0.0"
api_contract_source: "inquiries-pipeline-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Manager Inquiries Pipeline Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**:
  - Branch-scoped CRM inquiry listing, search, status/date filtering, sorting, and pagination.
  - Inquiry detail lookup, creation, partial update (status and follow-up logs), and soft deletion.
  - Pipeline KPI aggregation (`total`, `new`, `followUp`, `converted`, `lost`) computed in tenant `business_timezone`.
  - Live active membership plan dropdown and minor-unit pricing snapshot lookups.
  - Atomic lead-to-member conversion creating `members`, `member_subscriptions`, optional `payments` + balanced double-entry `ledger_entries`, and updating `inquiries`.
- **Non-Scope / Delegated**:
  - Authentication/JWT verification (`JwtAuthGuard`), role checks (`RolesGuard`), dynamic `TENANT_DB` routing (`TenantDataSourceManagerService`), durable idempotency storage (`IdempotencyService`), and AES-256-GCM encryption (`AesEncryptionService`).
  - Client-side WhatsApp/Email deeplink composition (`wa.me`) remains frontend-owned.
  - Membership plan CRUD and member directory management remain owned by `admin-billing` and `admin-members`.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `inquiries-pipeline-controllers/manager-inquiries-pipeline-query.controller.ts` | Query Controller | Read-only GET endpoints with `?format=rag` |
| `inquiries-pipeline-controllers/manager-inquiries-pipeline-command.controller.ts` | Command Controller | Idempotent POST/PATCH/DELETE write endpoints |
| `inquiries-pipeline-services/manager-inquiries-pipeline-query.service.ts` | Query Service | Tenant-TZ date bounds, scoped caching, pagination |
| `inquiries-pipeline-services/manager-inquiries-pipeline-orchestrator.service.ts` | Orchestrator | UnitOfWork TX, row locking, outbox, ledger, afterCommit cache bump |
| `inquiries-pipeline-repositories/inquiry.entity.ts` | ORM Entity | Authoritative `TENANT_DB.inquiries` schema |
| `inquiries-pipeline-repositories/manager-inquiries-pipeline-read.repository.ts` | Read Repository | Parameterized SQL reads with `statement_timeout` reset |
| `inquiries-pipeline-repositories/manager-inquiries-pipeline-write.repository.ts` | Write Repository | Locked inquiry mutations, soft-delete, outbox + audit |
| `inquiries-pipeline-repositories/manager-inquiries-pipeline-conversion.repository.ts` | Conversion Repository | Transactional member, subscription, payment, and balanced ledger inserts |
| `inquiries-pipeline-dto/manager-inquiries-pipeline-query.dto.ts` | DTO | Query pagination/filter/sort validation |
| `inquiries-pipeline-dto/manager-inquiries-pipeline-write.dto.ts` | DTO | Create/update payload validation + HTML tag sanitization |
| `inquiries-pipeline-dto/manager-inquiries-pipeline-convert.dto.ts` | DTO | Convert-lead validation in integer minor units |
| `inquiries-pipeline-dto/manager-inquiries-pipeline-response.dto.ts` | DTO | Swagger/OpenAPI response schemas |
| `inquiries-pipeline-mappers/manager-inquiries-pipeline.mapper.ts` | Mapper | Bidirectional Entity ↔ Domain ↔ Wire transforms |
| `inquiries-pipeline-mappers/manager-inquiries-pipeline-rag.mapper.ts` | RAG Mapper | Zero-dependency Markdown projections with phone masking |
| `inquiries-pipeline-domain/manager-inquiries-pipeline.domain.ts` | Domain Model | Pure framework-free domain model and date/price helpers |
| `inquiries-pipeline-constants/*.ts` | Constants | Enums, allowlists, cache keys, error codes, event names |
| `inquiries-pipeline-exceptions/manager-inquiries-pipeline.exceptions.ts` | Exceptions | Typed domain HttpExceptions with i18n keys |
| `inquiries-pipeline-types/manager-inquiries-pipeline.types.ts` | Types | Wire, filter, raw SQL, and audit/event interfaces |
| `inquiries-pipeline-locales/{en,hi}/*.json` | Locales | EN/HI localized error and success messages |
| `inquiries-pipeline-migrations/*.ts` | Migrations | Initial `CreateInquiriesTable` + `AddPipelineFieldsAndFollowUpStatus` |
| `inquiries-pipeline-tests/{fixtures,harness,unit}/` | Tests | 8-state mock catalog, standalone harness, unit & contract specs |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| QueryController | GET | `/api/v1/manager/inquiries/stats` | Pipeline KPI stats | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/inquiries/plans` | Active plan name dropdown | 200, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/inquiries/plans-snapshot` | Minor-unit plan pricing snapshots | 200, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/inquiries` | Paginated filtered list | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/inquiries/:id` | Single inquiry detail | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| CommandController | POST | `/api/v1/manager/inquiries` | Create inquiry | 201, 400, 401, 403, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | POST | `/api/v1/manager/inquiries/:id/convert` | Atomic lead-to-member conversion | 201, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | PATCH | `/api/v1/manager/inquiries/:id` | Update inquiry fields/status/logs | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | DELETE | `/api/v1/manager/inquiries/:id` | Soft-delete inquiry | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |

## 4. Frozen API Contract
See `inquiries-pipeline-backend-contract.md` for complete JSON request/response envelopes and emitted event schemas. All JSON endpoints return canonical `ApiResponse<T>` with `requestId`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- **Table Columns**: `id`, `name`, `phone`, `email`, `interest`, `status`, `source`, `notes`, `followUpDate`, `createdAt`, `followUpLogs`
- **KPI Metrics**: `total`, `new`, `followUp`, `converted`, `lost`
- **Lookup Dropdowns**: `plans` (`{ name }[]`), `plans-snapshot` (`{ id, name, price1Month, price3Month, price6Month, price12Month, priceCustom?, currency }[]`)
- **Filters**: `search`, `status`, `date`/`range`, `startDate`, `endDate`, `page`, `limit`, `sortBy`, `sortOrder`

## 6. Query & Mutation Flow / Key Sequences
1. Request enters `JwtAuthGuard` + `RolesGuard(MANAGER)` + `RedisRateLimitGuard`.
2. Global `ValidationPipe` strips HTML tags, normalizes email/phone, rejects unknown properties.
3. Tenant scope (`gymId`, `branchId`) is read exclusively from `TenantContextService` (verified JWT).
4. Writes invoke `IdempotencyService.executeOnce()` with UUIDv4 key scoped to `(actorId, gymId:branchId, endpoint)`.
5. `UnitOfWorkService.execute()` locks the target inquiry row (`FOR UPDATE`), applies mutations, appends `events_outbox` + `audit_logs`, commits, then runs `onAfterCommit` stats cache invalidation.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller enforces `@Roles(UserRole.MANAGER)` on every route.
- `inquiries` is `BRANCH_SCOPED`: every read, lock, update, and soft-delete filters `gym_id = :gymId AND branch_id = :branchId AND deleted_at IS NULL`.
- `membership_plans` lookup is `GYM_SCOPED`: filters `gym_id = :gymId AND deleted_at IS NULL AND is_active = true`.

## 8. Data and State Architecture
- **Owned Table (`TENANT_DB`)**: `inquiries` (`PK_inquiries`, `FK_inquiries_branches_br_id`, `FK_inquiries_mem_plans_plan_id`, `FK_inquiries_members_conv_mem_id`, `IDX_inquiries_branch_status`, `IDX_inquiries_gym_br_created`).
- **Soft Delete**: `deleted_at IS NULL` enforced on all reads and mutations (`events_outbox`, `audit_logs`, and `ledger_entries` follow immutable/append-only rules).
- **Enum Values**: `inquiries_status_enum` (`NEW`, `FOLLOW_UP`, `CONTACTED`, `TRIAL_BOOKED`, `CONVERTED`, `LOST`).

## 9. Repository Layer & Query Methods
- Split by concern: `read.repository.ts`, `write.repository.ts`, `conversion.repository.ts`.
- All raw SQL uses positional parameters (`$1..$N`), explicit PG enum casts, allowlisted sort columns, and `SET statement_timeout` with `finally` reset.

## 10. Caching Strategy & Redis Key Registry
- **Namespace**: `manager-inquiries-pipeline`
- **Stats Cache**: `manager-inquiries-pipeline:{gymId}:{branchId}:stats:{version}:{startDate}:{endDate}` (TTL 45s)
- **Plans Cache**: `manager-inquiries-pipeline:{gymId}:plans` / `plans-snapshot` (TTL 45s)
- **Invalidation**: Version key bumped strictly inside `session.onAfterCommit()`.

## 11. Event Emitter & Consumer Registry
- **Emitted Events** (local constants aggregated into `EVENT_REGISTRY.MANAGER`):
  - `INQUIRIES.INQUIRY.CREATED`
  - `INQUIRIES.INQUIRY.UPDATED`
  - `INQUIRIES.INQUIRY.DELETED`
  - `INQUIRIES.INQUIRY.CONVERTED`
- **Transport**: Transactional Outbox (`events_outbox`) → `OutboxRelayService` → Redis Streams.
- **Consumed Events**: None.

## 12. Background Jobs & Distributed Queue Tasks
None owned by this sub-module. Durable event relay is handled by host `OutboxRelayService`.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic row lock (`SELECT ... FOR UPDATE`) guards updates, soft-deletes, and lead conversion.
- UUIDv4 `Idempotency-Key` (or `X-Idempotency-Key`) required on all 4 mutating routes, persisted durably in PostgreSQL `idempotency_keys`.
- Duplicate conversion returns `409 Conflict` (`INQUIRIES.INQUIRY.ALREADY_CONVERTED`).

## 14. Error & Exception Registry
| Exception | Error Code | HTTP Status | i18n Key |
|---|---|---|---|
| `InquiryUnauthenticatedException` | `INQUIRIES.AUTH.UNAUTHENTICATED` | `HttpStatus.UNAUTHORIZED` | `errors.inquiries_pipeline.unauthenticated` |
| `InquiryInvalidIdException` | `INQUIRIES.ID.INVALID` | `HttpStatus.BAD_REQUEST` | `errors.inquiries_pipeline.invalidId` |
| `InquiryInvalidDateRangeException` | `INQUIRIES.DATE_RANGE.INVALID` | `HttpStatus.BAD_REQUEST` | `errors.inquiries_pipeline.invalidDateRange` |
| `InquiryInvalidConversionException` | `INQUIRIES.CONVERSION.INVALID` | `HttpStatus.BAD_REQUEST` | `errors.inquiries_pipeline.invalidConversion` |
| `InquiryNotFoundException` | `INQUIRIES.INQUIRY.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.inquiries_pipeline.notFound` |
| `InquiryPlanNotFoundException` | `INQUIRIES.PLAN.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.inquiries_pipeline.planNotFound` |
| `InquiryPlanPriceMissingException` | `INQUIRIES.PLAN.PRICE_MISSING` | `HttpStatus.BAD_REQUEST` | `errors.inquiries_pipeline.planPriceMissing` |
| `InquiryAlreadyConvertedException` | `INQUIRIES.INQUIRY.ALREADY_CONVERTED` | `HttpStatus.CONFLICT` | `errors.inquiries_pipeline.alreadyConverted` |
| `InquiryMemberAlreadyExistsException` | `INQUIRIES.MEMBER.ALREADY_EXISTS` | `HttpStatus.CONFLICT` | `errors.inquiries_pipeline.memberAlreadyExists` |
| `InquiryQueryFailedException` | `INQUIRIES.QUERY.FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.inquiries_pipeline.queryFailed` |
| `InquiryMutationFailedException` | `INQUIRIES.MUTATION.FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.inquiries_pipeline.mutationFailed` |

## 15. Security, PII & Audit Logging Requirements
- Optional `aadhaar` on conversion is encrypted at rest via `AesEncryptionService` (`AES-256-GCM`) and never logged or placed in audit/event payloads.
- HTML tags stripped from free-text inputs; emails lowercased; phone whitespace/dashes stripped.
- RAG Markdown projections mask phone numbers (`+9****3210`).
- All mutations append redacted `audit_logs` records inside the transaction.

## 16. Approved External & Infrastructure Dependencies
- **Host Contracts (6/7 budget)**: `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`, `AesEncryptionService`.
- **Sibling Sub-Module Imports**: None.
- **Same-DB Read/TX Table Interactions**: `membership_plans` (read-only), `tenant_settings` (read-only), `members` / `member_subscriptions` / `payments` / `ledger_accounts` / `ledger_entries` (transactional conversion inserts documented in `manager-inquiries-crm-dependencies.md`).

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` file declares `// RESPONSIBILITY:` and `// FLOW:` headers.
- File size check: all files strictly within Rule 75 ceilings (no exceptions required).

## 18. ADR & Known Contract Gaps
- **ADR-001**: `convertLead` computes authoritative `totalMinor` from `TENANT_DB.membership_plans` and accepts `paidAmountMinor` + ISO-4217 `currency` (never silently accepts major-unit floats or multiplies by 100).
- **Known Contract Gap (`CONTRACT_CONFLICT`)**: Frontend `managerConvertLeadFormSchema` still validates major-unit `totalAmount`/`paidAmount`/`pendingAmount` fields; frontend alignment to `paidAmountMinor` + `currency` is flagged in `inquiries-pipeline-backend-contract.md`.
- **Known Compatibility Note**: `PATCH /:id` allows setting `status: CONVERTED` on an already-converted inquiry so the frontend's secondary `updateStatus(id, 'CONVERTED')` call succeeds cleanly.

## 19. Rule Compliance Checklist
- [x] Rule 0A.1/0A.2: 1:1 frontend ownership, 4-tier hierarchy, zero root business code
- [x] Rule 0E/0F/0H/0I: `.forFeature()` only, kebab-case, depth=1, naming matrix
- [x] Rule 0G/39/39A/39B: Dual-layer tenancy (`gymId`+`branchId` from JWT), single table ownership, same-DB FKs
- [x] Rule 7/48/89/99: Concern-split repos, CQRS-lite controllers, pure domain + mapper, named mutations
- [x] Rule 9/12/28/94/98/116/117: `HttpStatus` enum, Swagger, `ApiResponse<T>`, `PaginationMeta`, local `?format=rag`
- [x] Rule 24/24A/95/100: Forward additive migration registered in `TENANT_RUNTIME_MIGRATIONS`, 4-way enum parity, <=63-byte constraints
- [x] Rule 41/46/50/53/103/106/107/109/119: Row locks, sanitization, 3-part events, AES-256 Aadhaar, durable PG idempotency, `afterCommit` cache bump, EN/HI locales, integer minor units, balanced double-entry ledger
- [x] Rule 75/76/79/80/115: Line ceilings, headers, JSDoc, column comments
- [x] Rule 101/113: Real behavioral unit & contract tests (live PG/E2E/Selenium deferred/excluded per scope)

## 20. Standalone Run, Mock & Test Harness
- Harness: `inquiries-pipeline-tests/harness/inquiries-pipeline.harness.ts`
- Seed: `inquiries-pipeline-tests/harness/inquiries-pipeline.seed.ts`
- 8-State Mock Catalog: `inquiries-pipeline-tests/fixtures/manager-inquiries-pipeline-mock-scenarios.ts`
- Command: `npm test -- src/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/`

## 21. Module Portability & Host Integration Guide
1. Place `inquiries-pipeline/` under `src/backend-manager/manager-modules/manager-inquiries-crm/`.
2. Import `InquiriesPipelineModule` inside `ManagerInquiriesCrmModule` (and mount via `BackendManagerModule` in `AppModule`).
3. Register `InquiryEntity` in `TENANT_HOST_ENTITIES` and both migrations in `TENANT_RUNTIME_MIGRATIONS`.
4. Ensure `EVENT_REGISTRY.MANAGER` includes the 4 emitted event names and host satisfies the 6 core contracts.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.0.0` | `2026-12-26` | Antigravity | Full inquiries-pipeline backend implementation, forward migration, locales, harness, tests, and docs |
