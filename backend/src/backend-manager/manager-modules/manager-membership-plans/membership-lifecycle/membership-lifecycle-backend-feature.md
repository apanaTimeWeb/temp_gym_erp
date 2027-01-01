---
feature: "manager-membership-lifecycle"
owner_role: "manager"
module_version: "1.0.0"
api_contract_source: "membership-lifecycle-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Manager Membership Lifecycle Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Plans catalog list/detail/create/update/soft-delete (scoped same-DB SQL), membership overview (`memberOptions` + tenant-TZ `renewalCandidates`), plan change request workflow, and atomic member subscription activate/renew/freeze orchestration.
- **Non-Scope**: Auth/JWT, RBAC, tenant DB routing, durable idempotency storage, payment collection/ledger (handled during conversion or billing), and DDL ownership of `membership_plans`/`members`.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `membership-lifecycle-controllers/manager-membership-lifecycle-query.controller.ts` | Query Controller | GET overview, plans list, plan detail (`?format=rag`) |
| `membership-lifecycle-controllers/manager-membership-lifecycle-command.controller.ts` | Command Controller | Idempotent POST/PATCH/DELETE across 7 mutations |
| `membership-lifecycle-services/manager-membership-lifecycle-query.service.ts` | Query Service | Pagination, caching, overview & TZ renewal filter |
| `membership-lifecycle-services/manager-membership-lifecycle-plans.service.ts` | Plans Service | Plan CRUD + change requests + `PLAN_IN_USE` guard |
| `membership-lifecycle-services/manager-membership-lifecycle-orchestrator.service.ts` | Orchestrator | Atomic activate, renew (due carry-forward), freeze |
| `membership-lifecycle-repositories/member-subscription.entity.ts` | ORM Entity | Owned `TENANT_DB.member_subscriptions` |
| `membership-lifecycle-repositories/membership-change-request.entity.ts` | ORM Entity | Owned `TENANT_DB.membership_change_requests` |
| `membership-lifecycle-repositories/manager-membership-lifecycle-plans.repository.ts` | Plans Repository | Parameterized same-DB SQL over `membership_plans` |
| `membership-lifecycle-repositories/manager-membership-lifecycle-subscriptions.repository.ts` | Subs Repository | Owned tables, member lock/status sync, outbox, audit |
| `membership-lifecycle-dto/*.ts` | DTOs | Query, plan CRUD, lifecycle actions, Swagger response DTOs |
| `membership-lifecycle-mappers/*.ts` | Mappers | Row -> Wire mappers & phone-masked RAG projections |
| `membership-lifecycle-domain/manager-membership-lifecycle.domain.ts` | Domain | Date math, tax BPS conversion, renewal window, price resolver |
| `membership-lifecycle-constants/*.ts` | Constants | Tiers, limits, sort allowlists, cache, events, errors |
| `membership-lifecycle-exceptions/manager-membership-lifecycle.exceptions.ts` | Exceptions | Typed domain HttpExceptions with i18n keys |
| `membership-lifecycle-types/manager-membership-lifecycle.types.ts` | Types | Wire, filter, raw SQL, audit/event interfaces |
| `membership-lifecycle-locales/{en,hi}/*.json` | Locales | EN/HI localized errors and messages |
| `membership-lifecycle-migrations/*.ts` | Migrations | `CreateSubTables` + `AddFreezeAndChangeReqColumns` |
| `membership-lifecycle-tests/{fixtures,harness,unit}/` | Tests | 8-state mocks, harness, seed, unit & contract specs |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Guards |
|---|---|---|---|---|---|
| QueryController | GET | `/api/v1/manager/plans/membership-overview` | Member options & renewal candidates | 200, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/plans` | Paginated plans (`{ plans, total }`) | 200, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| QueryController | GET | `/api/v1/manager/plans/:id` | Single plan detail | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)` |
| CommandController | POST | `/api/v1/manager/plans/change-requests` | Submit pending change request | 201, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | POST | `/api/v1/manager/plans/membership-activate` | Activate subscription | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | POST | `/api/v1/manager/plans/membership-renew` | Renew w/ prior due carry-forward | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | POST | `/api/v1/manager/plans/membership-freeze` | Freeze active subscription | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | POST | `/api/v1/manager/plans` | Create plan | 201, 400, 401, 403 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | PATCH | `/api/v1/manager/plans/:id` | Update plan | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |
| CommandController | DELETE | `/api/v1/manager/plans/:id` | Soft-delete unused plan | 200, 400, 401, 403, 404, 409 | `JwtAuthGuard`, `RolesGuard(MANAGER)`, `@Idempotent()` |

## 4. Frozen API Contract
See `membership-lifecycle-backend-contract.md`. Exact 1:1 `/api/v1/manager/plans` match with frontend.

