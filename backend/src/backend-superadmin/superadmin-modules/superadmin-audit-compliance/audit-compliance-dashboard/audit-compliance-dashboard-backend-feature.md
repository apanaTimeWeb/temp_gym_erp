---
module: audit-compliance-dashboard
role: superadmin
domain: superadmin-audit-compliance
version: 1.0.0
database: MASTER_DB
apiPrefix: /api/v1/superadmin
ownedTables: []
externalDependencySlots: 4
---

# audit-compliance-dashboard — Backend Feature Specification

## 1. Purpose & Business Scope
Provides platform-wide tax registration completeness, regional GST coverage, 30-day expiring subscription contracts, and pending verification tasks (`GET /api/v1/superadmin/compliance`).

## 2. Owned Route & HTTP Contract
- `GET /api/v1/superadmin/compliance` — `@Roles(UserRole.SUPERADMIN)`, `@RateLimitTier(AUTHENTICATED_READ)`, `@RagResponse(mapComplianceOverviewToRag)`, no `@Idempotent()`.

## 3. Frontend 1:1 Mapping
- FE leaf: `frontend/src/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/`
- Config: `SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_API.BASE = '/api/v1/superadmin/compliance'`

## 4. Database Placement & Ownership
`MASTER_DB` read-only. Zero owned tables or DDL migrations. Reads `platform_gyms`, `platform_saas_subscriptions`, `platform_custom_domains`, and `platform_settings`.

## 5. Multi-Tenancy & Isolation
Platform-scoped Superadmin read across non-deleted `platform_gyms`. Raw `gst_number`, `owner_email`, `phone`, and `aadhaar_encrypted` values are never returned.

## 6. Request Validation
Strict `SuperadminComplianceQueryDto` with `forbidNonWhitelisted: true` (allows optional `?format=json|rag` for Rule 117 RAG projection while rejecting unexpected query params).

## 7. Response Envelope & Fields
`ApiSuccess<SuperadminAuditComplianceWire>` (no `statusCode` on success): `summary`, `regions[]`, `documents[]`.

## 8. Metric Semantics (Disjoint Regional Counts)
- `summary.registeredTenants`: total non-deleted `platform_gyms`.
- `summary.missingTaxDetails`: non-deleted gyms with blank/null `gst_number`.
- `summary.documentsExpiring`: active/trial subscriptions expiring within `30` days (`COMPLIANCE_EXPIRY_LOOKAHEAD_DAYS = 30`).
- `summary.openComplianceTasks`: pending/failed `platform_custom_domains` + gyms in `PROVISIONING_FAILED` / `MIGRATION_FAILED` / `SUSPENDED` provisioning status.
- `regions[]`: disjoint `registered` (has GST) and `missing` (no GST) so FE `registered + missing` equals total gyms in the region (never double-counted).
- `regions[].taxRate`: regex-guarded numeric read from `platform_settings` (`setting_key = 'default_tax_rate'`, `setting_value_json->>'taxRate'`), honestly returning `0` when unconfigured.

## 9. Empty, Zero & Error Semantics
Empty DB returns `{ summary: { registeredTenants: 0, missingTaxDetails: 0, documentsExpiring: 0, openComplianceTasks: 0 }, regions: [], documents: [] }`.

## 10. Resource Protection
Bounded caps: `COMPLIANCE_MAX_REGIONS = 100`, `COMPLIANCE_MAX_DOCUMENTS = 100`.

## 11. Security & Privacy
`@Roles(UserRole.SUPERADMIN)`, explicit `actor` guard (`401`), parameterized SQL, regex-guarded JSONB cast preventing `22P02`, zero raw GST/PII leaked.

## 12. Localization (`en` / `hi`)
`dashboard-locales/{en,hi}/superadmin-audit-compliance-dashboard-messages.json` merged via `npm run locales:merge`.

## 13. Events & Outbox
None emitted or consumed (read-only).

## 14. Adapters & Jobs
Not applicable (synchronous read-only dashboard).

## 15. SLA Registration
Registered in `backend/src/core/config/endpoint-sla.registry.ts` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`).

## 16. Core Dependency Slots (`4 / 7`)
`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`.

## 17. Module Isolation (`Rule 0A.2` & `Rule 0I`)
Zero sibling imports, zero `exports:`, zero barrels, zero relative imports. `17` TS files (`11` prod source files — inside `5–20` target; no split required).

## 18. Standalone Testing Harness
`dashboard-tests/harness/audit-compliance-dashboard.harness.ts` compiles `AuditComplianceDashboardModule` in isolation.

## 19. Mock Scenarios (8-State Catalog)
`dashboard-tests/fixtures/superadmin-audit-compliance-dashboard-mock-scenarios.ts` provides `ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`.

## 20. Verification Commands
- `node scratch/audit-superadmin-submodule.js backend/src/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard`
- `npm run locales:merge`, `type-check`, `build`, `lint`, `format:check`, `test:sql-parity`, `test:encoding`, `npx jest --runInBand`
- Live disposable PostgreSQL 19 proof script against `smart_gym_master_disposable_verify`.

## 21. Known Non-Scope Items
- Regional per-state tax rates currently read one platform default (`default_tax_rate` setting) until a dedicated tax-rule table is approved.
- Live Redis (`REDIS_ENABLED=false`) and browser/Playwright runtime checks deferred.

## 22. Change Log
- `2026-12-23` (`Unit 09`): Initial read-only NestJS implementation, `SuperadminAuditComplianceModule` domain aggregator created, SLA registration, unit/contract specs, and live disposable PG 19 proof.
