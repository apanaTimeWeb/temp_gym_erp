---
feature: 'superadmin-gyms-detail'
owner_role: 'superadmin'
module_version: '1.1.0'
api_contract_source: 'gyms-detail-backend-contract.md'
last_verified_date: '2026-12-23'
last_verified_commit: 'HEAD'
documentation_status: 'COMPLETE'
portability_score: '10/10'
---

# gyms-detail — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope

- **In-Scope**: Serves live `GET /api/v1/superadmin/gym-detail/business-overview?gymId=<uuid>` aggregating `platform_gyms`, `platform_gym_lifecycle_events`, `platform_saas_subscriptions`, `platform_saas_plans`, `platform_saas_invoices`, `platform_usage_meters`, and `platform_support_tickets` (`MASTER_DB`).
- **Non-Scope**: Mutating gym records (`gyms-directory`), Ghost Login cookie/session endpoints (`auth-session`).

## 2. Sub-Module Directory & Component Inventory

`detail-{constants,types,exceptions,dto,domain,repositories,mappers,services,controllers,locales,tests}/`, `contracts/`, `gyms-detail.module.ts` (zero `exports:`).

## 3. Controller & Endpoint Inventory

| Controller                                   | Method | Path                                              | Purpose                               | Status Codes            | Auth Guards                              |
| -------------------------------------------- | ------ | ------------------------------------------------- | ------------------------------------- | ----------------------- | ---------------------------------------- |
| `superadmin-gyms-detail-query.controller.ts` | `GET`  | `/api/v1/superadmin/gym-detail/business-overview` | Live gym 360 overview (`?format=rag`) | 200, 400, 401, 403, 404 | `JwtAuthGuard`, `RolesGuard(SUPERADMIN)` |

## 4. Frozen API Contract

- Query: `gymId` (UUID required), `format` (`json|rag`, default `json`).
- Response: `ApiSuccess<SuperadminGymDetailPayload>` matching FE `SuperadminGymDetailDataSchema` (all monetary fields in integer minor units).

## 5. UI-Required Fields Mapping (Rule 82A Parity)

All 7 canonical tabs, gym profile, real subscription dates/plan/monthly income, real `billing.failedPayments`/`has_discount`/`nextPayment`, real `usage` bars (`[]` when empty), real `support.openTickets`/`averageResponseHours`, live composite `health.score`, and latest 20 lifecycle `activity` events.

## 6. Query & Mutation Flow / Key Sequences

`HTTP GET` -> `RolesGuard(SUPERADMIN)` -> `@CurrentUser()` check -> `ReadRepo.fetchGymOverviewRows` (`Promise.all` fan-out-free queries) -> `Mapper.toPayload` -> `SuperadminGymDetailDomain` -> `ApiSuccess` or `?format=rag`.

## 7. Permissions, RBAC & Tenant Isolation Rules

Strictly `@Roles(UserRole.SUPERADMIN)`; `PLATFORM_SCOPED` (`MASTER_DB` only via `MasterDataSourceProvider`).

## 8. Data and State Architecture

Owns zero DDL (`Rule 39A`). Reads 7 approved same-DB `MASTER_DB` tables; enforces `deleted_at IS NULL` on every soft-deletable table (`Rule 29`).

## 9. Repository Layer & Query Methods

`fetchGymOverviewRows(gymId)` executes 1 gym lookup + 5 parallel independent queries (`DISTINCT ON` for usage meters, `FILTER` aggregates for invoices/tickets) using `extractReturningRows<T>()`.

## 10. Caching Strategy & Redis Key Registry

Read-through caching disabled (`NOT_APPLICABLE`); Redis offline locally (`DEFERRED_TO_HOST_RUNTIME`).

## 11. Event Emitter & Consumer Registry

None (read-only).

## 12. Background Jobs & Distributed Queue Tasks

None (read-only).

## 13. Concurrency, Locks & Idempotency Rules

Naturally idempotent `GET` read; zero `Idempotency-Key` required (`Rule 103`).

## 14. Error & Exception Registry

| Exception                                     | Error Code                              | Status | `messageKey`                         |
| --------------------------------------------- | --------------------------------------- | ------ | ------------------------------------ |
| `SuperadminGymDetailUnauthenticatedException` | `SUPERADMIN.GYM_DETAIL.UNAUTHENTICATED` | `401`  | `errors.gyms_detail.unauthenticated` |
| `SuperadminGymDetailNotFoundException`        | `SUPERADMIN.GYM_DETAIL.NOT_FOUND`       | `404`  | `errors.gyms_detail.notFound`        |

## 15. Security, PII & Audit Logging Requirements

Never selects `aadhaar_encrypted`. RAG mapper escapes markdown and excludes owner name, email, phone, GST, and address (`Rules 35, 117`).

## 16. Approved External & Infrastructure Dependencies

`ApiResponse`, `TenantContext`, `RateLimitGuard`, `RolesGuard` (`4 / 7`). Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions

Every `.ts` file carries `// RESPONSIBILITY:` + `// FLOW:` headers and obeys `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps

- **ADR-001 (Live Cross-Domain Reads)**: Upgraded from Wave 2A zeroed placeholders to real `MASTER_DB` queries now that `platform_saas_subscriptions`, `platform_saas_invoices`, `platform_usage_meters`, and `platform_support_tickets` exist.
- **ADR-002 (Composite Health Score)**: `base` (`ACTIVE=60`, `TRIAL=45`, other `15`) + `payment` (`max(0, 20 - failedPayments * 10)`) + `tickets` (`max(0, 20 - openTickets * 5)`).
- **Honest Zeroed Gaps**: `support.satisfaction = 0` (no rating column on `platform_support_tickets`), `health.loginTrend = 0` & `health.memberTrend = 0` (no per-gym historical snapshot table yet); global `ValidationExceptionFilter` does not translate `body.messageKey` via `nestjs-i18n` yet.

## 19. Rule Compliance Checklist

- [x] Zero `exports:` on `GymsDetailModule` (`Rule 0A.2` / `0I`)
- [x] Zero duplicate entities/DDL (`Rule 39A`)
- [x] Parameterized SQL, `deleted_at IS NULL`, `extractReturningRows` (`Rules 29, 92`)
- [x] Split `en`/`hi` `errors`+`messages` locales + `messageKey` (`Rule 107`)
- [x] Live PG 19 verified multi-table reads & empty gym fallback (`Rule 113`)
- [x] PII-free escaped `?format=rag` (`Rule 117`)

## 20. Standalone Run, Mock & Test Harness

- Harness: `detail-tests/harness/gyms-detail.harness.ts`.
- Seed: `detail-tests/harness/gyms-detail.seed.ts` (`buildGymDetailRowSeed` + `seedGymsDetailPg`).
- Command: `npx jest --runInBand src/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/`.

## 21. Module Portability & Host Integration Guide

Imported via `SuperadminGymsModule` (zero `exports:`); registered in `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History

| Version | Date         | Author      | Changes                                                                                                                                                  |
| ------- | ------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1.1.0` | `2026-12-23` | Antigravity | Unit 19 audit & upgrade: live Wave 2B/2C `MASTER_DB` reads, removed `exports:`, `401` guard, split `en`/`hi` locales, FE i18n/Hinglish/status/date fixes |
| `1.0.0` | `2026-12-23` | Antigravity | Initial Wave 2A scaffold                                                                                                                                 |
| `1.0.1` | `2026-12-28` | Antigravity | Replaced raw `Error` in `mapper.ts` with `SuperadminGymDetailNotFoundException`; added `ResponseInterceptor` JSON + PII-free `?format=rag` contract test |
