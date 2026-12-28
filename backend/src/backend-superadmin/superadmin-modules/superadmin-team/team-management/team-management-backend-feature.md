---
role: superadmin
domain: superadmin-team
submodule: team-management
database: MASTER_DB
status: IMPLEMENTED_WAVE_2A
version: 1.0.1
---

# team-management — Autonomous Sub-Module Specification

## 1. Scope and Non-Scope
Owns platform RBAC catalog tables (`platform_roles`, `platform_permissions`, `platform_role_permissions`), `platform_team_alert_preferences`, idempotent catalog sync seed helper (`Rule 0G-B #7`), `GET /api/v1/superadmin/team`, and `PATCH /api/v1/superadmin/team/alerts`.

## 2. Sub-Module Directory & Component Inventory
`management-{constants,types,exceptions,dto,domain,repositories,migrations,seeds,mappers,services,controllers,locales,tests}/`, `contracts/`, `team-management.module.ts`.

## 3. Controller & Endpoint Inventory
- `SuperadminTeamController`: `GET /api/v1/superadmin/team`, `PATCH /api/v1/superadmin/team/alerts`.

## 4. Frozen API Contract
### Request Shapes
`PATCH`: `{ preferences: [{ name: string, enabled: boolean }] }` (unique names enforced).
### Response Shapes
`GET`: `{ users, roles, alerts }` (`SuperadminTeamResponseSchema`). `PATCH`: `data: null`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
1:1 match with `SuperadminTeamResponseSchema`, `SuperadminTeamAlertPreferencesUpdateRequestSchema`, and `SuperadminTeamAlertPreferencesUpdateResponseSchema`.

## 6. Query & Mutation Flow / Key Sequences
`GET`: reads `SUPERADMIN` users + roles + alert prefs. `PATCH`: asserts unique names -> `UnitOfWork` updates alerts + `events_outbox` + `audit_logs`.

## 7. Permissions, RBAC & Tenant Isolation Rules
Strictly `@Roles(UserRole.SUPERADMIN)`.

## 8. Data and State Architecture
Owns `platform_roles`, `platform_permissions`, `platform_role_permissions`, `platform_team_alert_preferences` (all `<= 63`-byte constraints, partial unique indexes).

## 9. Repository Layer & Query Methods
- Read: `fetchTeamOverview()`.
- Write: `updateAlertPreferences()`.

## 10. Caching Strategy & Redis Key Registry
None.

## 11. Event Emitter & Consumer Registry
Emits `SUPERADMIN.TEAM.ALERT_PREFERENCES_UPDATED`.

## 12. Background Jobs & Distributed Queue Tasks
None.

## 13. Concurrency, Locks & Idempotency Rules
Atomic `UnitOfWork` batch toggle updates; duplicate alert names rejected fail-fast (`400`).

## 14. Error & Exception Registry
- `400 SUPERADMIN.TEAM.DUPLICATE_ALERT_NAME`
- `404 SUPERADMIN.TEAM.ALERT_NOT_FOUND`

## 15. Security, PII & Audit Logging Requirements
Zero password hashes or MFA secrets selected; RAG mapper omits emails (`Rule 117`).

## 16. Approved External & Infrastructure Dependencies
`MasterDataSourceProvider`, `UnitOfWorkService`, `IdempotencyService`, `TenantContextService`, `EventsOutboxEntity`, `AuditLogEntity` (`6 / 7`).

## 17. File Responsibility Map & Architecture Exceptions
All TS files carry `// RESPONSIBILITY:` + `// FLOW:` headers and obey `Rule 75` ceilings.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
ADR: Added `platform_team_alert_preferences` directly under `team-management` so `PATCH /team/alerts` is durably backed in Wave 2A without depending on Wave 2C `platform_settings`.

## 19. Rule Compliance Checklist (35+ Verification Items)
WET isolation, idempotent catalog seed (`Rule 0G-B #7`), `en`/`hi` locales, 8-state mocks, RAG redaction.

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
`npm test -- superadmin-team-orchestrator --runInBand`.

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
Registered in `src/database/master-entities.registry.ts`, `src/database/master-runtime-migrations.registry.ts`, `BackendSuperadminModule`, and `ENDPOINT_SLA_REGISTRY`.

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate (10/10 Required for Release)
All artifacts present; live DB execution: `DEFERRED_TO_HOST_RUNTIME`.
### Version Changelog
- `1.0.0` (2026-12-23): Wave 2A complete.
- `1.0.1` (2026-12-28): Unit 35 full-stack audit — verified clean production BE (`GET /api/v1/superadmin/team`, `@Idempotent()` `PATCH /api/v1/superadmin/team/alerts`, zero `exports:`, zero raw `throw new Error`, `6/7` core slots synced, EN/HI `4/4` messages); added `ResponseInterceptor` JSON (no `statusCode`) + email-free `?format=rag` contract test to `superadmin-team.contract.spec.ts`.