## 5. UI-Required Fields Mapping (Rule 82A)
- Plan fields: `id`, `name`, `tier`, `price1Month`, `price3Month`, `price6Month`, `price12Month`, `priceCustom`, `joiningFee`, `taxRate`, `ptSessionsIncluded`, `freezeAllowed`, `features`, `isActive`, `currency`.
- Overview fields: `memberOptions[]`, `renewalCandidates[]` (`id`, `name`, `phone`, `status`, `planName`, `planId`, `expiryDate`).

## 6. Query & Mutation Flow
1. `JwtAuthGuard` + `RolesGuard(MANAGER)` + `RedisRateLimitGuard`.
2. Global `ValidationPipe` trims/strips HTML and validates UUIDs, dates, enums, and integer minor units.
3. Mutations enforce `IdempotencyService.executeOnce()` + `UnitOfWorkService.execute()` (`FOR UPDATE` member + subscription lock, outbox, redacted audit), bumping plans cache version inside `onAfterCommit`.

## 7. Permissions, RBAC & Tenant Isolation
- `@Roles(UserRole.MANAGER)` on both controllers. Every query, lock, insert, update, delete filters `gym_id` (+ `branch_id` on branch tables, `branch_id IS NULL OR branch_id = :branchId` on plans).

## 8. Data and State Architecture
- Owned: `member_subscriptions`, `membership_change_requests`.
- Same-DB read/ref: `membership_plans` (owned by `admin-billing`), `members` (owned by `admin-members`), `tenant_settings`.
- Logical actor UUIDs (`actor_id`, `requested_by_id`) have no cross-DB FKs (Rule 39B).

## 9. Repository Layer
- Concern-split: `plans.repository.ts` & `subscriptions.repository.ts`. Parameterized SQL, explicit PG casts, allowlisted sorts, `SET statement_timeout` with `finally` reset.

## 10. Caching Strategy
- Namespace: `manager-membership-lifecycle`. Version key `plans:ver` bumped strictly inside `session.onAfterCommit()`. TTL 45s.

## 11. Event Emitter & Consumer Registry
- Emits 7 `MEMBERSHIP.*` events via `events_outbox` (registered in `EVENT_REGISTRY.MANAGER`).

## 12. Background Jobs
None owned directly; host `OutboxRelayService` handles relay.

## 13. Concurrency, Locks & Idempotency
- Pessimistic `FOR UPDATE` locks on `members` and latest `member_subscriptions` prevent double-activation/freeze races.
- All 7 mutations require UUIDv4 `Idempotency-Key`.

## 14. Error & Exception Registry
14 typed domain exceptions (`MEMBERSHIP.*` codes) covering auth (`401`), UUID/date (`400`), missing (`404`), conflicts (`409` blacklisted/in-use/overlap/freeze-disallowed/price-missing), and safe internal errors (`500`).

## 15. Security, Privacy & PII Masking
- Phone numbers masked in RAG Markdown projections (`+9****3210`). No raw errors or secrets logged.

## 16. i18n Localization Coverage
- Co-located `membership-lifecycle-locales/{en,hi}/manager-membership-lifecycle-{errors,messages}.json`.

## 17. Architecture Exceptions & Technical Debt
- **Rule 39A Boundary Note:** `POST/PATCH/DELETE /api/v1/manager/plans` write to `TENANT_DB.membership_plans` (DDL/entity owned by `admin-billing/billing-plans-catalog`) via scoped parameterized SQL to honor Anti-Destruction Rule 02 for the existing frontend contract; zero duplicate entity or DDL migration created here.
- **Rule 0I Count Note:** `24` exec TS files (`2` owned entities + `2` migrations + `3` services + `2` repos + `2` controllers + `4` DTOs + `2` mappers + `1` domain + `2` constants + `1` exceptions + `1` types + `1` module + `1` domain module) — slightly above 20 because it serves both Plan Catalog + Subscription Lifecycle (matching frontend doc §18 split note!).

## 18. Known Contract Gaps
- Live PostgreSQL migration (`1766482800000`), `information_schema` diff, and Redis idempotency race tests are `DEFERRED_TO_HOST_RUNTIME`.

## 19. Migration & Rollback Strategy
- `1766479680000`: initial tables (untouched).
- `1766482800000`: additive forward migration adding `freeze_from`/`freeze_until`/`actor_id`, `CHK_mem_subs_freeze_range`, nullable `subscription_id` + `requested_by_id`, and indexes.

## 20. Verification & Test Coverage
- Jest unit & contract tests (`service.spec.ts`, `contract.spec.ts`), standalone harness, seed, and 8-state mock catalog including anti-100x money fidelity and prior due carry-forward assertions.

## 21. Rule Compliance Checklist (14 Freeze Gates)
- All static/unit/parity gates verified cleanly; live PG/Redis `DEFERRED_TO_HOST_RUNTIME`.

## 22. Module Portability & Host Integration
- `contracts/required-core-contracts.json` declares `5/7` consumed host contracts. `contracts/core-contracts.stub.ts` enables standalone compilation.
