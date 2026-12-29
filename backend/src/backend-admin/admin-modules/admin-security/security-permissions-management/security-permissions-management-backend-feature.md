---
submodule: "security-permissions-management"
role: "admin"
domain: "admin-security"
module_version: "1.0.0"
database_target: "TENANT_DB"
tenant_scope: "GYM_SCOPED"
status: "SOURCE_COMPLETE_LOCAL_AND_PG_VERIFIED"
last_verified_date: "2026-12-29"
---

# `security-permissions-management` — Backend Feature Documentation (22 Sections)

## 1. Purpose & Business Scope
Exposes read-only role default permission matrices (merged with tenant role overrides) and manages per-staff permission overrides plus reset-to-defaults with strict self-modification denial, superadmin escalation defense, idempotency, auditing, and transactional outbox events.

## 2. File Inventory & Rule 75 Ceilings
19 production `.ts` files (17 source + 2 migrations), all strictly within Rule 75 ceilings:
- `security-permissions-management.module.ts` (`<=100L`)
- `permissions-management-constants/`, `-types/`, `-exceptions/`, `-domain/`, `-dto/`, `-mappers/` (2), `-repositories/` (2 entities + 3 repos), `-services/` (2), `-controllers/` (2), `-migrations/` (2), `-locales/{en,hi}/`, `contracts/`, `-tests/{fixtures,harness,unit}/`.

## 3. Canonical Route Ownership (1:1 Parity)
| Method | Path | Controller | SLA | Idempotency |
|---|---|---|---|---|
| GET | `/api/v1/admin/permissions` | `QueryController.fetchPermissions` | TIER_2 (200ms) | No (`?format=rag`) |
| GET | `/api/v1/admin/permissions/overrides` | `QueryController.fetchOverrides` | TIER_2 (200ms) | No (`?format=rag`) |
| PATCH | `/api/v1/admin/permissions/:staffId` | `CommandController.updateStaffPermission` | TIER_2 (200ms) | Yes (UUIDv4) |
| POST | `/api/v1/admin/permissions/:staffId/reset` | `CommandController.resetToDefaults` | TIER_2 (200ms) | Yes (UUIDv4) |

## 4. Request/Response Contract
Matches FE `AdminPermissionsApi` shape with canonical uppercase roles (`MANAGER | TRAINER | RECEPTIONIST` per Rule 95, `FCR-010`).

## 5. Validation & Catalog Allowlist
`UpdateStaffPermissionDto` strictly enforces the 19-key `PERMISSION_FEATURES` catalog (`members.*`, `finance.*`, `hr.*`, `attendance.*`, `reports.*`, `settings.*`, `store.*`) + boolean `enabled` with `whitelist: true` and `forbidNonWhitelisted: true`. Path `:staffId` requires valid RFC UUID (`400 PERMISSIONS.STAFF.INVALID_ID`).

## 6. Database Placement & Migrations
- `1766478420000-AdminSecurityPerms-CreatePermOverridesTable.ts` -> `TENANT_DB.tenant_role_permission_overrides` (existing, untouched).
- `1766480880000-AdminSecurityPerms-CreateStaffPermOverridesTable.ts` -> `TENANT_DB.tenant_staff_permission_overrides` (new forward additive migration after `staff`, with same-DB `FK_staff_po_staff_staff_id`, `UQ_tenant_spo_gym_staff_perm`, `IDX_tenant_spo_gym_staff_act`).

## 7. Multi-Tenancy Isolation
Layer 1: `TenantDataSourceManagerService.getCurrentTenantDataSource()`.
Layer 2: Every read/join/lock/upsert/soft-delete binds `gym_id = $1::uuid` from `TenantContextService.getGymId()`; read join matches `s.gym_id = o.gym_id`.

## 8. Auth, RBAC, Self-Mod Ban & Escalation Defense
- `@Roles(UserRole.ADMIN)` + `@ApiBearerAuth('jwt')` + missing actor `401`.
- Self-modification guard: `staff.id === actor.userId || staff.user_id === actor.userId` -> `403 PERMISSIONS.SELF.MODIFICATION_FORBIDDEN`.
- Protected role guard: targeting `ADMIN` or `SUPERADMIN` staff -> `403 PERMISSIONS.ROLE.PROTECTED`.
- Cross-tenant or missing staff -> `404 PERMISSIONS.STAFF.NOT_FOUND`.

