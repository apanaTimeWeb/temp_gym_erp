---
role: manager
domain: manager-staff-hr
submodule: payroll-and-ledger
route_prefix: /api/v1/manager/hr
owned_tables: []
core_slots: 4/7
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Backend Feature Specification — `payroll-and-ledger`

## 1. Module Purpose
Handles branch staff payroll runs, payment status updates, salary advances, FIFO due settlements, HR summary KPIs, and chronological immutable double-entry staff ledgers.

## 2. Owned Lifecycle & Scope
Owns 10 endpoints on `/api/v1/manager/hr/{payrolls,summary,ledger}/*`. Staff directory and staff attendance endpoints stay in sibling `staff-directory`.

## 3. API Routes (Exact 1:1 Ownership)
4 GET routes (`payrolls`, `payrolls/:id`, `summary`, `ledger/:staffId`, all supporting `?format=rag`) + 6 `@Idempotent()` mutations (`payrolls/generate`, `payrolls`, `payrolls/:id`, `payrolls/:id/status`, `ledger/advance`, `ledger/paydue`).

## 4. DTO & Validation Rules
Validated via `ValidationPipe(transform, whitelist, forbidNonWhitelisted)`: UUIDs, `YYYY-MM` period month, integer minor units (`>= 0`, `>= 1` on payments), bounded search/notes/paymentMode strings.

## 5. Authorization & RBAC
Class-level `@Roles(UserRole.MANAGER)` + `@ApiBearerAuth('jwt')` + explicit actor checks (`401`).

## 6. Multi-Tenancy & DB Isolation
Reads `gymId`/`branchId` strictly from `TenantContextService`. All SQL queries predicate `gym_id`, `branch_id` (or `primary_branch_id` on `staff`), and `deleted_at IS NULL` where soft-deletable.

## 7. Double-Entry Ledger Integrity (Rule 119)
Reuses canonical Chart of Accounts codes (`CASH_BANK`, `STAFF_PAYABLE`, `STAFF_ADVANCE`, `SALARY_EXPENSE`) and posts balanced `DEBIT = CREDIT` pairs inside `ledger_entries` sharing `journal_id`.

## 8. Payroll Invariants (Rule 109)
Always satisfies DB CHECK `pending_minor = total_minor - paid_minor` with `paid_minor <= total_minor` and safe integer bounds.

## 9. Idempotency (Rule 103)
All 6 mutations enforce durable PG `IdempotencyService.executeOnce` with `x-cache: IDEMPOTENCY_HIT` replay header and `409` on payload mismatch.

## 10. Database Ownership (Rule 39A)
Zero own DDL/migrations. Uses parameterized SQL against authoritative `backend-admin` tables with zero sibling entity imports.

## 11. Concern-Split Repositories (Rule 7)
- `ManagerPayrollAndLedgerReadRepository`
- `ManagerPayrollAndLedgerPayrollWriteRepository`
- `ManagerPayrollAndLedgerLedgerWriteRepository`

## 12. Coupling & Isolation (Rule 0A.2)
Zero sibling imports, zero barrels, zero `forRoot()`, `4/7` core slots consumed.

## 13. Error Handling & Safe Leakage Prevention
Typed `401/400/404/409/500` exceptions; PG `23505` -> `409 PAYROLL.RECORD.ALREADY_EXISTS`; never fakes zeros on DB failure.

## 14. Known Contract Gaps
- `CONTRACT_MISSING`: `TENANT_DB.payrolls` has no `tds`/`pf`/`esi`/`other` deduction columns — wire DTO returns honest `{ tds: 0, pf: 0, esi: 0, other: 0 }` with `netPayable = amount = total_minor`.
- `CONTRACT_MISSING`: Attendance-based payroll deduction formula is not defined in DB/contract.

## 15. FIFO Due Settlement
`POST /ledger/paydue` locks active pending payroll rows oldest-first (`ORDER BY period_month ASC, id ASC FOR UPDATE`), rejects `amount > totalOutstanding` (`400`), settles FIFO, records `staff_dues` (`SETTLED`), and posts balanced `DUE_PAID` journal.

## 16. Timezone Boundaries (Rule 71)
`GET /summary` anchors current `period_month` to `tenant_settings.business_timezone` (fallback `Asia/Kolkata`).

## 17. Events & Audit
Registers & emits `PAYROLL.RECORD.{CREATED,GENERATED,UPDATED}`, `STAFF_LEDGER.{ADVANCE.GIVEN,DUE.PAID}` with zero KYC/bank PII alongside redacted `AuditLogEntity`.

## 18. Rate Limiting
`AUTHENTICATED_READ` on 4 GETs, `AUTHENTICATED_WRITE` on 6 mutations.

## 19. Localization (EN / HI)
Co-located `payroll-and-ledger-locales/{en,hi}/manager-payroll-and-ledger-{messages,errors}.json`.

## 20. Test & Harness Coverage
Unit/contract specs, 8-state scenario catalog, and isolated harness under `payroll-and-ledger-tests/`. Live PG/Redis tests `DEFERRED_TO_HOST_RUNTIME`.

## 21. RAG Projections (Rule 117)
All 4 GET endpoints return clean minor-unit Markdown tables on `?format=rag`.

## 22. Versioning & History
Created as Unit 30 of `backend-manager`. Mounts new Tier 3 `ManagerStaffHrModule` in `BackendManagerModule`.
