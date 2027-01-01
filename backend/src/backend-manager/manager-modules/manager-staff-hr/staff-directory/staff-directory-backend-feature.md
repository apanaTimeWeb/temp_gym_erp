---
role: manager
domain: manager-staff-hr
submodule: staff-directory
route_prefix: /api/v1/manager/hr
owned_tables: []
core_slots: 5/7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Backend Feature Specification — `staff-directory`

## 1. Module Purpose
Manages branch staff/trainer profiles, KYC-protected onboarding/updates, soft-deletion, and read-only monthly staff attendance lookup.

## 2. Owned Lifecycle & Scope
Owns all 6 `/api/v1/manager/hr/staff*` routes. Payroll and ledger endpoints remain owned by sibling `payroll-and-ledger`.

## 3. API Routes (Exact 1:1 Ownership)
3 GETs (`staff`, `staff/:staffId/attendance`, `staff/:id`, all supporting `?format=rag`) + 3 `@Idempotent()` mutations (`POST /staff`, `PATCH /staff/:id`, `DELETE /staff/:id`).

## 4. DTO & Validation Rules
Validated via `ValidationPipe(transform, whitelist, forbidNonWhitelisted)`: UUIDs, `YYYY-MM`, email, phone length (7–20 digits normalized), integer minor-unit salary, allowlisted gender/salaryType/paymentCycle.

## 5. Authorization & RBAC
Class-level `@Roles(UserRole.MANAGER)` + `@ApiBearerAuth('jwt')` + explicit actor checks (`401`).

## 6. Multi-Tenancy & DB Isolation
All reads/locks/updates/deletes predicate `gym_id`, `primary_branch_id` (or `branch_id` on `branch_staff`/`payrolls`/`ledger_entries`/`attendance_records`), and `deleted_at IS NULL`.

## 7. KYC Encryption & Zero Plaintext Leakage (Rule 53)
`aadhaar`, `panNumber`, `bankAccountNumber`, and `upiId` are encrypted via `AesEncryptionService.encrypt()` (AES-256-GCM) before PG storage. Plaintext KYC is redacted (`[REDACTED]`) before `idempotency_keys` hashing/storage and omitted from `events_outbox`, `audit_logs`, JSON responses, and RAG Markdown.

## 8. Safe Read Projections
`GET /staff` and `GET /staff/:id` return boolean flags (`hasAadhaar`, `hasPan`, `hasBankAccount`, `hasUpiId`) instead of raw ciphertext or decrypted values.

## 9. Idempotency (Rule 103)
All 3 mutations enforce durable PG `IdempotencyService.executeOnce` with `x-cache: IDEMPOTENCY_HIT` replay header.

## 10. Database Ownership (Rule 39A)
Zero own DDL/migrations. Inserts primary `branch_staff` junction row alongside `staff` inside `UnitOfWork`.

## 11. Concern-Split Repositories (Rule 7)
- `ManagerStaffDirectoryReadRepository`
- `ManagerStaffDirectoryWriteRepository`

## 12. Coupling & Isolation (Rule 0A.2)
Zero sibling imports, zero barrels, zero `forRoot()`, `5/7` core slots consumed.

## 13. Error Handling & Safe Leakage Prevention
Typed `401/400/404/409/500` exceptions; PG `23505` -> `409 STAFF.DIRECTORY.DUPLICATE_EMAIL`; zero raw SQL/stack leakage.

## 14. Known Contract Gaps
- `CONTRACT_MISSING`: `staff.documents` upload/storage table does not exist in `TENANT_DB`.
- `CONTRACT_MISSING`: `emergency_contact.relation` column does not exist on `staff`.

## 15. Soft-Delete Semantics (Rule 29)
`DELETE /staff/:id` sets `deleted_at = now()` and `status = 'INACTIVE'`; never hard-deletes historical staff rows referenced by payroll/ledger/attendance FKs.

## 16. Partial Update Safety
`PATCH /staff/:id` updates only explicitly supplied fields; omitting KYC fields preserves existing encrypted columns untouched.

## 17. Events & Audit
Registers & emits `STAFF.MEMBER.{CREATED,UPDATED,DELETED}` with zero PII alongside redacted `AuditLogEntity`.

## 18. Rate Limiting
`AUTHENTICATED_READ` on 3 GETs, `AUTHENTICATED_WRITE` on 3 mutations.

## 19. Localization (EN / HI)
Co-located `staff-directory-locales/{en,hi}/manager-staff-directory-{messages,errors}.json`.

## 20. Test & Harness Coverage
Unit/contract specs, 8-state scenario catalog, and isolated harness under `staff-directory-tests/`. Live PG/Redis tests `DEFERRED_TO_HOST_RUNTIME`.

## 21. RAG Projections (Rule 117)
All 3 GET routes mask member/staff email & phone PII in Markdown projections.

## 22. Versioning & History
Created as Unit 31 (final unit) of `backend-manager`. Completes `2/2` in `manager-staff-hr` and `31/31` in `backend-manager`.
