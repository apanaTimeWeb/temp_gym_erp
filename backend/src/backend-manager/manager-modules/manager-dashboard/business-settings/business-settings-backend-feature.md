---
role: manager
domain: manager-dashboard
submodule: business-settings
api_prefix: /api/v1/manager/settings
owned_tables: []
shared_owner_table: TENANT_DB.tenant_settings
core_slots_used: 5
core_slots_budget: 7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Business Settings — Backend Feature Specification

## 1. Purpose & Bounded Context
Autonomous `manager-dashboard` leaf managing manager preferences (language, timezone, notifications), gym profile, operating hours, membership rules, and notification templates inside `TENANT_DB.tenant_settings`.

## 2. Role & 1:1 Frontend Ownership
Mirrors `frontend_manager/manager_dashboard/business_settings/` 1:1 across both endpoints without sibling imports.

## 3. Registered Endpoints
- `GET /api/v1/manager/settings` (`?format=rag`)
- `PATCH /api/v1/manager/settings` (`Idempotency-Key` UUIDv4 mandatory)

## 4. Owned Tables & Migrations
None — `TENANT_DB.tenant_settings` remains singly owned by `admin-settings/settings-management` (`1766478360000`, Rule 39A). Keys are namespaced `manager_*` to avoid collision with admin section keys.

## 5. Read-Only / Shared Same-DB Keys
- `manager_preferences`
- `manager_gym_profile`
- `manager_operating_hours`
- `manager_membership_settings`
- `manager_notification_templates`

## 6. Domain Rules & Honest Defaults
- Unsaved sections return honest empty/zero/false defaults (zero fake gym names or contact strings).
- `preferences.timezone` validated via `isValidIanaTimezone()` and synced to `tenant_settings.business_timezone` across all active gym rows (Rule 71).
- `website` and `logoUrl` reject `javascript:` / `data:` schemes (`400 SETTINGS.MANAGER.INVALID_URL`).

## 7. Authentication & RBAC
JWT auth + `@Roles(UserRole.MANAGER)` on both controllers; `401` when actor absent.

## 8. Multi-Tenancy Isolation
Physical DB-per-tenant routing + logical `gym_id = $1::uuid AND deleted_at IS NULL` predicates on every query, lock, and upsert.

## 9. Validation & Sanitization
`ValidationPipe` + nested DTOs split across `-profile.dto.ts` and `-rules.dto.ts`, HTML sanitization via `sanitizePlainText`, `0..365` membership bounds, and empty-update guard (`400`).

## 10. Idempotency & Transactions (Rule 103)
`PATCH /settings` uses `IdempotencyService.executeOnce()` with durable PG `idempotency_keys` wrapping `UnitOfWorkService.execute()` and sorted `FOR UPDATE` row locks (deadlock-safe).

## 11. Outbox Events & Audit Logging
Emits canonical `SETTINGS.TENANT.UPDATED` with redacted `{ gymId, updatedSections }` payload (zero raw phone/email/gstin stored).

## 12. Caching & Invalidation
Versioned gym-scoped Redis cache (`manager-business-settings`), TTL `60s`, invalidated strictly inside `session.onAfterCommit()`.

## 13. Minor-Unit Money & Formatting
Not applicable (no monetary values owned).

## 14. RAG Markdown Support (Rule 117)
`GET /api/v1/manager/settings?format=rag` returns `text/markdown; charset=utf-8` with `maskPhone()` and `maskEmail()` PII redaction.

## 15. Error Handling & i18n
Typed `BusinessSettingsDomainException` subclasses with `DOMAIN.ENTITY.REASON` codes and co-located EN/HI JSON files (`business-settings-locales/{en,hi}/`).

## 16. Known Conflicts & Contract Gaps
- `CONTRACT_MISSING`: SaaS subscription/quota/uptime panel in frontend `ManagerBusinessSettingsSubscriptionPanel.tsx` has no backend entitlement endpoint in `url_config.ts` (static read-only UI placeholder noted in FE §19).

## 17. File Size & Architecture Exceptions
Zero Rule 75 exceptions. Split nested DTOs into `-profile.dto.ts` and `-rules.dto.ts` to keep every file strictly below `150` lines (`18` executable TS files total).

## 18. Rule 0I 5-Gate Matrix
1. FE route/tab: YES (`business_settings`)
2. Entity/lifecycle: YES (namespaced gym settings upsert & timezone sync lifecycle)
3. Source file count: `18` executable TS files (`5-20` Goldilocks target)
4. Standalone tests: YES (unit + contract specs, harness, seed, 8-state catalog)
5. DI/sibling isolation: YES (`0` sibling imports, `0` `.forRoot()`)

## 19. Test Coverage Summary
Jest unit & contract suites verify honest empty defaults, URL XSS guard, RAG PII masking, DB error `500`, empty update `400`, invalid IANA timezone `400`, unsafe URL `400`, `business_timezone` sync, redacted audit, post-commit cache invalidation, 8-state catalog, RBAC metadata, HTML sanitization, and `0..365` membership bounds.

## 20. Security & Privacy Controls
Parameterized SQL only. Redacted audit/outbox payloads. Blocked `javascript:`/`data:` URL schemes.

## 21. Runtime Verification Status (Rule 113)
`SOURCE_COMPLETE_LOCAL_TREE_VERIFIED`. Live PostgreSQL upsert/lock queries, `information_schema` diff, and Redis `SETNX` / PG `idempotency_keys` race checks are `DEFERRED_TO_HOST_RUNTIME`.

## 22. Version History
- `2026-12-26`: Initial autonomous implementation mirroring `frontend_manager/manager_dashboard/business_settings` 1:1 (creates `ManagerDashboardModule`).