## 9. Secrets & PII Handling
Zero secrets stored in permission tables; logs emit only `requestId`, `gymId`, and `error.name`.

## 10. URL & Injection Safety
100% parameterized SQL (`$1::uuid`), UUID format guard on `:staffId`, zero dynamic SQL identifiers.

## 11. Transactions, Locking & Concurrency
`UnitOfWorkService.execute()` wraps `FOR SHARE` on `staff` + sorted `FOR UPDATE` on `tenant_staff_permission_overrides` + `ON CONFLICT` upsert / soft-delete + `audit_logs` + `events_outbox` inside one `TENANT_DB` transaction.

## 12. Idempotency (Rule 103)
`PATCH :staffId` and `POST :staffId/reset` require UUIDv4 `Idempotency-Key` (`X-Idempotency-Key` accepted). Exact retry replays with `X-Cache: IDEMPOTENCY_HIT`; changed payload returns `409 Conflict`.

## 13. Events & Immutable Audit Trail
Emits `PERMISSIONS.STAFF.OVERRIDE_UPDATED` and `PERMISSIONS.STAFF.RESET` (registered in `src/core/event-registry.constants.ts`) + immutable `audit_logs` with `old_value` and `new_value`.

## 14. Caching & Invalidation (Rule 106)
GET endpoints cache per-gym keys (`role-defaults`, `staff-overrides`, TTL 300s). Invalidation runs strictly inside `session.onAfterCommit(...)`.

## 15. Timezone & Timestamps
UTC `timestamptz` columns; `deleted_at` soft-delete on overrides only (`audit_logs` and `events_outbox` remain immutable).

## 16. RAG Projection (Rule 117)
Both GET endpoints expose local Markdown projections via `@RagResponse(...)`.

## 17. Error Handling & Envelope Parity
Typed `HttpException` subclasses using `HttpStatus` enum, `PERMISSIONS.*.*` error codes, and `i18n` keys; zero raw SQL or stack leaks.

## 18. Localization (Rule 107)
Co-located `permissions-management-locales/{en,hi}/*.json` merged into `dist/locales/{en,hi}.json`.

## 19. Rule 0I 5-Gate Qualification
- Gate 1: 1 canonical route `/frontend_admin/admin_security/security_permissions_management`.
- Gate 2: Cohesive RBAC permission overrides lifecycle (`tenant_role_permission_overrides` + `tenant_staff_permission_overrides`).
- Gate 3: 19 production `.ts` files (17 source + 2 migrations) — inside `5–20` target.
- Gate 4: Standalone NestJS DI harness + 8-state catalog + Jest specs.
- Gate 5: Zero sibling imports, zero `.forRoot()`, zero barrels.

## 20. Test Coverage Map
Contract spec (module isolation, RBAC, `@Idempotent()`, 19-key allowlist, 8-state catalog) + service spec (self-mod `403`, protected-role `403`, cross-tenant `404`, invalid UUID `400`, catalog merge, `afterCommit` cache invalidation, DB error `500`, RAG).

## 21. Known Gaps & Deferred Runtime
- `FCR-009`..`FCR-012` logged (FE `/api/v1`, uppercase enum parity, MSW reset parity, `superadmin-team` catalog seed expansion for `RECEPTIONIST` + 19 keys).
- Live Redis unavailable locally (`REDIS_ENABLED=false`).
- External Python E2E / Selenium omitted per user instruction.

## 22. Revision History
- `1.0.0` (2026-12-23): Implemented full submodule + forward migration `1766480880000` for per-staff overrides.
- `1.0.1` (2026-12-29, Unit 44 Combined Verification): Added `@Header('Cache-Control', 'no-store')` on both GET endpoints + metadata assertions in `contract.spec.ts`; verified live `smart_gym_master` (3 tables, `catalogCrossRows=0` pending `FCR-012` seed) and `smart_gym_tenant_audit_disposable` (`ON CONFLICT` upsert, soft-delete reset, `events_outbox` + `audit_logs`, `crossTenantLeaked=false`, rolled back).
