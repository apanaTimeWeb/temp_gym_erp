---
submodule: "hr-staff-management"
role: "admin"
domain: "admin-hr"
module_version: "1.0.0"
database_target: "TENANT_DB"
tenant_scope: "GYM_SCOPED"
status: "SOURCE_COMPLETE_LOCAL_AND_PG_VERIFIED"
last_verified_date: "2026-12-23"
---

# `hr-staff-management` — Backend Feature Documentation (22 Sections)

## 1. Purpose & Business Scope
Manages tenant HR staff lifecycle (paginated directory, detail profile, create, update, soft-delete, bulk deactivate) and multi-branch assignments (`branch_staff`), preserving strict Finance boundary (`advanceSalary`, `currentDue` read-only) and AES-256-GCM PII encryption.

## 2. File Inventory & Rule 75 Ceilings
22 production `.ts` files (`20` source + `2` migrations), below `>25` mandatory split limit, all inside Rule 75 ceilings.

## 3. Canonical Route Ownership (1:1 Parity)
| Method | Path | Controller | SLA | Idempotency |
|---|---|---|---|---|
| GET | `/api/v1/admin/hr/staff` | `QueryController.fetchStaff` | TIER_2 (200ms) | No (`?format=rag`) |
| GET | `/api/v1/admin/hr/staff/:id` | `QueryController.fetchStaffById` | TIER_2 (200ms) | No (`?format=rag`) |
| POST | `/api/v1/admin/hr/staff` | `CommandController.createStaff` | TIER_2 (200ms) | Yes (UUIDv4) |
| PATCH | `/api/v1/admin/hr/staff/:id` | `CommandController.updateStaff` | TIER_2 (200ms) | Yes (UUIDv4) |
| DELETE | `/api/v1/admin/hr/staff/:id` | `CommandController.deleteStaff` | TIER_2 (200ms) | Yes (UUIDv4) |
| POST | `/api/v1/admin/hr/staff/bulk-deactivate` | `CommandController.bulkDeactivateStaff` | TIER_2 (200ms) | Yes (UUIDv4) |

## 4. Request/Response Contract
Returns masked `StaffWire` with integer minor-unit `salary`, `advanceSalary`, `currentDue`, ISO-4217 `currency`, `status`, `salaryType`, and `PaginationMeta` on list.

## 5. Validation & Bounds
Strict `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`). Rejects Finance fields (`advanceSalary`, `currentDue`), client `gymId`, invalid UUIDs, Feb-30 civil dates, `limit > 100`, `bulk > 100`, and negative/float salaries.

## 6. Database Placement & Migrations
- `1766478480000-AdminHrStaff-CreateStaffAndBranchStaff.ts` (existing, untouched).
- `1766480940000-AdminHrStaff-AddProfileAndPiiColumns.ts` (new forward additive migration adding 13 typed columns, 2 CHECK constraints, 2 indexes).

## 7. Multi-Tenancy Isolation
All reads, joins (`b.gym_id = s.gym_id`, `sa.gym_id = s.gym_id`, `sd.gym_id = s.gym_id`), branch validations, locks, writes, and deletes bind `gym_id` from `TenantContextService.getGymId()`.

## 8. Auth, RBAC & Field Permissions
`@Roles(UserRole.ADMIN)` + `@ApiBearerAuth('jwt')` + missing actor `401`. `advanceSalary` and `currentDue` are forbidden on writes (`400`).

## 9. PII Encryption & Masking (Rules 35, 43, 53)
`aadhaar`, `bankAccountNumber`, `upiId`, and `panNumber` are encrypted at rest (`*_encrypted`), returned strictly masked (`••••XXXX` / `••••@handle`), preserved on echoed masked placeholder, hashed with SHA-256 in `idempotency_keys`, and scrubbed to `[REDACTED]` in `audit_logs`. `temporaryPassword` is never persisted in `TENANT_DB.staff`.

## 10. Injection & Mass-Assignment Safety
Allowlisted `STAFF_SORT_COLUMN_MAP`, 100% parameterized SQL, strict DTO whitelist.

## 11. Transactions, Locking & Concurrency
`UnitOfWorkService.execute()` wraps staff write + `branch_staff` sync + `audit_logs` + `events_outbox` atomically; `pessimistic_write` lock on updates; unique partial indexes mapped to `409 Conflict`.

## 12. Idempotency (Rule 103)
All 4 mutation routes require UUIDv4 `Idempotency-Key`; replay emits `X-Cache: IDEMPOTENCY_HIT`; altered payload returns `409`.

## 13. Events & Immutable Audit Trail
Registers & emits `HR.STAFF.CREATED`, `HR.STAFF.UPDATED`, `HR.STAFF.DELETED`, `HR.STAFF.BULK_DEACTIVATED`.

## 14. Caching & Invalidation (Rule 106)
List query caches masked payload (TTL 120s); detail cache key invalidated in `onAfterCommit`.

## 15. Dates & Multi-Currency (Rules 71, 109, 124)
Strict civil ISO calendar validation (`parseCivilIsoDate`) rejecting Feb-30 rollover; integer minor units + ISO-4217 `currency`.

## 16. RAG Projection (Rule 117)
Both GET endpoints expose local PII-masked Markdown projections (`maskEmail`, `maskPhone`).

## 17. Error Handling & Envelope Parity
10 typed `HttpException` subclasses (`HR_STAFF.*.*`) with `HttpStatus` enum and zero raw SQL leaks.

## 18. Localization (Rule 107)
Co-located `staff-management-locales/{en,hi}/*.json` merged into `dist/locales/{en,hi}.json`.

## 19. Rule 0I 5-Gate Qualification
1 route, 1 cohesive staff+branch_staff lifecycle, 22 production `.ts` files (`<=25`), standalone harness, zero sibling imports.

## 20. Test Coverage Map
Contract spec (DI isolation, RBAC, `@Idempotent()`, Finance field ban, DTO bounds, 8-state catalog) + service spec (PII encrypt/mask/preserve, join-date Feb-30 reject, cross-tenant `404`, duplicate `409`, `afterCommit` cache invalidation, RAG masking, DB error `500`).

## 21. Known Gaps & Deferred Runtime
- `FCR-013`..`FCR-016` logged in `backend/FRONTEND_CHANGE_REQUIRED.md`.
- Live Redis unavailable (`REDIS_ENABLED=false`).
- External Python E2E / Selenium omitted per user instruction.

## 22. Revision History
- `1.0.0` (2026-12-23): Implemented full HR staff CRUD + forward migration `1766480940000`.
