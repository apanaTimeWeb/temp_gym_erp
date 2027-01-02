---
submodule: account-overview
role: member
domain: member-account
db_plane: TENANT_DB
tenancy_scope: GYM_SCOPED
api_base: /api/v1/member
status: repaired_unit_2
version: 1.0.0
---

# `account-overview` — Backend Feature Specification (22 Sections)

## 1. Identity & Purpose
Self-service Member Portal backend offering dashboard KPIs, memberships, attendance history, daily QR check-in, bookings/plans, payments, and safe profile updates.

## 2. 1:1 Frontend Pairing
Pairs with `frontend/src/app/frontend_member/` (FE Units 5–10).

## 3. Role & Plane Purity
`member` / `TENANT_DB` (`GYM_SCOPED`), strictly scoped to `m.user_id = actor.userId`.

## 4. Endpoints & Verbs
6 GET routes (`dashboard`, `membership`, `attendance`, `bookings`, `payments`, `profile`) + 2 write routes (`POST attendance/qr-checkin`, `PATCH profile`).

## 5. Authentication & RBAC
`@Roles(UserRole.MEMBER)` + `@ApiBearerAuth('jwt')` + rate limits (`AUTHENTICATED_READ` / `AUTHENTICATED_WRITE`).

## 6. DTO Validation
`UpdateMemberSelfProfileDto` (bounds + ABO `bloodGroup` regex allowing empty string) & `MemberQrCheckInDto` with Swagger `@ApiPropertyOptional`.

## 7. Response Envelope & Request Correlation
Canonical `ApiSuccess<T>` / `ApiFailure` with real `TenantContextService.getRequestId()`.

## 8. Persistence & DDL Ownership
Zero duplicate DDL; reads/writes authorized same-DB tenant tables with `gym_id` + `deleted_at IS NULL` on every table and `JOIN`.

## 9. Migrations
None required in this submodule.

## 10. Transactions & Concurrency
`UnitOfWorkService` wraps both `qrCheckIn` (row-locked `members FOR UPDATE`) and `updateProfile`.

## 11. Security & Privacy
Zero cross-member access (derived solely from JWT `userId` + `gymId`). RAG projections mask `email` & `phone`.

## 12. Money & Currency Rules
Preserves integer minor units (`totalMinor`, `paidMinor`, `dueMinor`, `amountMinor`, `gstMinor`, `discountMinor`) + ISO-4217 `currency`.

## 13. Timezone Rules
Computes branch-local `today` and `monthStart` via validated IANA `branch_timezone` (fallback `Asia/Kolkata`).

## 14. Domain Events & Audit Logs
Emits `MEMBER.ATTENDANCE.QR_CHECKED_IN` and `MEMBER.PROFILE.UPDATED` + redacted `audit_logs` inside TX.

## 15. Localization (EN/HI)
Co-located `account-overview-locales/{en,hi}/member-account-overview-{errors,messages}.json`.

## 16. Idempotency Classification (Rule 103)
`POST attendance/qr-checkin` is naturally idempotent per `(gym, member, branchDate)` under `FOR UPDATE`. `PATCH profile` is naturally idempotent field assignment.

## 17. File Ceiling & Rule 75 Compliance
All files sit strictly under Rule 75 limits (replaced old `360L` monolithic service).

## 18. Isolation & Sibling Firewall
Zero sibling imports; `required-core-contracts.json` uses 6/7 slots.

## 19. Error Handling
Typed `MemberAccountOverviewProfileNotFoundException` & `MemberAccountOverviewAuthRequiredException` using `HttpStatus.*`.

## 20. Standalone Harness & Fixtures
8-state catalog (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`).

## 21. Portability
Verified isolated via `contracts/core-contracts.stub.ts` and `contracts/required-core-contracts.json`.

## 22. Deliverables & Verification Status
CQRS-Lite controllers, split query/command services, split read/write repos, mapper + RAG mapper, EN/HI locales, 8-state harness, and Jest tests delivered.
