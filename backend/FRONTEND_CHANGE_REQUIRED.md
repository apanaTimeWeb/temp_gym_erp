# Frontend Change Required

> **Phase 1–3 Alignment Status (`2026-12-24`, `CP-048`, runtime excluded):**
> - **Phase 1 (`TenantStaffPermissionOverrideEntity`):** **RESOLVED** — registered in `backend/src/database/tenant-entities.registry.ts` (`60` TENANT_DB entities, `71` migrations).
> - **Phase 2 (5 schema gaps):** **RESOLVED** — additive reversible migrations + entities + owning repository/mapper updates verified on disposable PostgreSQL (`MIGRATIONS_APPLIED=71`, `UNDO_6_ADDITIVE_MIGRATIONS=OK`, `CLEANED_DISPOSABLE_DBS=true`): `FCR-142` (`equipment`), `FCR-144` (`staff_ratings`), `FCR-145` (`members.added_by`), `FCR-157` (`payments.subscription_id` & `payments.plan_id` + `unattributedRefundsMinor`), `FCR-169` (`store_orders.method` & `store_products.category`).
> - **Cross-role RBAC catalog (`FCR-012`):** **RESOLVED** — `RECEPTIONIST` + 19 tenant staff keys added idempotently to `superadmin-team-management.constants.ts`.
> - **Phase 3A — All `/api/v1` URL prefixes, legacy paths & async export routes (`45/45` `url_config.ts`, `adminMockHandlers.ts`, `31` mocks, `24` URL contract tests):** **RESOLVED** (`50/50` Vitest URL contract files, `170/170` tests passed). Covers `FCR-001, 005, 009, 013, 017, 021, 025, 029, 033, 037, 041, 045, 049, 053, 057, 061, 065, 069, 073, 077, 081, 085, 089, 093, 096, 097, 101, 105, 109, 113, 117, 120, 121, 123, 124, 127, 128, 130, 131, 132, 134, 135, 139, 143, 147, 150, 152, 153, 155, 159, 163, 167, 171, 173`.
> - **Phase 3B — Zod boundary schemas (`currency`/`*Minor`/`nullable`/SSRF webhook/password-unchanged/phone-digits/masked-PII), `data-testid`, hardcoded badge removal & honest flags:** **RESOLVED** for runtime compatibility across `FCR-002, 003, 004, 006, 007, 010, 014, 015, 018, 019, 020, 022, 026, 027, 030, 031, 034, 038, 039, 042, 043, 047, 051, 054, 055, 059, 071, 074, 075 (nullable dates/draft KPI), 078 (`readAt`), 088 (`202 QUEUED`), 090, 092, 098, 099, 102, 106, 107, 110, 111, 114, 115, 118, 122, 125, 129, 133, 136, 137, 141, 149, 156, 161, 164, 165 (masked-phone link guard on store orders), 168, 172`.
> - **Honest Remaining Non-Blocking Cleanup (deferred, not fabricated):**
>   - **RESOLVED in `CP-049` (Enterprise Cleanup):**
>     - **Bucket 1 (Mock UUIDv4s):** ALL `56/56` `MockFixtures*.ts` files migrated to deterministic RFC 4122 UUIDv4s (`197` tokens, `179` files updated, `FIXTURES_WITH_NON_UUID=0`). `store_orders` fixture + filter/handler now carry canonical `orderNumber: 'ORD-1001..1006'`. All `89` regression Vitest files brought back to green (`89/89` passed: `45 + 37 + 7`, zero regressions).
>     - **Bucket 2 (`finance_summary`):** Removed dead unused `paymentsBase` & `pendingDues` keys and aligned `expenses` to `/api/v1/admin/finance/expenses/fetchExpenses`.
>     - **Bucket 3 & 4 (Query params, masking, & docs):** Added canonical `branchId?: string` (deprecated `gymId` alias kept for compat) on `FCR-023` & `FCR-075`, pagination & `branchId` on `FCR-079`, masked phone/email in `sales_pending_payments` (`FCR-165`) and `communication_whatsapp_campaigns` (`FCR-083`), nullable/redacted JSDoc on `FCR-174`, and contract JSDocs on `FCR-126, 146, 148, 151, 154, 158`.
>   - **RESOLVED in `CP-050` (4 `billing_subscription_*` leaves strict 1:1 refactor — `FCR-036, 100, 104, 108`):**
>     - `billing_subscription_invoices` (`FCR-100`): strictly **1** owned endpoint (`fetchInvoices`); deleted unused mutations hook & dead `*KPIs.tsx`.
>     - `billing_subscription_payment_methods` (`FCR-036`): strictly **3** owned endpoints (`fetchPaymentMethods`, `setDefaultPaymentMethod`, `removePaymentMethod`); deleted dead `*KPIs.tsx`.
>     - `billing_subscription_plans` (`FCR-104`): strictly **2** owned endpoints (`fetchPlans`, `upgradePlan`); deleted dead `*KPIs.tsx`, fixed `admin_billing_subscription_plans.requestFailed` fallback key, restored missing/current plan upgrade guard, and removed duplicate loading/error banner in `AdminBillingSubscriptionPlansMain.tsx`.
>     - `billing_subscriptions_overview` (`FCR-108`): strictly **3** owned endpoints (`fetchSubscription`, `fetchKPIs`, `toggleAutoRenew`).
>     - Deleted **6** obsolete sibling-only test files, rewrote **16** test files for strict ownership, verified **`0` leftover sibling refs** across all 4 leaves, **`frontend npm run typecheck` = `0`**, and **`64/64` Vitest files (`153/153` tests) PASSED**.
>   - **Still honestly deferred (provider decision or runtime):**
>     - Outbound server-side WhatsApp Business API provider job (`FCR-083, 165` — requires real provider credentials; raw browser phone links already guarded/masked).
>     - Runtime verification (Redis `6379`, live JWT roundtrip, Selenium/E2E) excluded per user rule.

## Change FCR-001 — Add `/api/v1` prefix to `gyms_branches_directory` API endpoints

ID:                        FCR-001
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_branches_directory/config/admin_gyms_branches_directory.url_config.ts
Exact location:            ADMIN_GYMS_BRANCHES_DIRECTORY_API (`base`, `detail`, `detailPattern`)
Current frontend behavior: Calls `/admin/branches/fetchBranches` and `/admin/branches/:branchId` without `/api/v1`.
Required backend-compliant behavior: Calls `/api/v1/admin/branches/fetchBranches` and `/api/v1/admin/branches/:branchId` matching NestJS `setGlobalPrefix('api')` + URI versioning `defaultVersion: '1'` (`backend/src/main.ts`).
Architecture/security rule: Backend Rule 26 (URI API Versioning), Rule 38 (Canonical `/api/v1/{role}/{module}` route namespace), V6.4 Section 2A (no speculative unversioned compatibility aliases).
Required frontend change:  Update `ADMIN_GYMS_BRANCHES_DIRECTORY_API` literals to `/api/v1/admin/branches/fetchBranches`, `/api/v1/admin/branches/${id}`, and `/api/v1/admin/branches/:branchId`.
API contract impact:       Both branch GET endpoints; URL path prefix only.
UI/UX impact:              None.
Migration/compatibility:   Update MSW mock handlers and URL path-segment unit test in the same PR.
Blocking severity:         P0
Can backend proceed without this change: YES — backend is implemented canonically, but live FE-to-BE calls 404 until aligned (or proxied at host gateway).

## Change FCR-002 — Align `status` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-002
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_branches_directory/schemas/AdminGymsBranchesDirectorySchemas.ts
Exact location:            `branchSchema.status`, `branchStaffMemberSchema.status`, `branchStudentSchema.status`, `AdminGymsBranchesDirectoryTypes.ts`, `AdminGymsBranchesDirectoryConstants.ts`
Current frontend behavior: Validates lowercase `'active' | 'inactive'`, `'active' | 'on-leave'`, `'active' | 'expired'`.
Required backend-compliant behavior: Accepts canonical `SCREAMING_SNAKE_CASE` values emitted by backend Rule 95: `ACTIVE | INACTIVE` (branch), `ACTIVE | ON_LEAVE | INACTIVE` (staff), `ACTIVE | FROZEN | EXPIRED | INACTIVE` (members).
Architecture/security rule: Backend Rule 95 (Enum-Driven Entity States & Four-Way Enum Parity Gate), approved by project owner on 2026-12-23.
Required frontend change:  Update Zod schemas, TypeScript union types, badge style maps, filter `<option value>`, and MSW fixtures to match the backend `SCREAMING_SNAKE_CASE` enums 1:1.
API contract impact:       `status` query filter and `status` fields on branch, `staffList[]`, and `studentList[]`.
UI/UX impact:              None (display labels stay localized via `next-intl`).
Migration/compatibility:   Update unit tests and MSW mocks in the same PR.
Blocking severity:         P1
Can backend proceed without this change: YES — backend is deployed compliantly; frontend Zod validation rejects responses until aligned.

## Change FCR-003 — Consume API `currency` field instead of hardcoded `'INR'`

ID:                        FCR-003
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_branches_directory/components/card/AdminGymsBranchesDirectoryCard.tsx
Exact location:            `DEFAULT_BRANCH_CURRENCY_CODE` usage in `Card.tsx`, `DetailContent.tsx`, and `branchSchema` in `AdminGymsBranchesDirectorySchemas.ts`.
Current frontend behavior: Hardcodes `DEFAULT_BRANCH_CURRENCY_CODE = 'INR'` when formatting `branch.revenue`, `branch.expenses`, `item.amount` and omits `currency` in Zod schema.
Required backend-compliant behavior: Reads `branch.currency` and `item.currency` (ISO-4217 3-letter code returned by backend) when calling `AdminBranchesFormatCurrency(...)`.
Architecture/security rule: Backend Rule 109 (Multi-Currency Monetary Amounts & ISO-4217 pairing).
Required frontend change:  Add `currency: z.string().length(3)` to `branchSchema`, `branchRevenueItemSchema`, and `branchExpenseItemSchema`, and pass `branch.currency` / `item.currency` to `AdminBranchesFormatCurrency`.
API contract impact:       Additive `currency` field already returned by backend.
UI/UX impact:              Prevents wrong currency symbol if a branch operates in non-INR currency.
Migration/compatibility:   Backward compatible (Zod strips unknown keys until added).
Blocking severity:         P1
Can backend proceed without this change: YES — backend already returns `currency` on branch and line items.

## Change FCR-004 — Add `data-testid` attributes to Health Alerts & Compare links

ID:                        FCR-004
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_branches_directory/components/card/AdminGymsBranchesDirectoryCard.tsx
Exact location:            `<Link>` elements for `healthAlerts` and `comparison` inside `branches.map(...)`.
Current frontend behavior: Missing `data-testid` attributes on both card footer navigation links.
Required backend-compliant behavior: Expose stable `data-testid` values following `Rule 112` §9 so Python Selenium can verify link navigation without CSS/XPath fallbacks.
Architecture/security rule: Backend Rule 112 §9 & Rule 112A (Strict `data-testid` locators).
Required frontend change:  Add `data-testid="admin_gyms_branches_directory-card-health-alerts-${branch.id}"` and `data-testid="admin_gyms_branches_directory-card-compare-${branch.id}"`.
API contract impact:       None.
UI/UX impact:              None.
Migration/compatibility:   Unblocks `TC-GBD-003` in `selenium-coverage-ledger.json`.
Blocking severity:         P2
Can backend proceed without this change: YES — affects Selenium coverage only.

## Change FCR-005 — Add `/api/v1` prefix to `settings_management` API endpoints

ID:                        FCR-005
Frontend file:             frontend/src/app/frontend_admin/admin_settings/settings_management/config/admin_settings_management.url_config.ts
Exact location:            `ADMIN_SETTINGS_MANAGEMENT_API` (`fetchSettings`, `updateSettings`, `rolePermissions`)
Current frontend behavior: Calls `/admin/settings/fetchSettings`, `/admin/settings/updateSettings`, and `/admin/settings/roles-permissions` without `/api/v1`.
Required backend-compliant behavior: Calls `/api/v1/admin/settings/fetchSettings`, `/api/v1/admin/settings/updateSettings`, and `/api/v1/admin/settings/roles-permissions` matching NestJS `setGlobalPrefix('api')` + URI versioning `defaultVersion: '1'`.
Architecture/security rule: Backend Rule 26 (URI API Versioning), Rule 38 (Canonical `/api/v1/{role}/{module}` route namespace).
Required frontend change:  Prefix all 3 endpoint literals in `ADMIN_SETTINGS_MANAGEMENT_API` with `/api/v1`.
API contract impact:       URL path prefix only across all 3 endpoints.
UI/UX impact:              None.
Migration/compatibility:   Update MSW mock handlers and URL path tests in the same PR.
Blocking severity:         P0
Can backend proceed without this change: YES — backend is deployed canonically; live FE-to-BE requests 404 until prefixed (or gateway-rewritten).

## Change FCR-006 — Align `roles-permissions` role enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-006
Frontend file:             frontend/src/app/frontend_admin/admin_settings/settings_management/types/AdminSettingsManagementPermissionTypes.ts
Exact location:            `AdminSettingsRole`, `AdminSettingsRolePermissionSchema`, and `AdminSettingsRolePermissionReferenceSchema` in `schemas/AdminSettingsManagementSchemas.ts`
Current frontend behavior: Validates lowercase `'manager' | 'trainer' | 'receptionist'`.
Required backend-compliant behavior: Accepts canonical `SCREAMING_SNAKE_CASE` values emitted by backend Rule 95: `'MANAGER' | 'TRAINER' | 'RECEPTIONIST'`.
Architecture/security rule: Backend Rule 95 (Enum-Driven Entity States & Four-Way Enum Parity Gate), approved by project owner on 2026-12-23.
Required frontend change:  Update `AdminSettingsRole`, Zod enums, display casing labels, and MSW fixtures to uppercase enum literals.
API contract impact:       `roleDefaults[].role` and `gymOverrides[].role` on `GET /api/v1/admin/settings/roles-permissions`.
UI/UX impact:              None (render localized/formatted display label).
Migration/compatibility:   Update unit tests and MSW fixtures in the same PR.
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns canonical uppercase roles.

## Change FCR-007 — Align `integration.webhookUrl` Zod schema to HTTPS + public hostname

ID:                        FCR-007
Frontend file:             frontend/src/app/frontend_admin/admin_settings/settings_management/schemas/AdminSettingsManagementSchemas.ts
Exact location:            `AppIntegrationSettingsSchema.webhookUrl`
Current frontend behavior: Uses `z.string().url()`, permitting `http://`, `localhost`, or private/metadata URLs client-side.
Required backend-compliant behavior: Backend enforces HTTPS without embedded credentials and blocks loopback, private RFC1918, link-local/metadata, `.local`, and `.internal` hosts (`400 SETTINGS.URL.WEBHOOK_INVALID`).
Architecture/security rule: Backend Gate 4 #17 (SSRF defense).
Required frontend change:  Tighten client-side Zod validator to mirror HTTPS-only public webhook URLs for immediate form feedback.
API contract impact:       Validation strictness only.
UI/UX impact:              Faster inline validation message before submit.
Migration/compatibility:   None.
Blocking severity:         P1
Can backend proceed without this change: YES — backend fails closed regardless of FE validator.

## Change FCR-008 — Document secret-mask preservation & pending 2FA contract

ID:                        FCR-008
Frontend file:             frontend/src/app/frontend_admin/admin_settings/settings_management/components/app_integration/AdminSettingsManagementAppIntegration.tsx
Exact location:            `apiKey` and `razorpayWebhookSecret` form round-trips; 2FA read-only notice.
Current frontend behavior: Submits full section objects; `GET` returns masked preview (`••••••••last4` / `••••••••`).
Required backend-compliant behavior: Echoing `••••••••...` preserves existing encrypted ciphertext untouched; submitting `''` clears the stored secret; empty section objects `{ profile: {} }` return `400 SETTINGS.PAYLOAD.EMPTY`. Dedicated 2FA endpoints remain `CONTRACT_MISSING` (matches FE §18).
Architecture/security rule: Backend Rules 35, 43, 53 (secret encryption & masking) and Rule 0A (no invented endpoints).
Required frontend change:  Informational/UX alignment only — avoid clearing `razorpayWebhookSecret` unintentionally if user only edits another payment field.
API contract impact:       None.
UI/UX impact:              Optional helper text indicating masked secret is preserved when unchanged.
Migration/compatibility:   None.
Blocking severity:         P2
Can backend proceed without this change: YES — mask preservation is already implemented server-side.

## Change FCR-009 — Add `/api/v1` prefix to `security_permissions_management` API endpoints

ID:                        FCR-009
Frontend file:             frontend/src/app/frontend_admin/admin_security/security_permissions_management/config/admin_security_permissions_management.url_config.ts
Exact location:            `ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API` (`permissions`, `overrides`, `staff`, `reset`)
Current frontend behavior: Calls `/admin/permissions`, `/admin/permissions/overrides`, `/admin/permissions/:staffId`, and `/admin/permissions/:staffId/reset` without `/api/v1`.
Required backend-compliant behavior: Prefix all 4 literals with `/api/v1` matching NestJS `setGlobalPrefix('api')` + URI versioning `defaultVersion: '1'`.
Architecture/security rule: Backend Rules 26 & 38.
Required frontend change:  Update `ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API` to `/api/v1/admin/permissions*`.
API contract impact:       URL prefix only across all 4 endpoints.
UI/UX impact:              None.
Migration/compatibility:   Update MSW mock handlers and URL tests in the same PR.
Blocking severity:         P0
Can backend proceed without this change: YES — backend is deployed canonically.

## Change FCR-010 — Align `RoleType` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-010
Frontend file:             frontend/src/app/frontend_admin/admin_security/security_permissions_management/schemas/AdminSecurityPermissionsManagementSchemas.ts
Exact location:            `roleTypeSchema`, `RoleType` in `types/AdminSecurityPermissionsManagementTypes.ts`, `ROLE_OPTIONS` in `constants/AdminSecurityPermissionsManagementConstants.ts`
Current frontend behavior: Validates lowercase `'manager' | 'trainer' | 'receptionist'`.
Required backend-compliant behavior: Accepts canonical `SCREAMING_SNAKE_CASE` emitted by backend Rule 95: `'MANAGER' | 'TRAINER' | 'RECEPTIONIST'`.
Architecture/security rule: Backend Rule 95 (Enum Parity Gate), approved by project owner on 2026-12-23.
Required frontend change:  Align Zod enum, union type, filter options, and MSW fixtures to uppercase literals.
API contract impact:       `role` field on `GET /api/v1/admin/permissions`, `GET /api/v1/admin/permissions/overrides`, and `PATCH /api/v1/admin/permissions/:staffId`.
UI/UX impact:              None (display labels stay localized via `next-intl`).
Migration/compatibility:   Update unit tests and MSW mocks in the same PR.
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns canonical uppercase roles.

## Change FCR-011 — Align `:staffId` UUID fixture & idempotent reset behavior

ID:                        FCR-011
Frontend file:             frontend/src/app/frontend_admin/admin_security/security_permissions_management/mocks/fixtures/AdminSecurityPermissionsManagementMockFixtures.ts
Exact location:            `MOCK_ADMIN_PERMISSION_OVERRIDES[].staffId` and MSW reset handler (`AdminSecurityPermissionsManagementMockHandlers.ts:36-41`)
Current frontend behavior: Uses non-UUID IDs (`staff-1001`, `staff-1002`) and returns `404` when resetting a staff member with zero overrides.
Required backend-compliant behavior: Backend enforces RFC UUID `:staffId` (`400 PERMISSIONS.STAFF.INVALID_ID`), returns `404` only when staff is missing/other gym, and treats `POST /:staffId/reset` as idempotent `200 OK` (`data: null`) even if 0 overrides exist.
Architecture/security rule: Backend Rules 37, 98, 103.
Required frontend change:  Use UUID fixtures and align MSW reset response for valid staff with 0 overrides.
API contract impact:       Path ID format and idempotent reset status on 0 overrides.
UI/UX impact:              None.
Migration/compatibility:   Update mock tests in the same PR.
Blocking severity:         P2
Can backend proceed without this change: YES — backend already enforces strict UUID + idempotent reset.

## Change FCR-012 — Backend cross-role catalog seed gap (`superadmin-team`, non-FE)

ID:                        FCR-012
Owner file (backend):      backend/src/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-constants/superadmin-team-management.constants.ts
Exact location:            `PLATFORM_ROLE_CATALOG` & `PLATFORM_PERMISSION_CATALOG`
Current behavior:          Seeds `SUPERADMIN`, `ADMIN`, `MANAGER`, `TRAINER` (missing `RECEPTIONIST`) and 4 keys (`gyms.read`, `gyms.write`, `team.read`, `team.alerts.write`) — missing the 19 tenant staff keys (`members.*`, `finance.*`, `hr.*`, `attendance.*`, `reports.*`, `settings.*`, `store.*`).
Required behavior:         Expand `PLATFORM_ROLE_CATALOG` (add `RECEPTIONIST`) and `PLATFORM_PERMISSION_CATALOG` (add the 19 tenant staff keys + default role bindings) during `backend-superadmin` maintenance so `GET /api/v1/admin/permissions` returns full seeded matrices without fake fallbacks.
Architecture/security rule: Backend Rules 0A.2 (strict module write boundary — do not edit sibling `backend-superadmin` from `backend-admin` unit) & 0G-B #7.
Required change:           Owned by `superadmin-team/team-management` seed owner.
Blocking severity:         P1
Can this unit proceed without this change: YES — `security-permissions-management` reads real DB rows without inventing fake defaults.

## Change FCR-013 — Add `/api/v1` prefix to `hr_staff_management` API endpoints

ID:                        FCR-013
Frontend file:             frontend/src/app/frontend_admin/admin_hr/hr_staff_management/config/admin_hr_staff_management.url_config.ts
Exact location:            `ADMIN_HR_STAFF_MANAGEMENT_API` (`staffBase`, `staffGetOne`, `staffUpdate`, `staffDelete`, `bulkDeactivate`, `branchReference`)
Current frontend behavior: Calls `/admin/hr/staff*` and `/admin/branches/fetchBranches` without `/api/v1`.
Required backend-compliant behavior: Prefix all endpoint literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Architecture/security rule: Backend Rules 26 & 38.
Required frontend change:  Update `ADMIN_HR_STAFF_MANAGEMENT_API` URLs to `/api/v1/admin/...`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend is deployed canonically.

## Change FCR-014 — Consume additive `currency` and `status` fields on `staffSchema`

ID:                        FCR-014
Frontend file:             frontend/src/app/frontend_admin/admin_hr/hr_staff_management/schemas/AdminHrStaffManagementSchemas.ts
Exact location:            `staffSchema`
Current frontend behavior: Omits `currency` (ISO-4217) and `status` (`ACTIVE|ON_LEAVE|INACTIVE|TERMINATED`), formatting salaries implicitly as INR.
Required backend-compliant behavior: Read `currency` alongside `salary`, `advanceSalary`, `currentDue` (Rule 109) and `status` (Rule 95).
Blocking severity:         P1
Can backend proceed without this change: YES — backward compatible (Zod strips unknown fields until added).

## Change FCR-015 — Align `salaryType` enum casing to `SCREAMING_SNAKE_CASE`

ID:                        FCR-015
Frontend file:             frontend/src/app/frontend_admin/admin_hr/hr_staff_management/schemas/AdminHrStaffManagementSchemas.ts
Exact location:            `staffSchema.salaryType`
Current frontend behavior: Accepts `'Monthly' | 'Daily'`.
Required backend-compliant behavior: Backend emits canonical uppercase `'MONTHLY' | 'DAILY'` (Rule 95).
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 canonically.

## Change FCR-016 — Staff UUID fixtures & auth-invite password provisioning

ID:                        FCR-016
Frontend file:             frontend/src/app/frontend_admin/admin_hr/hr_staff_management/mocks/fixtures/AdminHrStaffManagementMockFixtures.ts
Exact location:            `MOCK_ADMIN_STAFF[].id` (`'s1'`, `'s2'`), `staffFormSchema.temporaryPassword`
Current frontend behavior: Uses non-UUID IDs in mocks and submits optional `temporaryPassword` on staff creation.
Required backend-compliant behavior: Backend requires RFC UUID `:id` (`400 HR_STAFF.ID.INVALID`), never persists `temporaryPassword` in `TENANT_DB.staff`, and emits `accountInviteRequested` on `HR.STAFF.CREATED` for downstream `backend-auth` provisioning.
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUID and zero plaintext password storage.

## Change FCR-017 — Add `/api/v1` prefix to `members_directory` API endpoints

ID:                        FCR-017
Frontend file:             frontend/src/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config.ts
Exact location:            `ADMIN_MEMBERS_DIRECTORY_API` (`branchReference`, `summary`, `list`, `detail`, `export`)
Current frontend behavior: Calls `/admin/members/*` and `/admin/branches/fetchBranches` without `/api/v1`.
Required backend-compliant behavior: Prefix all endpoint literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Architecture/security rule: Backend Rules 26 & 38.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/members/*`.

## Change FCR-018 — Align `status`, `gender`, and `expiryFilter` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-018
Frontend file:             frontend/src/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchemas.ts
Exact location:            `memberStatusSchema`, `adminMemberGenderSchema`, `AdminMembersExpiryFilter`, `AdminMembersDirectoryConstants.ts`
Current frontend behavior: Uses lowercase/titlecase `'active' | 'expired' | 'pending' | 'frozen'`, `'Male' | 'Female' | 'Other'`, and `'this_week' | 'this_month' | 'next_month' | 'expired' | 'custom' | 'all'`.
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` (Rule 95, Project Owner Decision #2): `ACTIVE | FROZEN | EXPIRED | INACTIVE | BLACKLISTED` (plus `PENDING` query filter = dues/pending subscription), `MALE | FEMALE | OTHER`, and `ALL | THIS_WEEK | THIS_MONTH | NEXT_MONTH | EXPIRED | CUSTOM`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces canonical enums.

## Change FCR-019 — Consume `currency`, `pendingAmountMinor`, `totalOutstandingMinor`, and `hasMixedCurrencies`

ID:                        FCR-019
Frontend file:             frontend/src/app/frontend_admin/admin_members/members_directory/components/kpis/AdminMembersDirectoryKPIs.tsx
Exact location:            `AdminMembersFormatCurrency(summary.totalOutstanding, undefined, locale)`, `Table.tsx:128`, `ProfileDrawer.tsx:212`, `AdminMembersDirectorySchemas.ts`
Current frontend behavior: Passes `undefined` as currency code (causing `AdminMembersFormatCurrency` to render `'—'`), and omits `currency` / `hasMixedCurrencies` in Zod schemas.
Required backend-compliant behavior: Add `currency`, `pendingAmountMinor`, `totalOutstandingMinor`, and `hasMixedCurrencies` to Zod schemas and pass `member.currency` / `summary.currency` to `AdminMembersFormatCurrency(...)`.
Architecture/security rule: Backend Rule 109 (Multi-Currency Monetary Amounts).
Blocking severity:         P1
Can backend proceed without this change: YES — backend already returns integer minor units + ISO-4217 `currency`.

## Change FCR-020 — Replace non-UUID mock member IDs (`'m1'`) with RFC UUIDs & remove hardcoded blacklist badge count

ID:                        FCR-020
Frontend file:             frontend/src/app/frontend_admin/admin_members/members_directory/components/toolbar/AdminMembersDirectoryToolbar.tsx
Exact location:            Line 89 (`12` hardcoded blacklist badge) and `AdminMembersDirectoryMockFixtures.ts` (`id: 'm1'`)
Current frontend behavior: Renders a hardcoded `12` badge on the Blacklist quicklink and uses non-UUID IDs (`m1`, `m2`, `m3`) in mocks.
Required backend-compliant behavior: Backend enforces RFC UUID `:id` (`400 MEMBERS_DIR.ID.INVALID`). Blacklist badge count belongs to Unit 6 (`members-blacklist-management`) summary endpoint rather than a hardcoded literal.
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUID and exposes real DB `isBlacklisted` flags on list/detail.

## Change FCR-021 — Add `/api/v1` prefix to `members_blacklist_management` API endpoints

ID:                        FCR-021
Frontend file:             frontend/src/app/frontend_admin/admin_members/members_blacklist_management/config/admin_members_blacklist_management.url_config.ts
Exact location:            `ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API` (`base`, `kpis`, `detail`, `remove`, `propagate`)
Current frontend behavior: Calls `/admin/blacklist*` without `/api/v1`.
Required backend-compliant behavior: Prefix all 5 URL builders/literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/blacklist*`.

## Change FCR-022 — Align `scope` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-022
Frontend file:             frontend/src/app/frontend_admin/admin_members/members_blacklist_management/schemas/AdminMembersBlacklistManagementSchemas.ts
Exact location:            `blacklistScopeSchema`, `blacklistFormSchema.scope`, `BLACKLIST_SCOPE_VALUES`, `BLACKLIST_SCOPE_OPTIONS`
Current frontend behavior: Uses lowercase `'global' | 'specific'`.
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` (`GLOBAL | SPECIFIC`, filter `ALL | GLOBAL | SPECIFIC`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 canonically.

## Change FCR-023 — Rename branch filter query param `gymId` to `branchId`

ID:                        FCR-023
Frontend file:             frontend/src/app/frontend_admin/admin_members/members_blacklist_management/types/AdminMembersBlacklistManagementTypes.ts
Exact location:            `AdminBlacklistQueryParams.gymId`
Current frontend behavior: Sends branch filter (`g1`, `g2`, ...) as `?gymId=...`.
Required backend-compliant behavior: Use `?branchId={uuid}` because `gymId` denotes the tenant ID in backend Multi-Tenancy. Backend currently treats query `gymId` strictly as a branch UUID alias inside the verified JWT tenant (never overrides tenant).
Blocking severity:         P1
Can backend proceed without this change: YES — alias is safely scoped inside JWT `gymId`.

## Change FCR-024 — Replace non-UUID mock IDs (`bl1`, `M1042`, `g1`) with RFC UUIDs

ID:                        FCR-024
Frontend file:             frontend/src/app/frontend_admin/admin_members/members_blacklist_management/mocks/fixtures/AdminMembersBlacklistManagementMockFixtures.ts
Exact location:            `MOCK_BLACKLIST` (`id`, `memberId`, `assignedGyms`)
Current frontend behavior: Uses synthetic non-UUID strings (`bl1`, `M1042`, `g1`).
Required backend-compliant behavior: Backend enforces RFC UUIDs for `:id`, `memberId`, and `SPECIFIC` branch UUIDs (`assignedGyms`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend strictly validates UUIDs.

## Change FCR-025 — Add `/api/v1` prefix to `billing_plans_catalog` API endpoints

ID:                        FCR-025
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_plans_catalog/config/admin_billing_plans_catalog.url_config.ts
Exact location:            `ADMIN_PLANS_API` (`getAll`, `getOne`, `create`, `updateContract`, `deleteContract`)
Current frontend behavior: Calls `/admin/plans/*` without `/api/v1`.
Required backend-compliant behavior: Prefix all endpoint literals with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/plans/*`.

## Change FCR-026 — Align `tier` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-026
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_plans_catalog/constants/admin_billing_plans_catalog.constants.ts
Exact location:            `TIERS`, `planSchema.tier`, `planFormSchema.tier`, `PlanFormValues.tier`
Current frontend behavior: Uses Title Case `'Bronze' | 'Silver' | 'Gold'`.
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` (`BRONZE | SILVER | GOLD`, filter `ALL`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 canonically.

## Change FCR-027 — Consume `currency`, `*Minor`, and `taxRateBps` (closes FE `ISSUE-038`)

ID:                        FCR-027
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_plans_catalog/schemas/AdminBillingPlansCatalogSchemas.ts
Exact location:            `planSchema`, `Grid.tsx` currency display
Current frontend behavior: Omits `currency` in Zod schema (`ISSUE-038`) and hardcodes `'INR'` in Grid.
Required backend-compliant behavior: Read `plan.currency`, `price*Minor`, `joiningFeeMinor`, and `taxRateBps` returned by backend (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns explicit `currency` and minor-unit fields.

## Change FCR-028 — Replace non-UUID mock plan IDs (`p1`, `p2`, `p3`) with RFC UUIDs

ID:                        FCR-028
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_plans_catalog/mocks/fixtures/AdminBillingPlansCatalogMockFixtures.ts
Exact location:            `MOCK_ADMIN_PLANS[].id`
Current frontend behavior: Uses `'p1'`, `'p2'`, `'p3'` and `p-demo-N`.
Required backend-compliant behavior: Backend enforces RFC UUIDs on `:id`, `updatePlan.id`, and `deletePlan.id`.
Blocking severity:         P2
Can backend proceed without this change: YES — backend strictly validates UUIDs.

## Change FCR-029 — Add `/api/v1` prefix to `billing_coupons_management` API endpoints

ID:                        FCR-029
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_coupons_management/config/admin_billing_coupons_management.url_config.ts
Exact location:            `ADMIN_COUPONS_API` (`base`, `kpis`, `branchReferences`, `detail`, `toggle`)
Current frontend behavior: Calls `/admin/coupons*` without `/api/v1`.
Required backend-compliant behavior: Prefix all 5 URL literals/builders with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/coupons*`.

## Change FCR-030 — Align coupon `type`, `status`, and `dateRange` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-030
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementConstants.ts
Exact location:            `COUPON_STATUS`, `COUPON_TYPE`, `COUPON_TYPE_OPTIONS`, `COUPON_STATUS_OPTIONS`, `COUPON_DATE_RANGE_OPTIONS`, and `couponTypeSchema` / `couponStatusSchema` in `schemas/AdminBillingCouponsManagementSchemas.ts`
Current frontend behavior: Uses lowercase `'percentage' | 'flat'`, `'active' | 'inactive' | 'expired'`, and `'all_time' | 'today' | 'this_week' | 'this_month' | 'custom'`.
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` per Rule 95 & Decision #2: `PERCENT | FLAT`, `ACTIVE | DISABLED | EXPIRED` (filter `ALL`), and `ALL_TIME | TODAY | THIS_WEEK | THIS_MONTH | CUSTOM`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 canonically.

## Change FCR-031 — Consume `currency`, `*Minor`, `hasMixedCurrencies`, nullable `usageLimit`, and real KPI `revenueLost`

ID:                        FCR-031
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_coupons_management/schemas/AdminBillingCouponsManagementSchemas.ts
Exact location:            `couponSchema` and `couponsKpiDataSchema` (plus `MOCK_COUPONS_KPI` in `mocks/fixtures/AdminBillingCouponsManagementMockFixtures.ts`)
Current frontend behavior: Omits `currency`, `discountValueMinor`, `discountPercent`, `minOrderAmountMinor`, `maxDiscountMinor`, `revenueLostMinor`, and `hasMixedCurrencies`; treats `usageLimit` as non-nullable integer; uses hardcoded `MOCK_COUPONS_KPI.revenueLost = 18450000`.
Required backend-compliant behavior: Read backend `currency` + integer minor-unit fields + `hasMixedCurrencies`, tolerate `usageLimit: null` for legacy unlimited rows, and display real `revenueLostMinor` aggregated from unreversed `TENANT_DB.coupon_redemptions` rows (Rule 109 & Rule 118). Note: FE form limits `code` to `max(20)` while DB column accepts `varchar(40)`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns explicit `currency`, minor units, and real redemption totals.

## Change FCR-032 — Replace non-UUID mock coupon & branch IDs (`c1`, `b1`) with RFC UUIDs

ID:                        FCR-032
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_coupons_management/mocks/fixtures/AdminBillingCouponsManagementMockFixtures.ts
Exact location:            `MOCK_COUPON_BRANCH_REFERENCES[].id` (`'b1'..'b4'`) and `MOCK_COUPONS[].id` / `assignedGyms` (`'c1'..'c6'`, `'b1'..'b4'`)
Current frontend behavior: Uses synthetic non-UUID IDs (`c1..c16`, `b1..b4`).
Required backend-compliant behavior: Backend enforces RFC UUIDs on `:id` and non-`"all"` `assignedGyms` branch IDs (`400 COUPONS.ID.INVALID` / `400 COUPONS.BRANCH_SCOPE.INVALID`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend strictly validates UUIDs.

## Change FCR-033 — Add `/api/v1` prefix to `billing_subscription_payment_methods` API endpoints

ID:                        FCR-033
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_payment_methods/config/admin_billing_subscription_payment_methods.url_config.ts
Exact location:            `ADMIN_SUBSCRIPTIONS_API` (`paymentMethods`, `setDefaultPaymentMethod`, `removePaymentMethod`)
Current frontend behavior: Calls `/admin/subscriptions/*` without `/api/v1`.
Required backend-compliant behavior: Prefix endpoint literals with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/subscriptions/{fetchPaymentMethods,setDefaultPaymentMethod,removePaymentMethod}`.

## Change FCR-034 — Align `paymentMethodType` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-034
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_payment_methods/constants/AdminBillingSubscriptionPaymentMethodsConstants.ts
Exact location:            `ADMIN_SUBSCRIPTIONS_PAYMENT_METHOD_TYPE_VALUES` and `paymentMethodTypeSchema` in `schemas/AdminBillingSubscriptionPaymentMethodsSchemas.ts`
Current frontend behavior: Uses lowercase `'card' | 'upi' | 'netbanking'`.
Required backend-compliant behavior: Backend emits canonical `SCREAMING_SNAKE_CASE` (`'CARD' | 'UPI' | 'NETBANKING'`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 canonically.

## Change FCR-035 — Replace non-UUID mock payment method IDs (`pm1`, `pm2`, `pm3`) with RFC UUIDs

ID:                        FCR-035
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_payment_methods/mocks/fixtures/AdminBillingSubscriptionPaymentMethodsMockFixtures.ts
Exact location:            `MOCK_PAYMENT_METHODS[].id` (`'pm1'`, `'pm2'`, `'pm3'`)
Current frontend behavior: Uses synthetic non-UUID IDs.
Required backend-compliant behavior: Backend enforces RFC UUID `id` on `setDefaultPaymentMethod` and `removePaymentMethod` (`400 PAYMENT_METHODS.ID.INVALID`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend strictly validates UUIDs.

## Change FCR-036 — Remove pre-split sibling subscription endpoints from `billing_subscription_payment_methods` leaf

ID:                        FCR-036
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api.ts
Exact location:            `fetchSubscription`, `fetchPlans`, `fetchInvoices`, `fetchKPIs`, `upgradePlan`, `toggleAutoRenew` (plus matching URL keys & MSW handlers)
Current frontend behavior: Retains pre-split sibling subscription endpoints inside the payment-methods leaf.
Required backend-compliant behavior: Keep strictly 3 payment-method endpoints (`fetchPaymentMethods`, `setDefaultPaymentMethod`, `removePaymentMethod`) in this leaf; sibling endpoints belong to their owning `admin_billing/*` submodules.
Blocking severity:         P2
Can backend proceed without this change: YES — backend mounts strictly the 3 owned routes with zero duplication.

## Change FCR-037 — Add `/api/v1` prefix to `attendance_dashboard` API endpoints

ID:                        FCR-037
Frontend file:             frontend/src/app/frontend_admin/admin_attendance/attendance_dashboard/config/admin_attendance_dashboard.url_config.ts
Exact location:            `ADMIN_ATTENDANCE_DASHBOARD_API` (`RECORDS`, `SUMMARY`, `TREND`, `BRANCH_REFERENCES`, `STAFF_RECORDS`, `STAFF_RECORD_BY_ID`, `STAFF_OPTIONS`)
Current frontend behavior: Calls `/admin/attendance/*` without `/api/v1`.
Required backend-compliant behavior: Prefix all 7 endpoint literals/builders with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/attendance/*`.

## Change FCR-038 — Align attendance enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-038
Frontend file:             frontend/src/app/frontend_admin/admin_attendance/attendance_dashboard/schemas/AdminAttendanceDashboardSchemas.ts
Exact location:            `attendanceStatusSchema`, `dateRangeFilterSchema`, `sessionType`, `checkInMethod`, `staffAttendanceRoleSchema`, `staffAttendanceShiftSchema`, `staffAttendanceStatusSchema` (and matching constants)
Current frontend behavior: Uses lowercase/titlecase literals (`'present'`, `'today'`, `'General'`, `'QR'`, `'Manager'`, `'Morning (06:00 - 15:00)'`, `'on-leave'`).
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` per Rule 95 & Decision #2: `PRESENT|ABSENT|LATE|ON_LEAVE`, `TODAY|YESTERDAY|THIS_WEEK|THIS_MONTH|LAST_MONTH|THIS_YEAR|CUSTOM`, `GENERAL|PT|CLASS`, `QR|MANUAL|BIOMETRIC`, `MANAGER|SENIOR_TRAINER|TRAINER|FRONT_DESK|MAINTENANCE`, `MORNING|EVENING|GENERAL`, role filter `ALL|MANAGER|STAFF`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 canonically.

## Change FCR-039 — Allow nullable `checkInTime` on `ABSENT` member rows and render masked `memberPhone`

ID:                        FCR-039
Frontend file:             frontend/src/app/frontend_admin/admin_attendance/attendance_dashboard/schemas/AdminAttendanceDashboardSchemas.ts
Exact location:            `adminAttendanceRecordSchema.checkInTime` & `memberPhone`
Current frontend behavior: Requires non-nullable ISO `checkInTime` even on `ABSENT` rows; mocks contain raw phone numbers.
Required backend-compliant behavior: Backend returns `checkInTime: null` when no punch exists (`ABSENT`) and masks `memberPhone` as `••••••XXXX` (Rule 35). Update schema to `attendanceTimeSchema.nullable()`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces privacy masking and honest null timestamps.

## Change FCR-040 — Replace non-UUID mock IDs (`a1`, `m1`, `b1`, `staff-1`, `sa-01`) with RFC UUIDs

ID:                        FCR-040
Frontend file:             frontend/src/app/frontend_admin/admin_attendance/attendance_dashboard/mocks/fixtures/AdminAttendanceDashboardMockFixtures.ts
Exact location:            `MOCK_ADMIN_ATTENDANCE_RECORDS` & `AdminAttendanceDashboardStaffMockFixtures.ts` (`MOCK_STAFF_REFERENCE_OPTIONS`, `MOCK_STAFF_ATTENDANCE_RECORDS`)
Current frontend behavior: Uses synthetic non-UUID IDs.
Required backend-compliant behavior: Backend enforces RFC UUIDs for `:id`, `branchId`, and `staffId` (`400 ATTENDANCE.ID.INVALID`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend strictly validates UUIDs.

## Change FCR-041 — Add `/api/v1` prefix to `finance_staff_ledger_management` API endpoints

ID:                        FCR-041
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_staff_ledger_management/config/admin_finance_staff_ledger_management.url_config.ts
Exact location:            `ADMIN_FINANCE_STAFF_LEDGER_API` (`staffBase`, `summary`, `ledger`)
Current frontend behavior: Calls `/admin/hr/*` without `/api/v1`.
Required backend-compliant behavior: Prefix URL literals with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/hr/summary` and `/api/v1/admin/hr/staff/:id/ledger` (and Unit 4 serves `/api/v1/admin/hr/staff`).

## Change FCR-042 — Align ledger `type` & `paymentMode` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-042
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_staff_ledger_management/schemas/AdminFinanceStaffLedgerManagementSchemas.ts
Exact location:            `ledgerEntrySchema.type` and `ADMIN_FINANCE_STAFF_LEDGER_MANAGEMENT_PAYMENT_MODE_VALUES`
Current frontend behavior: Uses Title Case (`'Salary Generated' | 'Salary Paid' | 'Advance Given' | 'Due Paid'`, `'Bank Transfer'`).
Required backend-compliant behavior: Backend emits canonical `SCREAMING_SNAKE_CASE` (`SALARY_GENERATED | SALARY_PAID | ADVANCE_GIVEN | DUE_PAID`, `CASH | BANK_TRANSFER | UPI | CHEQUE`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 canonically.

## Change FCR-043 — Consume `currency`, `*Minor` BIGINT strings, `hasMixedCurrencies`, and signed `balance`

ID:                        FCR-043
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_staff_ledger_management/schemas/AdminFinanceStaffLedgerManagementSchemas.ts
Exact location:            `ledgerEntrySchema` & `financeStaffLedgerSummarySchema`
Current frontend behavior: Omits `currency`, `*Minor` strings, `direction`, `journalId`, and `hasMixedCurrencies`; constrains `balance` and `openingBalance` to `.nonnegative()`.
Required backend-compliant behavior: Read `currency` / `hasMixedCurrencies` / `*Minor` strings (Rule 109) and allow signed negative `balance` when advances exceed accrued payroll.
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns exact BIGINT minor-unit strings and currency metadata.

## Change FCR-044 — Replace non-UUID mock staff/branch IDs (`s1`, `b1`) with RFC UUIDs & clarify `/admin/hr/staff` ownership

ID:                        FCR-044
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_staff_ledger_management/mocks/fixtures/AdminFinanceStaffLedgerManagementMockFixtures.ts
Exact location:            `MOCK_ADMIN_STAFF[].id`, `BRANCH_NAME_BY_ID`, and `fetchStaff` note
Current frontend behavior: Uses `'s1'`, `'b1'`, `'l1'` non-UUID strings; `fetchStaff` points to Unit 4's `/admin/hr/staff`.
Required backend-compliant behavior: Use RFC UUIDs for `:id` and `branchId` (`400 STAFF_LEDGER.ID.INVALID`). Backend keeps `GET /api/v1/admin/hr/staff` owned strictly by Unit 4 (`admin-hr/hr-staff-management`) without route duplication.
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUIDs and 1:1 route ownership.


## Change FCR-045 — Add `/api/v1` prefix to `finance_payments` API endpoints

ID:                        FCR-045
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config.ts
Exact location:            `ADMIN_FINANCE_PAYMENTS_API` (`paymentsBase`, `payments`, `summary`, `paymentsByMember`)
Current frontend behavior: Calls `/admin/finance/*` without `/api/v1`.
Required backend-compliant behavior: Prefix URL literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/finance/payments*`.

## Change FCR-046 — Align `method`, `paymentMode`, and `status` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-046
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsConstants.ts
Exact location:            `FINANCE_PAYMENT_METHODS`, `FINANCE_PAYMENT_METHOD_OPTIONS`, `FINANCE_PAYMENT_STATUS_OPTIONS`, and `paymentSchema.paymentMode` in `schemas/AdminFinancePaymentsSchemas.ts`
Current frontend behavior: Uses mixed-case methods (`'Cash'`, `'Card'`, `'NetBanking'`, `'All'`) and `paymentMode: 'ONLINE'`.
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` per Rule 95, Rule 118 & Decision #2: `method`/`paymentMode` = `CASH | UPI | CARD | BANK_TRANSFER | CHEQUE | ONLINE_GATEWAY` (filter adds `ALL`), `status` = `PENDING | PAID | COMPLETED | SETTLED | PARTIAL | FAILED | REVERSED | REFUNDED` (filter adds `ALL | DUE`).
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 & Rule 118 canonically.

## Change FCR-047 — Consume Rule 109 monetary metadata, `hsnCode`, `reversalJournalId`, nullable `memberId`, and masked PII

ID:                        FCR-047
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payments/schemas/AdminFinancePaymentsSchemas.ts
Exact location:            `paymentSchema`
Current frontend behavior: Omits `currency`, `amountMinor`, `feeMinor`, `gstAmountMinor`, `taxRateBps`, `discountMinor`, `reversalJournalId`, and `branchId`; uses snake_case `hsn_code`; expects non-nullable `memberId`, `paidAt`, and `member.email` (unmasked).
Required backend-compliant behavior: Consume canonical camelCase `currency`, `*Minor`, `taxRateBps`, `reversalJournalId`, `hsnCode`, nullable `memberId`/`paidAt`/`member.email` (masked as `r***@example.com`), and masked `member.phone` (`••••••3210`) per Rules 35 & 109.
Blocking severity:         P1
Can backend proceed without this change: YES — backward-compatible additions are already emitted by backend.

## Change FCR-048 — Replace non-UUID mock IDs (`p1`, `m1`) with RFC UUIDs & keep `/admin/finance/summary` in `finance-summary`

ID:                        FCR-048
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payments/mocks/fixtures/AdminFinancePaymentsMockFixtures.ts
Exact location:            Payment/member mock IDs and `ADMIN_FINANCE_PAYMENTS_API.summary` (`useAdminFinancePaymentsLogic.ts`)
Current frontend behavior: Uses non-UUID mock strings (`p1`, `m1`) and calls `/admin/finance/summary` alongside `fetchPayments`.
Required backend-compliant behavior: Use RFC UUIDs for `memberId` and `branchId` (`400 PAYMENTS.ID.INVALID`). Backend keeps `GET /api/v1/admin/finance/summary` strictly owned by sibling `admin-finance/finance-summary` (not duplicated inside `finance-payments`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUIDs and 1:1 route ownership.


## Change FCR-049 — Move legacy `finance_expenses` URL from `/admin/finance/payments/fetchExpenses` to `/api/v1/admin/finance/expenses/fetchExpenses`

ID:                        FCR-049
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_expenses/config/admin_finance_expenses.url_config.ts
Exact location:            `ADMIN_FINANCE_EXPENSES_API` (`expenses`, `summary`)
Current frontend behavior: Calls `/admin/finance/payments/fetchExpenses` (pre-split legacy path under `payments/`) and `/admin/finance/summary` without `/api/v1`.
Required backend-compliant behavior: Update `expenses` to `/api/v1/admin/finance/expenses/fetchExpenses` (strict 1:1 `finance-expenses` ownership; zero collision with `finance-payments`) and prefix `summary` with `/api/v1` (owned by sibling `finance-summary`).
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/finance/expenses*`.

## Change FCR-050 — Align `category`, `status`, and `paymentMode` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-050
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_expenses/constants/AdminFinanceExpensesConstants.ts
Exact location:            `EXPENSE_CATEGORIES`, `useAdminFinanceExpensesLogic.ts` (`expenseCategory` filter `'All'`), and `expenseSchema` (`paymentMode`, `status`)
Current frontend behavior: Sends Title Case categories (`'Rent'`, `'Utilities'`, etc.) and `'All'` sentinel.
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` per Rule 95 & Rule 118: `category` = `ALL | RENT | SALARIES | UTILITIES | EQUIPMENT | MARKETING | MAINTENANCE | SUPPLIES | OTHER`, `status` = `ALL | DRAFT | PENDING | APPROVED | REJECTED`, `paymentMode` = `CASH | UPI | CARD | BANK_TRANSFER | CHEQUE | ONLINE_GATEWAY`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces Rule 95 canonically and matches existing mixed-case DB rows via `UPPER(category)`.

## Change FCR-051 — Consume Rule 109/118 BIGINT totals, `currency`, `hasMixedCurrencies`, and nullable `recordedBy`

ID:                        FCR-051
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_expenses/schemas/AdminFinanceExpensesSchemas.ts
Exact location:            `expenseSchema` and `expensesListResponseSchema` (`api/admin_finance_expenses_api.ts`)
Current frontend behavior: Hardcodes `FINANCE_DEFAULT_CURRENCY_CODE = 'INR'`, omits `currency`, `amountMinor`, `taxAmountMinor`, `totalAmountMinor`, `approvedTotalAmountMinor`, `hasMixedCurrencies`, and requires non-nullable `recordedBy` string.
Required backend-compliant behavior: Consume explicit `currency` + minor-unit BIGINT strings + `approvedTotalAmountMinor` (`APPROVED`-only P&L total) + `hasMixedCurrencies` + nullable `recordedBy`/`branchName`/`approvedBy`/`receiptUrl`.
Blocking severity:         P1
Can backend proceed without this change: YES — backward-compatible additions are already returned by backend.

## Change FCR-052 — Replace non-UUID mock expense/branch IDs (`e1`, `b1`) with RFC UUIDs & keep `/admin/finance/summary` in `finance-summary`

ID:                        FCR-052
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_expenses/mocks/fixtures/AdminFinanceExpensesMockFixtures.ts
Exact location:            `MOCK_ADMIN_EXPENSES` (`id`, `branchId`) and `ADMIN_FINANCE_EXPENSES_API.summary`
Current frontend behavior: Uses synthetic non-UUID strings (`e1`, `e2`, `b1`, `b2`) and calls `/admin/finance/summary` alongside `fetchExpenses`.
Required backend-compliant behavior: Use RFC UUIDs for `branchId` (`400 EXPENSES.ID.INVALID`). Backend keeps `GET /api/v1/admin/finance/summary` strictly owned by sibling `admin-finance/finance-summary`.
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUIDs and 1:1 route ownership.


## Change FCR-053 — Add `/api/v1` prefix to `finance_payouts_management` API endpoints

ID:                        FCR-053
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payouts_management/config/admin_finance_payouts_management.url_config.ts
Exact location:            `ADMIN_PAYOUTS_API` (`base`, `pnl`, `kpis`, `detail`)
Current frontend behavior: Calls `/admin/payouts*` without `/api/v1`.
Required backend-compliant behavior: Prefix all 4 URL literals/builders with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/payouts*`.

## Change FCR-054 — Align `payoutStatus` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-054
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementConstants.ts
Exact location:            `PAYOUT_STATUS_VALUES`, `PAYOUT_STATUS_OPTIONS`, and `gymPayoutSchema.payoutStatus` (`schemas/AdminFinancePayoutsManagementSchemas.ts`)
Current frontend behavior: Uses lowercase `'paid' | 'pending' | 'processing' | 'failed'` (and omits `'failed'` from `gymPayoutSchema`).
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` (`PENDING | PROCESSING | PAID | FAILED`, filter adds `ALL`) per Rule 95.
Blocking severity:         P1
Can backend proceed without this change: YES — backend follows Rule 95 canonically.

## Change FCR-055 — Rename branch filter `gymId` -> `branchId`, consume `currency`/`*Minor`/`hasMixedCurrencies`, and allow signed negative `totalNetProfit`

ID:                        FCR-055
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payouts_management/schemas/AdminFinancePayoutsManagementSchemas.ts
Exact location:            `gymPayoutSchema`, `pnLEntrySchema`, `payoutsKpiDataSchema`, and `AdminPayoutsQueryParams`
Current frontend behavior: Names branch filter/field `gymId`, hardcodes `INR`, omits `*Minor`/`hasMixedCurrencies`, and constrains `payoutsKpiDataSchema.totalNetProfit` to `.nonnegative()`.
Required backend-compliant behavior: Use `branchId` (backend safely treats query `gymId` strictly as a branch UUID alias inside JWT `gymId`), read `currency`/`*Minor`/`hasMixedCurrencies`, allow nullable `month`, and permit signed negative `totalNetProfit` on loss months.
Blocking severity:         P1
Can backend proceed without this change: YES — backend already returns aliases + exact BIGINT minor strings.

## Change FCR-056 — Replace non-UUID mock branch IDs (`g1..g4`) and hardcoded month dropdown options

ID:                        FCR-056
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payouts_management/constants/AdminFinancePayoutsManagementConstants.ts
Exact location:            `PAYOUT_GYM_OPTIONS` (`'g1'..'g4'`), `PAYOUT_MONTH_OPTIONS` (`2026-03..2026-06`), and `MOCK_PAYOUTS`
Current frontend behavior: Uses non-UUID synthetic IDs (`g1..g4`) and hardcoded months.
Required backend-compliant behavior: Backend enforces RFC UUIDs for `:id` and branch filters (`400 PAYOUTS.ID.INVALID`). Populate branch dropdown dynamically from `gyms-branches-directory` owner endpoint.
Blocking severity:         P2
Can backend proceed without this change: YES — backend strictly validates UUIDs.


## Change FCR-057 — Add `/api/v1` prefix to `finance_payroll_management` API endpoints

ID:                        FCR-057
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payroll_management/config/admin_finance_payroll_management.url_config.ts
Exact location:            `ADMIN_FINANCE_PAYROLL_API` (`staffBase`, `staffUpdate`, `payrollsBase`, `payrollUpdate`, `summary`)
Current frontend behavior: Calls `/admin/hr/*` without `/api/v1`.
Required backend-compliant behavior: Prefix URL literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/hr/payrolls*`.

## Change FCR-058 — Align `paymentMode` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-058
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payroll_management/constants/AdminFinancePayrollManagementConstants.ts
Exact location:            `ADMIN_FINANCE_PAYROLL_MANAGEMENT_PAYMENT_MODE_VALUES` & `FINANCE_PAYROLL_PAYMENT_MODE_OPTIONS`
Current frontend behavior: Uses Title Case (`'Cash'`, `'Bank Transfer'`, `'UPI'`, `'Cheque'`).
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` (`CASH | BANK_TRANSFER | UPI | CHEQUE | ONLINE_GATEWAY`) per Rule 95 & Rule 118.
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces Rule 95 canonically.

## Change FCR-059 — Consume `currency`, `*Minor`, `referenceCode`, `branchId`, and nullable `paidAt` + handle `409 PAYROLL.PAYMENT.REVERSAL_REQUIRED`

ID:                        FCR-059
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payroll_management/schemas/AdminFinancePayrollManagementSchemas.ts
Exact location:            `payrollSchema`
Current frontend behavior: Omits `currency`, `totalMinor`, `paidMinor`, `pendingMinor`, `branchId`, `paymentMode`, `referenceCode`; expects `paidAt` optional rather than nullable.
Required backend-compliant behavior: Consume explicit `currency` + minor-unit fields + nullable `paidAt`/`paymentMode`/`notes`/`referenceCode` and display conflict error when decreasing `paidAmount` (`409 PAYROLL.PAYMENT.REVERSAL_REQUIRED`).
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns backward-compatible `amount`/`paidAmount`/`pendingAmount` alongside `*Minor`.

## Change FCR-060 — Replace non-UUID mock IDs (`pr1`, `s1`) with RFC UUIDs & keep `/admin/hr/staff*` & `/summary` in owning units

ID:                        FCR-060
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payroll_management/mocks/fixtures/AdminFinancePayrollManagementMockFixtures.ts
Exact location:            `MOCK_ADMIN_STAFF`, `MOCK_ADMIN_PAYROLLS`, and `ADMIN_FINANCE_PAYROLL_API`
Current frontend behavior: Uses synthetic non-UUID IDs (`s1`, `pr1`) and bundles staff/summary URLs inside the payroll leaf.
Required backend-compliant behavior: Use RFC UUIDs for `:id`, `staffId`, and `branchId`. `/admin/hr/staff*` stays owned by Unit 4 (`hr-staff-management`) and `/admin/hr/summary` stays owned by Unit 11 (`finance-staff-ledger-management`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUIDs and 1:1 ownership.


## Change FCR-061 — Add `/api/v1` prefix to `finance_salary_advance_management` API endpoints

ID:                        FCR-061
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_salary_advance_management/config/admin_finance_salary_advance_management.url_config.ts
Exact location:            `ADMIN_FINANCE_SALARY_ADVANCE_API` (`staffBase`, `summary`, `advances`)
Current frontend behavior: Calls `/admin/hr/*` without `/api/v1`.
Required backend-compliant behavior: Prefix URL literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `POST /api/v1/admin/hr/advances`.

## Change FCR-062 — Align advance `paymentMode` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-062
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_salary_advance_management/constants/AdminFinanceSalaryAdvanceManagementConstants.ts
Exact location:            `ADMIN_FINANCE_SALARY_ADVANCE_MANAGEMENT_PAYMENT_MODE_VALUES` & `AdvanceFormSchema.ts`
Current frontend behavior: Uses Title Case (`'Cash'`, `'Bank Transfer'`, `'UPI'`, `'Cheque'`).
Required backend-compliant behavior: Backend validates canonical `SCREAMING_SNAKE_CASE` (`CASH | BANK_TRANSFER | UPI | CHEQUE | ONLINE_GATEWAY`) per Rule 95 & Rule 118.
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces Rule 95 canonically.

## Change FCR-063 — Send positive integer minor-unit `amount` + ISO-4217 `currency`

ID:                        FCR-063
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_salary_advance_management/schemas/AdminFinanceSalaryAdvanceManagementAdvanceFormSchema.ts
Exact location:            `adminFinanceSalaryAdvanceManagementAdvanceFormSchema.amount`
Current frontend behavior: Accepts floating decimal amounts up to 2 decimal places without `currency`.
Required backend-compliant behavior: Convert UI value to positive integer minor units (`1..2147483647`) and pass explicit ISO-4217 `currency` (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend strictly rejects decimals, zero, and negative values.

## Change FCR-064 — Replace non-UUID mock `staffId` (`'s1'`) & keep `/admin/hr/staff` & `/summary` owned by Units 4 & 11

ID:                        FCR-064
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_salary_advance_management/mocks/fixtures/AdminFinanceSalaryAdvanceManagementMockFixtures.ts
Exact location:            `MOCK_ADMIN_STAFF[].id` and `ADMIN_FINANCE_SALARY_ADVANCE_API`
Current frontend behavior: Uses non-UUID mock strings (`'s1'`, `'s2'`) and bundles staff/summary URLs inside the advance leaf.
Required backend-compliant behavior: Send RFC UUID `staffId` (`400 SALARY_ADVANCE.ID.INVALID`). `/admin/hr/staff` stays owned by Unit 4 (`hr-staff-management`) and `/admin/hr/summary` stays owned by Unit 11 (`finance-staff-ledger-management`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUIDs and 1:1 ownership.


## Change FCR-065 — Add `/api/v1` prefix to `finance_staff_dues_management` API endpoints

ID:                        FCR-065
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_staff_dues_management/config/admin_finance_staff_dues_management.url_config.ts
Exact location:            `ADMIN_FINANCE_STAFF_DUES_API` (`staffBase`, `summary`, `duesPay`)
Current frontend behavior: Calls `/admin/hr/*` without `/api/v1`.
Required backend-compliant behavior: Prefix URL literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `POST /api/v1/admin/hr/dues/pay`.

## Change FCR-066 — Align staff due `paymentMode` enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-066
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_staff_dues_management/constants/AdminFinanceStaffDuesManagementConstants.ts
Exact location:            `ADMIN_FINANCE_STAFF_DUES_MANAGEMENT_PAYMENT_MODE_VALUES` & `FINANCE_STAFF_DUES_PAYMENT_MODE_OPTIONS`
Current frontend behavior: Uses Title Case (`'Cash'`, `'Bank Transfer'`, `'UPI'`, `'Cheque'`).
Required backend-compliant behavior: Backend validates canonical `SCREAMING_SNAKE_CASE` (`CASH | BANK_TRANSFER | UPI | CHEQUE | ONLINE_GATEWAY`) per Rule 95 & Rule 118.
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces Rule 95 canonically.

## Change FCR-067 — Send positive integer minor-unit `amount` + ISO-4217 `currency`

ID:                        FCR-067
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_staff_dues_management/schemas/AdminFinanceStaffDuesManagementDueFormSchema.ts
Exact location:            `amount` field (and payload sent to `POST /admin/hr/dues/pay`)
Current frontend behavior: Validates UI due payment amount without enforcing backend ISO-4217 `currency` contract explicitly alongside integer minor units.
Required backend-compliant behavior: Send positive integer minor units (`1..2147483647`) and explicit uppercase ISO-4217 `currency` (Rule 109); handle `400 STAFF_DUES.AMOUNT.EXCEEDS_DUE` if concurrent settlement lowers remaining balance.
Blocking severity:         P1
Can backend proceed without this change: YES — backend strictly rejects decimals, zero, negative, and overpayment amounts.

## Change FCR-068 — Replace non-UUID mock `staffId` (`'s1'`) & keep `/admin/hr/staff` & `/summary` owned by Units 4 & 11

ID:                        FCR-068
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_staff_dues_management/mocks/fixtures/AdminFinanceStaffDuesManagementMockFixtures.ts
Exact location:            `MOCK_ADMIN_STAFF[].id` and `ADMIN_FINANCE_STAFF_DUES_API`
Current frontend behavior: Uses non-UUID mock strings (`'s1'`, `'s2'`) and bundles staff/summary URLs inside the dues leaf.
Required backend-compliant behavior: Send RFC UUID `staffId` (`400 STAFF_DUES.ID.INVALID`). `/admin/hr/staff` stays owned by Unit 4 (`hr-staff-management`) and `/admin/hr/summary` stays owned by Unit 11 (`finance-staff-ledger-management`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUIDs and 1:1 ownership.


## Change FCR-069 — Add `/api/v1` prefix to `sales_overview` API endpoints

ID:                        FCR-069
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_overview/config/admin_sales_overview.url_config.ts
Exact location:            `ADMIN_SALES_OVERVIEW_API` (`overview`, `referralSources`)
Current frontend behavior: Calls `/admin/sales/overview` and `/admin/sales/referral-sources` without `/api/v1`.
Required backend-compliant behavior: Prefix both URL literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/sales/{overview,referral-sources}`.

## Change FCR-070 — Align `range` query enum literals to `SCREAMING_SNAKE_CASE`

ID:                        FCR-070
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_overview/constants/AdminSalesOverviewConstants.ts
Exact location:            `DATE_FILTERS`
Current frontend behavior: Uses lowercase `'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'monthly' | 'yearly' | 'custom'`.
Required backend-compliant behavior: Backend validates canonical `SCREAMING_SNAKE_CASE` (`THIS_MONTH | LAST_MONTH | LAST_3_MONTHS | LAST_6_MONTHS | THIS_YEAR | MONTHLY | YEARLY | CUSTOM`) per Rule 95 & Decision #2 (DTO transforms uppercase automatically for safe transition).
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces Rule 95 canonically.

## Change FCR-071 — Consume `currency`, `revenueMinor`, `hasMixedCurrencies`, and enable `CUSTOM` on referral-sources

ID:                        FCR-071
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_overview/schemas/AdminSalesOverviewSchemas.ts
Exact location:            `overviewDataPointSchema`, `referralDataPointSchema`, and `MockHandlers.ts` (`custom` 501 stub)
Current frontend behavior: Omits `currency`, `revenueMinor`, `hasMixedCurrencies`, `currencyTotals`, `sourceCode`, `transactionCount`; mocks return `501` for `referral-sources?range=custom`.
Required backend-compliant behavior: Consume explicit `currency`/`*Minor`/`hasMixedCurrencies` (closes fail-closed currency tooltip note in FE features doc §22) and remove the `CUSTOM` 501 block once integrated against real PG backend (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns backward-compatible `revenue` alongside `*Minor` and supports `CUSTOM` up to 366 days.

## Change FCR-072 — Send RFC UUID `branchId` and keep `summary`/`storeSummary` out of `sales_overview` docs

ID:                        FCR-072
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_overview/admin_sales_overview_features.md
Exact location:            §4 (`summary`, `storeSummary` legacy notes) and branch filter IDs
Current frontend behavior: Legacy doc §4 mentions `summary` and `storeSummary` although `url_config.ts` strictly owns only `overview` and `referralSources`.
Required backend-compliant behavior: Pass RFC UUID `branchId` (or omit/`ALL`). Backend keeps `sales-overview` strictly 1:1 with `overview` and `referral-sources`.
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces strict UUIDs and 1:1 ownership.


## Change FCR-073 — Add `/api/v1` prefix to `communication_notices_and_announcements` API endpoints

ID:                        FCR-073
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_notices_and_announcements/config/admin_communication_notices_and_announcements.url_config.ts
Exact location:            `ADMIN_ANNOUNCEMENTS_API` (`base`, `kpis`, `detail`, `pin`)
Current frontend behavior: Calls `/admin/announcements*` without `/api/v1`.
Required backend-compliant behavior: Prefix all URL literals/builders with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/announcements*`.

## Change FCR-074 — Align announcement `status`, `priority`, and `audience` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-074
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_notices_and_announcements/schemas/AdminCommunicationNoticesAndAnnouncementsSchemas.ts
Exact location:            `announcementStatusSchema`, `announcementPrioritySchema`, `announcementAudienceSchema` (and matching constants)
Current frontend behavior: Uses lowercase `'active' | 'scheduled' | 'expired' | 'draft'`, `'high' | 'medium' | 'low'`, `'all' | 'members' | 'trainers' | 'staff'`.
Required backend-compliant behavior: Backend emits and validates canonical `SCREAMING_SNAKE_CASE` (`ACTIVE|SCHEDULED|EXPIRED|DRAFT`, `HIGH|MEDIUM|LOW`, `ALL|MEMBERS|TRAINERS|STAFF`) per Rule 95 & Decision #2 (DTO transforms input uppercase automatically).
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces Rule 95 canonically and blocks `MANAGERS` server-side (`400 ANNOUNCEMENTS.AUDIENCE.FORBIDDEN`).

## Change FCR-075 — Rename branch filter query param `gymId` -> `branchId` & consume `draft` KPI / nullable timestamps

ID:                        FCR-075
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_notices_and_announcements/types/AdminCommunicationNoticesAndAnnouncementsTypes.ts
Exact location:            `AdminAnnouncementsQueryParams.gymId`, `announcementKpiDataSchema`, `announcementSchema`
Current frontend behavior: Sends branch filter as `?gymId=...`, omits `draft` from KPI schema, and requires non-nullable `publishedAt`/`expiresAt`.
Required backend-compliant behavior: Send `?branchId={uuid}` (backend currently treats query `gymId` strictly as a branch UUID alias inside JWT `gymId`) and consume `draft` KPI plus nullable ISO timestamps for legacy rows.
Blocking severity:         P1
Can backend proceed without this change: YES — alias is safely scoped inside JWT `gymId`.

## Change FCR-076 — Replace non-UUID mock IDs (`ann1`, `g1..g4`) with RFC UUIDs (closes `ISSUE-059` dependency)

ID:                        FCR-076
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_notices_and_announcements/mocks/fixtures/AdminCommunicationNoticesAndAnnouncementsMockFixtures.ts
Exact location:            `MOCK_ANNOUNCEMENTS[].id`, `gymIds`, and `ANNOUNCEMENT_COMPOSE_GYM_OPTIONS`
Current frontend behavior: Uses synthetic non-UUID IDs (`ann1`, `g1..g4`).
Required backend-compliant behavior: Use RFC UUIDs for `:id` and target branch IDs (`400 ANNOUNCEMENTS.ID.INVALID`), populated from `gyms-branches-directory` owner endpoint (`ISSUE-059`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend strictly validates UUIDs and active tenant branch ownership.


## Change FCR-077 — Add `/api/v1` prefix to `communication_notifications_center` API endpoints

ID:                        FCR-077
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_notifications_center/config/admin_communication_notifications_center.url_config.ts
Exact location:            `ADMIN_NOTIFICATIONS_API` (`base`, `markRead`, `markAllRead`)
Current frontend behavior: Calls `/admin/notifications*` without `/api/v1`.
Required backend-compliant behavior: Prefix all 3 URL literals/builders with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/notifications*`.

## Change FCR-078 — Consume nullable `readAt` and optional pagination `meta`

ID:                        FCR-078
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_notifications_center/schemas/AdminCommunicationNotificationsCenterSchemas.ts
Exact location:            `adminNotificationSchema` and `AdminNotificationsQueryParams`
Current frontend behavior: Omits `readAt` and server-side `page`/`limit` query parameters (`meta`).
Required backend-compliant behavior: Consume optional nullable `readAt` alongside `read` boolean and adopt optional `page`/`limit` query params (`max 100`) reading backend `meta: PaginationMeta` (Rule 94).
Blocking severity:         P1
Can backend proceed without this change: YES — backend preserves FE `data: AdminNotification[]` array shape cleanly.

## Change FCR-079 — Pass RFC UUID `branchId` when filtering inbox by branch

ID:                        FCR-079
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_notifications_center/types/AdminCommunicationNotificationsCenterQueryTypes.ts
Exact location:            `AdminNotificationsQueryParams`
Current frontend behavior: Supports only `read?: boolean`.
Required backend-compliant behavior: Pass optional RFC UUID `branchId` when adding branch filtering (`400 NOTIFICATIONS.ID.INVALID`).
Blocking severity:         P2
Can backend proceed without this change: YES — `branchId` is optional and defaults to all branches owned by the authenticated recipient.

## Change FCR-080 — Replace non-UUID mock notification IDs (`n1..n4`) with RFC UUIDs

ID:                        FCR-080
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_notifications_center/mocks/fixtures/AdminCommunicationNotificationsCenterMockFixtures.ts
Exact location:            `MOCK_ADMIN_NOTIFICATIONS[].id`
Current frontend behavior: Uses synthetic non-UUID strings (`n1`..`n4`).
Required backend-compliant behavior: Use RFC UUIDs for `:id` in `PATCH /api/v1/admin/notifications/:id/read` (`400 NOTIFICATIONS.ID.INVALID`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend strictly validates UUIDs and per-recipient ownership.


## Change FCR-081 — Add `/api/v1` prefix to `communication_whatsapp_campaigns` API endpoints

ID:                        FCR-081
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/config/admin_communication_whatsapp_campaigns.url_config.ts
Exact location:            `ADMIN_CAMPAIGNS_API` (`audiences`, `templates`, `recipients`)
Current frontend behavior: Calls `/admin/campaigns/*` without `/api/v1`.
Required backend-compliant behavior: Prefix all 3 URL literals with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/campaigns/*`.

## Change FCR-082 — Align campaign `audienceId` codes to `SCREAMING_SNAKE_CASE`

ID:                        FCR-082
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/mocks/fixtures/AdminCommunicationWhatsAppCampaignsManagementMockFixtures.ts
Exact location:            `ADMIN_CAMPAIGNS_AUDIENCES[].id` and `MockHandlers.ts`
Current frontend behavior: Uses lowercase `'aud_pending' | 'aud_expiring' | 'aud_all'`.
Required backend-compliant behavior: Use canonical `SCREAMING_SNAKE_CASE` (`PENDING_FEES | EXPIRING_SOON | ALL_ACTIVE`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend enforces Rule 95 canonically.

## Change FCR-083 — Handle masked `phone` (`••••••XXXX`) under Rule 35 PII protection

ID:                        FCR-083
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/schemas/AdminCommunicationWhatsAppCampaignsManagementSchemas.ts
Exact location:            `adminCampaignsRecipientSchema.phone` and `wa.me` deep-link flow
Current frontend behavior: Expects raw member phone numbers (`+919876543210`) in recipient list fixtures.
Required backend-compliant behavior: Render masked `phone` (`••••••3210`) returned by backend list & RAG endpoints (Rule 35); any outbound WhatsApp dispatch must execute server-side via an authorized command/provider job rather than exposing raw phone lists to browser URLs.
Blocking severity:         P1
Can backend proceed without this change: YES — backend preserves `phone: string` Zod contract with masked digits.

## Change FCR-084 — Replace non-UUID mock template/recipient IDs & consume `memberCount` / `meta`

ID:                        FCR-084
Frontend file:             frontend/src/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/mocks/fixtures/AdminCommunicationWhatsAppCampaignsManagementMockFixtures.ts
Exact location:            `ADMIN_CAMPAIGNS_TEMPLATES[].id` (`'tpl_1'`) and `ADMIN_CAMPAIGNS_RECIPIENTS_*.id` (`'rec_1'`)
Current frontend behavior: Uses non-UUID mock strings and omits `memberCount`, `branchId`, `sortOrder`, and `meta: PaginationMeta`.
Required backend-compliant behavior: Expect RFC UUIDs for templates/recipients and consume live `memberCount` and `meta` pagination fields (Rule 94).
Blocking severity:         P2
Can backend proceed without this change: YES — additive fields are harmless to current Zod schemas.

## Change FCR-085 — Add `/api/v1` prefix to `data_export_requests` API endpoint

ID:                        FCR-085
Frontend file:             frontend/src/app/frontend_admin/admin_data_export/data_export_requests/config/admin_data_export_requests.url_config.ts
Exact location:            `ADMIN_DATA_EXPORT_API.requests`
Current frontend behavior: Calls `/admin/data-export/requests` without `/api/v1`.
Required backend-compliant behavior: Prefix URL literal with `/api/v1` matching NestJS global prefix + URI versioning `defaultVersion: '1'`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/data-export/requests`.

## Change FCR-086 — Align `dataType` and `format` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-086
Frontend file:             frontend/src/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants.ts
Exact location:            `ADMIN_DATA_EXPORT_DATA_TYPES` and `ADMIN_DATA_EXPORT_FORMATS` (plus `adminDataExportRequestSchema` in `schemas/AdminDataExportRequestsSchemas.ts`)
Current frontend behavior: Sends UI display labels (`'Members'`, `'Full Report'`, `'Excel (.xlsx)'`).
Required backend-compliant behavior: Send canonical `SCREAMING_SNAKE_CASE` enum values (`MEMBERS | PAYMENTS | ATTENDANCE | STAFF | FULL_REPORT` and `CSV | XLSX | PDF`) per Rule 95 & Decision #2. Backend currently normalizes legacy display aliases defensively.
Blocking severity:         P1
Can backend proceed without this change: YES — backend normalizes both canonical enums and legacy FE display aliases.

## Change FCR-087 — Replace hardcoded `targetGym` names with RFC UUID `branchId`

ID:                        FCR-087
Frontend file:             frontend/src/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants.ts
Exact location:            `ADMIN_DATA_EXPORT_TARGET_GYMS` (`'All Gyms'`, `'Andheri East'`, `'Bandra West'`, `'Powai'`, `'Thane'`) and `adminDataExportRequestSchema.targetGym`
Current frontend behavior: Sends hardcoded gym/branch display names instead of UUID identifiers.
Required backend-compliant behavior: Load branches from `gyms-branches-directory` and submit optional RFC UUID `branchId` (or omit / `'ALL'`). Backend ignores `targetGym` for tenant/branch scoping and enforces JWT `gymId`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend strictly derives tenant authority from verified JWT `gymId`.

## Change FCR-088 — Consume async `202 QUEUED` response with `expiresAt` (no fake `downloadUrl`/`fileContent`)

ID:                        FCR-088
Frontend file:             frontend/src/app/frontend_admin/admin_data_export/data_export_requests/schemas/AdminDataExportRequestsSchemas.ts
Exact location:            `adminDataExportResponseSchema`
Current frontend behavior: Expects optional synchronous `downloadUrl` / `fileContent` / `filename` / `mimeType` fields.
Required backend-compliant behavior: Handle `202 Accepted` async response containing `{ requestId, status: 'QUEUED', dataType, format, fromDate, toDate, branchId, expiresAt }` (48h TTL per Rule 110; private `object_key` only). Remove reliance on synchronous `fileContent` or public `downloadUrl` on enqueue.
Blocking severity:         P1
Can backend proceed without this change: YES — response satisfies existing optional fields in `adminDataExportResponseSchema` while adhering to Rule 110.

## Change FCR-089 — Fix `alerts` route literal & add `/api/v1` prefix to `gyms_health_alerts_monitoring` API endpoints

ID:                        FCR-089
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/config/admin_gyms_health_alerts_monitoring.url_config.ts
Exact location:            `ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API` (`alerts`, `summary`, `dismiss`) and `AdminGymsHealthAlertsMonitoringMockHandlers.ts:22`
Current frontend behavior: `alerts` points to the frontend page path `/frontend_admin/admin_gyms/gyms_health_alerts_monitoring`; `summary` and `dismiss` omit `/api/v1`.
Required backend-compliant behavior: Point `alerts` to `/api/v1/admin/gym-health-alerts`, `summary` to `/api/v1/admin/gym-health-alerts/summary`, and `dismiss` to `/api/v1/admin/gym-health-alerts/:id/dismiss`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/gym-health-alerts{,/summary,/:id/dismiss}`.

## Change FCR-090 — Align health alert `severity` enum to `SCREAMING_SNAKE_CASE`

ID:                        FCR-090
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/constants/AdminGymsHealthAlertsMonitoringConstants.ts
Exact location:            `ALERT_SEVERITY_OPTIONS`, `GYM_HEALTH_ALERT_SEVERITY_LABEL_KEYS`, and `alertSeveritySchema` in `schemas/AdminGymsHealthAlertsMonitoringSchemas.ts`
Current frontend behavior: Uses lowercase `'critical' | 'warning' | 'info'` and `'all'`.
Required backend-compliant behavior: Use canonical `SCREAMING_SNAKE_CASE` (`CRITICAL | WARNING | INFO`, filter `ALL`) per Rule 95 & Decision #2. Backend accepts case-insensitive filter queries defensively.
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical uppercase enums per Rule 95.

## Change FCR-091 — Replace non-UUID mock alert & branch IDs (`a1`, `alert-1`, `g1`) with RFC UUIDs

ID:                        FCR-091
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/mocks/fixtures/AdminGymsHealthAlertsMonitoringMockFixtures.ts
Exact location:            `MOCK_GYM_HEALTH_ALERTS[].id/gymId` and `MOCK_ADMIN_GYM_HEALTH_ALERTS[].id/gymId`
Current frontend behavior: Uses synthetic non-UUID IDs (`a1`, `alert-1`, `g1`).
Required backend-compliant behavior: Expect RFC UUIDs on `:id` and optional `branchId` (`400 HEALTH_ALERTS.ID.INVALID` on non-UUID). Note `gymId` comes from verified JWT while `branchId`/`branchName` identify the branch.
Blocking severity:         P1
Can backend proceed without this change: YES — backend strictly validates UUIDs.

## Change FCR-092 — Consume additive `meta: PaginationMeta`, `branchId`, `branchName`, `status`, and `resolvedAt`

ID:                        FCR-092
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/schemas/AdminGymsHealthAlertsMonitoringSchemas.ts
Exact location:            `gymHealthAlertSchema` and list response handler in `api/admin_gyms_health_alerts_monitoring_api.ts`
Current frontend behavior: Expects only flat array without `meta: PaginationMeta` and omits `branchId`, `branchName`, `status`, `resolvedAt`.
Required backend-compliant behavior: Consume additive pagination `meta` and branch/status metadata (backend preserves `gymId`, `gymName`, `description`, `metric`, `threshold`, `actionKey`, `detectedAt` 1:1).
Blocking severity:         P2
Can backend proceed without this change: YES — additive fields are harmless to current Zod object parsing.

## Change FCR-093 — Add `/api/v1` prefix to `attendance_reports` API endpoints

ID:                        FCR-093
Frontend file:             frontend/src/app/frontend_admin/admin_attendance/attendance_reports/config/admin_attendance_reports.url_config.ts
Exact location:            `ADMIN_ATTENDANCE_REPORTS_API` (`ATTENDANCE`, `BRANCH_REFERENCES`)
Current frontend behavior: Calls `/admin/reports/attendance*` without `/api/v1`.
Required backend-compliant behavior: Prefix both URL literals with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/reports/attendance{,/branch-references}`.

## Change FCR-094 — Replace non-UUID mock branch IDs (`g1`, `g2`, `g3`) with RFC UUIDs

ID:                        FCR-094
Frontend file:             frontend/src/app/frontend_admin/admin_attendance/attendance_reports/mocks/fixtures/AdminAttendanceReportsBranchReferenceMockFixtures.ts
Exact location:            `MOCK_REPORTS_BRANCH_REFERENCES[].id` and `MOCK_ADMIN_ATTENDANCE_REPORTS[].gymId`
Current frontend behavior: Uses synthetic non-UUID IDs (`g1`, `g2`, `g3`).
Required backend-compliant behavior: Backend enforces RFC UUIDs on optional `branchId` (`400 ATTENDANCE_REPORTS.ID.INVALID`).
Blocking severity:         P1
Can backend proceed without this change: YES — backend strictly validates UUIDs.

## Change FCR-095 — Handle `peakDay: 'N/A'` for empty date ranges and 1-decimal rates

ID:                        FCR-095
Frontend file:             frontend/src/app/frontend_admin/admin_attendance/attendance_reports/schemas/AdminAttendanceReportsSchemas.ts
Exact location:            `attendanceSummaryRowSchema.peakDay` / `avgDailyAttendance` / `attendanceRate`
Current frontend behavior: Fixtures always populate a weekday name even with zero activity.
Required backend-compliant behavior: Render `'N/A'` gracefully when a branch has zero member check-ins in `[from, to]`.
Blocking severity:         P2
Can backend proceed without this change: YES — `peakDay: z.string()` already accepts `'N/A'`.

## Change FCR-096 — Route attendance report exports through async `POST /api/v1/admin/data-export/requests`

ID:                        FCR-096
Frontend file:             frontend/src/app/frontend_admin/admin_attendance/attendance_reports/api/admin_attendance_reports_api.ts
Exact location:            `exportReport` (`BINARY_EXPORT_CONTRACT_UNVERIFIED`) and `ADMIN_ATTENDANCE_REPORTS_API.EXPORT`
Current frontend behavior: Fails closed because no binary export contract exists at `/admin/reports/attendance/export`.
Required backend-compliant behavior: Wire export button to `POST /api/v1/admin/data-export/requests` (`dataType: 'ATTENDANCE'`, `format: 'CSV' | 'PDF' | 'XLSX'`, Rule 110 async 48h expiry).
Blocking severity:         P2
Can backend proceed without this change: YES — backend intentionally omits unverified synchronous Blob export.

## Change FCR-097 — Add `/api/v1` prefix to `billing_subscription_invoices` API endpoint

ID:                        FCR-097
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_invoices/config/admin_billing_subscription_invoices.url_config.ts
Exact location:            `ADMIN_SUBSCRIPTIONS_API.invoices`
Current frontend behavior: Calls `/admin/subscriptions/fetchInvoices` without `/api/v1`.
Required backend-compliant behavior: Prefix URL literal with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/subscriptions/fetchInvoices`.

## Change FCR-098 — Align invoice `status` and `billingCycle` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-098
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_invoices/constants/AdminBillingSubscriptionInvoicesConstants.ts
Exact location:            `ADMIN_SUBSCRIPTIONS_INVOICE_STATUS_VALUES`, `ADMIN_SUBSCRIPTIONS_BILLING_CYCLE_VALUES`, and `schemas/AdminBillingSubscriptionInvoicesSchemas.ts`
Current frontend behavior: Uses lowercase `'paid' | 'pending' | 'failed' | 'refunded'` and `'monthly' | 'annual'`.
Required backend-compliant behavior: Use canonical `SCREAMING_SNAKE_CASE` (`DRAFT | ISSUED | PAID | OVERDUE | FAILED | VOID` and `MONTHLY | ANNUAL`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical uppercase `MASTER_DB` enums.

## Change FCR-099 — Consume minor-unit `*Minor` + `currency` and remove fake base64 `pdfUrl`

ID:                        FCR-099
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_invoices/schemas/AdminBillingSubscriptionInvoicesSchemas.ts
Exact location:            `invoiceSchema` and `MOCK_ADMIN_SUBSCRIPTION_INVOICE_PDF_URL` in `mocks/fixtures/AdminBillingSubscriptionInvoicesMockFixtures.ts`
Current frontend behavior: Expects non-nullable `pdfUrl: z.string()` populated with fake base64 PDF data URI and omits `currency` / `*Minor` precision fields.
Required backend-compliant behavior: Handle `pdfUrl: null` + `hasPdf: boolean` (Rule 32 private `pdf_object_key`), allow nullable `dueDate`, and format integer minor units (`amountMinor`, `taxMinor`, `currency`) without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend strictly returns minor units and never leaks fake/private PDF URLs.

## Change FCR-100 — Remove pre-split sibling subscription endpoints from `billing_subscription_invoices` leaf

ID:                        FCR-100
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_invoices/api/admin_billing_subscription_invoices_api.ts
Exact location:            `fetchSubscription`, `fetchPlans`, `fetchPaymentMethods`, `fetchKPIs`, `upgradePlan`, `toggleAutoRenew`, `setDefaultPaymentMethod`, `removePaymentMethod`
Current frontend behavior: Retains 8 pre-split sibling endpoints inside the invoices leaf.
Required backend-compliant behavior: Keep strictly `fetchInvoices` inside this leaf; sibling endpoints belong to their owning `admin_billing/*` submodules.
Blocking severity:         P2
Can backend proceed without this change: YES — backend mounts strictly `GET /api/v1/admin/subscriptions/fetchInvoices` with zero duplication.

## Change FCR-101 — Add `/api/v1` prefix to `billing_subscription_plans` API endpoints

ID:                        FCR-101
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_plans/config/admin_billing_subscription_plans.url_config.ts
Exact location:            `ADMIN_SUBSCRIPTIONS_API` (`plans`, `upgradePlan`)
Current frontend behavior: Calls `/admin/subscriptions/fetchPlans` and `/admin/subscriptions/upgradePlan` without `/api/v1`.
Required backend-compliant behavior: Prefix both URL literals with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/subscriptions/{fetchPlans,upgradePlan}`.

## Change FCR-102 — Align plan `tier` & `billingCycle` enums to `SCREAMING_SNAKE_CASE` and consume `*Minor`

ID:                        FCR-102
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_plans/constants/AdminBillingSubscriptionPlansConstants.ts
Exact location:            `ADMIN_SUBSCRIPTIONS_PLAN_TIER_VALUES`, `ADMIN_SUBSCRIPTIONS_BILLING_CYCLE_VALUES`, `saaSPlanSchema`
Current frontend behavior: Uses lowercase `'starter' | 'growth' | 'pro' | 'enterprise'` and `'monthly' | 'annual'`; omits `*Minor` & `currency`.
Required backend-compliant behavior: Use canonical uppercase enums (`STARTER | GROWTH | PRO | ENTERPRISE`, `MONTHLY | ANNUAL`) and format integer minor units with ISO-4217 `currency` (Rules 95 & 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns canonical enums and minor units.

## Change FCR-103 — Replace non-UUID mock `planId` strings (`plan_starter`, `plan_growth`) with RFC UUIDs

ID:                        FCR-103
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_plans/mocks/fixtures/AdminBillingSubscriptionPlansMockFixtures.ts
Exact location:            `MOCK_SAAS_PLANS[].id`
Current frontend behavior: Uses synthetic strings (`plan_starter`, `plan_growth`, `plan_pro`, `plan_enterprise`).
Required backend-compliant behavior: Backend enforces RFC UUID `planId` on `POST /upgradePlan` (`400 SUB_PLANS.ID.INVALID`).
Blocking severity:         P1
Can backend proceed without this change: YES — backend strictly validates UUIDs.

## Change FCR-104 — Remove pre-split sibling subscription endpoints from `billing_subscription_plans` leaf

ID:                        FCR-104
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api.ts
Exact location:            `fetchSubscription`, `fetchInvoices`, `fetchPaymentMethods`, `fetchKPIs`, `toggleAutoRenew`, `setDefaultPaymentMethod`, `removePaymentMethod`
Current frontend behavior: Retains 7 pre-split sibling endpoints inside the plans leaf.
Required backend-compliant behavior: Keep strictly `fetchPlans` and `upgradePlan` inside this leaf; sibling endpoints belong to their owning `admin_billing/*` submodules.
Blocking severity:         P2
Can backend proceed without this change: YES — backend mounts strictly the 2 owned routes with zero duplication.

## Change FCR-105 — Add `/api/v1` prefix to `billing_subscriptions_overview` API endpoints

ID:                        FCR-105
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscriptions_overview/config/admin_billing_subscriptions_overview.url_config.ts
Exact location:            `ADMIN_SUBSCRIPTIONS_API` (`subscription`, `kpis`, `toggleAutoRenew`)
Current frontend behavior: Calls `/admin/subscriptions/{fetchSubscription,fetchKPIs,toggleAutoRenew}` without `/api/v1`.
Required backend-compliant behavior: Prefix all 3 URL literals with `/api/v1`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend serves canonical `/api/v1/admin/subscriptions/{fetchSubscription,fetchKPIs,toggleAutoRenew}`.

## Change FCR-106 — Align `tier`, `billingCycle`, and `status` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-106
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscriptions_overview/schemas/AdminBillingSubscriptionsOverviewSchemas.ts
Exact location:            `currentSubscriptionSchema` (`tier`, `billingCycle`, `status`)
Current frontend behavior: Uses lowercase `'growth' | 'monthly' | 'active'`.
Required backend-compliant behavior: Use canonical uppercase enums (`STARTER|GROWTH|PRO|ENTERPRISE`, `MONTHLY|ANNUAL`, `TRIAL|ACTIVE|PAST_DUE|EXPIRED|CANCELLED`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical uppercase enums.

## Change FCR-107 — Consume `*Minor` + `currency` ISO-4217 fields on subscription & KPI schemas

ID:                        FCR-107
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscriptions_overview/schemas/AdminBillingSubscriptionsOverviewSchemas.ts
Exact location:            `currentSubscriptionSchema` and `subscriptionKpiDataSchema`
Current frontend behavior: Omits `currency` and `BIGINT` `*Minor` precision fields.
Required backend-compliant behavior: Format integer minor units (`monthlyPriceMinor`, `annualPriceMinor`, `monthlySpendMinor`, `nextBillingAmountMinor`, `savedWithAnnualMinor`) with ISO-4217 `currency` without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend returns exact minor units and `currency`.

## Change FCR-108 — Remove pre-split sibling subscription endpoints from `billing_subscriptions_overview` leaf

ID:                        FCR-108
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api.ts
Exact location:            `fetchPlans`, `fetchInvoices`, `fetchPaymentMethods`, `upgradePlan`, `setDefaultPaymentMethod`, `removePaymentMethod`
Current frontend behavior: Retains 6 pre-split sibling endpoints inside the overview leaf.
Required backend-compliant behavior: Keep strictly `fetchSubscription`, `fetchKPIs`, and `toggleAutoRenew` in this leaf.
Blocking severity:         P2
Can backend proceed without this change: YES — backend mounts strictly the 3 owned routes with zero duplication.

## Change FCR-109 — Add `/api/v1` prefix to `ADMIN_USAGE_API` endpoints

ID:                        FCR-109
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_usage_analytics/config/admin_billing_usage_analytics.url_config.ts
Exact location:            `ADMIN_USAGE_API` (`myUsage`, `upgradeRequest`)
Current frontend behavior: Uses `/admin/usage` and `/admin/usage/upgrade-request` without `/api/v1` prefix.
Required backend-compliant behavior: Route requests through `/api/v1/admin/usage` and `/api/v1/admin/usage/upgrade-request` (or rely on shared API baseURL containing `/api/v1`).
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/usage` and `/api/v1/admin/usage/upgrade-request`.

## Change FCR-110 — Align `planTier`, `planName`, and upgrade `status` enums to `SCREAMING_SNAKE_CASE`

ID:                        FCR-110
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_usage_analytics/schemas/AdminBillingUsageAnalyticsSchemas.ts & AdminBillingUsageAnalyticsUpgradeSchemas.ts
Exact location:            `adminUsageDataSchema.planTier`, `adminUsagePlanTierSchema`, `adminUsageUpgradeRequestSchema.status`
Current frontend behavior: Expects TitleCase `'Starter' | 'Growth' | 'Pro' | 'Enterprise'` and lowercase `'pending'`.
Required backend-compliant behavior: Use canonical uppercase enums (`STARTER|GROWTH|PRO|ENTERPRISE` and `PENDING`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical uppercase enums and accepts TitleCase input aliases on `POST /upgrade-request`.

## Change FCR-111 — Consume `monthlyPriceMinor` + ISO-4217 `currency` on usage analytics schema

ID:                        FCR-111
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_usage_analytics/schemas/AdminBillingUsageAnalyticsSchemas.ts
Exact location:            `adminUsageDataSchema` (`monthlyPrice`)
Current frontend behavior: Reads integer `monthlyPrice` without `monthlyPriceMinor` or `currency`.
Required backend-compliant behavior: Format `BIGINT` `monthlyPriceMinor` with ISO-4217 `currency` without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits `monthlyPriceMinor`, `currency`, and safe integer `monthlyPrice` mirror.

## Change FCR-112 — Replace mock `tenantId: 't1'` with RFC UUID format

ID:                        FCR-112
Frontend file:             frontend/src/app/frontend_admin/admin_billing/billing_usage_analytics/mocks/fixtures/AdminBillingUsageAnalyticsMockFixtures.ts
Exact location:            `MOCK_ADMIN_USAGE_DATA.tenantId`
Current frontend behavior: Uses non-UUID mock literal `'t1'`.
Required backend-compliant behavior: Use a valid RFC UUID (v4) in fixtures to match PostgreSQL `gym_id` (`uuid`) and Swagger `format: 'uuid'` contract.
Blocking severity:         P2
Can backend proceed without this change: YES — backend always emits the authenticated tenant's real UUID `gymId`.

## Change FCR-113 — Add `/api/v1` prefix to `ADMIN_DASHBOARD_API.stats`

ID:                        FCR-113
Frontend file:             frontend/src/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config.ts
Exact location:            `ADMIN_DASHBOARD_API.stats`
Current frontend behavior: Uses `/admin/dashboard/fetchDashboardStats` without `/api/v1` prefix.
Required backend-compliant behavior: Route through `/api/v1/admin/dashboard/fetchDashboardStats` (or rely on shared API baseURL containing `/api/v1`).
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/dashboard/fetchDashboardStats`.

## Change FCR-114 — Align `branchLeaderboard.trend` and `systemAlerts.severity` enums to uppercase

ID:                        FCR-114
Frontend file:             frontend/src/app/frontend_admin/admin_dashboard/dashboard_overview/schemas/AdminDashboardOverviewSchemas.ts
Exact location:            `branchPerformanceSchema.trend`, `systemAlertSchema.severity`
Current frontend behavior: Uses lowercase `'up' | 'down' | 'flat'` and `'high' | 'medium' | 'low'`.
Required backend-compliant behavior: Use canonical uppercase enums (`UP|DOWN|FLAT`, `HIGH|MEDIUM|LOW`) per Rule 95 & Decision #2.
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical uppercase enums.

## Change FCR-115 — Consume `*Minor` `BIGINT` precision fields on dashboard money metrics

ID:                        FCR-115
Frontend file:             frontend/src/app/frontend_admin/admin_dashboard/dashboard_overview/schemas/AdminDashboardOverviewSchemas.ts
Exact location:            `dashboardStatsSchema` (`totalRevenue`, `monthlyRevenue`, `netProfit`, `totalExpenses`, `pendingPayments`, `arpm`, `revenueTrend`, `branchLeaderboard`)
Current frontend behavior: Reads numeric fields without `BIGINT` `*Minor` string fields.
Required backend-compliant behavior: Format `*Minor` integer strings (`totalRevenueMinor`, `monthlyRevenueMinor`, `netProfitMinor`, `totalExpensesMinor`, `pendingPaymentsMinor`, `arpmMinor`, `revenueMinor`, `profitMinor`) with ISO-4217 `currency` without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits both `*Minor` strings and safe integer mirrors.

## Change FCR-116 — Replace non-UUID mock IDs (`b1`..`b4`, `a1`..`a2`, `m1`..`m11`) and `501` custom range mock

ID:                        FCR-116
Frontend file:             frontend/src/app/frontend_admin/admin_dashboard/dashboard_overview/mocks/fixtures/AdminDashboardOverviewMockFixtures.ts & handlers/AdminDashboardOverviewMockHandlers.ts
Exact location:            `MOCK_ADMIN_DASHBOARD`, `range === 'custom'` handler
Current frontend behavior: Uses non-UUID IDs (`'b1'`) and returns `501 NOT_IMPLEMENTED` for `range=custom`.
Required backend-compliant behavior: Use RFC UUIDv4 IDs and return real date-bounded custom range responses (`<= 366` days).
Blocking severity:         P2
Can backend proceed without this change: YES — backend supports real custom ranges (`<= 366` days) and returns RFC UUIDs.

## Change FCR-117 — Replace legacy `/frontend_admin/...` URL literal with canonical `/api/v1/admin/finance/branch-pnl`

ID:                        FCR-117
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/config/admin_finance_branch_profit_and_loss.url_config.ts
Exact location:            `ADMIN_FINANCE_PNL_API.list`
Current frontend behavior: Uses legacy `/frontend_admin/admin_finance_performance/admin_finance/admin_finance_pnl` path.
Required backend-compliant behavior: Route through canonical `/api/v1/admin/finance/branch-pnl`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/finance/branch-pnl`.

## Change FCR-118 — Consume `*Minor` `BIGINT` precision fields and ISO-4217 `currency`

ID:                        FCR-118
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/schemas/AdminFinanceBranchProfitAndLossSchemas.ts
Exact location:            `branchPnlRecordSchema`
Current frontend behavior: Reads integer `revenue`/`expenses`/`netProfit` without `currency` or `*Minor` fields.
Required backend-compliant behavior: Consume `revenueMinor`, `expensesMinor`, `netProfitMinor`, and ISO-4217 `currency` without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits both `*Minor` strings, `currency`, and safe integer mirrors.

## Change FCR-119 — Replace non-UUID mock `branchId` literals (`'b1'`, `'b2'`) with RFC UUIDv4

ID:                        FCR-119
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_branch_profit_and_loss/mocks/fixtures/AdminFinanceBranchProfitAndLossMockFixtures.ts
Exact location:            `MOCK_ADMIN_BRANCH_PNL[].branchId`
Current frontend behavior: Uses non-UUID IDs (`'b1'`, `'b2'`).
Required backend-compliant behavior: Use valid RFC UUIDv4 values matching PostgreSQL `branches.id` (`uuid`) and OpenAPI `format: 'uuid'`.
Blocking severity:         P2
Can backend proceed without this change: YES — backend returns real tenant branch UUIDs.

## Change FCR-120 — Add `/api/v1` prefix to `ADMIN_FINANCE_PAYROLL_REPORT_API.payroll`

ID:                        FCR-120
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payroll_report/config/admin_finance_payroll_report.url_config.ts
Exact location:            `ADMIN_FINANCE_PAYROLL_REPORT_API.payroll`
Current frontend behavior: Uses `/admin/reports/payroll` without `/api/v1`.
Required backend-compliant behavior: Route through `/api/v1/admin/reports/payroll` (or shared baseURL with `/api/v1`).
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/reports/payroll`.

## Change FCR-121 — Switch `branchReference` to module-owned `/api/v1/admin/reports/payroll/branch-references`

ID:                        FCR-121
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payroll_report/config/admin_finance_payroll_report.url_config.ts
Exact location:            `ADMIN_FINANCE_PAYROLL_REPORT_API.branchReference`
Current frontend behavior: Points to sibling endpoint `/admin/branches/fetchBranches`.
Required backend-compliant behavior: Use `/api/v1/admin/reports/payroll/branch-references` for strict 1:1 submodule ownership.
Blocking severity:         P2
Can backend proceed without this change: YES — backend exposes the owned lookup endpoint without duplicating sibling routes.

## Change FCR-122 — Consume `*Minor` `BIGINT` precision fields and ISO-4217 `currency`

ID:                        FCR-122
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payroll_report/schemas/AdminFinancePayrollReportSchemas.ts
Exact location:            `payrollSummaryRowSchema`
Current frontend behavior: Reads integer `totalPayroll`/`paid`/`pending`/`advances` without `currency` or `*Minor` strings.
Required backend-compliant behavior: Format `*Minor` integer strings with ISO-4217 `currency` without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits both `*Minor` strings, `currency`, and safe integer mirrors.

## Change FCR-123 — Route binary report export to async `POST /api/v1/admin/data-export/requests`

ID:                        FCR-123
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_payroll_report/config/admin_finance_payroll_report.url_config.ts
Exact location:            `ADMIN_FINANCE_PAYROLL_REPORT_API.export`
Current frontend behavior: Lists `/admin/reports/export` (PDF throws `BINARY_EXPORT_CONTRACT_UNVERIFIED`).
Required backend-compliant behavior: Submit async export requests to `POST /api/v1/admin/data-export/requests` (`data-export-requests`).
Blocking severity:         P2
Can backend proceed without this change: YES — sync binary export is intentionally withheld pending async export pipeline.

## Change FCR-124 — Add `/api/v1` prefix to `ADMIN_FINANCE_PLAN_REVENUE_ANALYTICS_API.planRevenue`

ID:                        FCR-124
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/config/admin_finance_plan_revenue_analytics.url_config.ts
Exact location:            `ADMIN_FINANCE_PLAN_REVENUE_ANALYTICS_API.planRevenue`
Current frontend behavior: Uses `/admin/plans/fetchPlanRevenue` without `/api/v1`.
Required backend-compliant behavior: Route through `/api/v1/admin/plans/fetchPlanRevenue`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/plans/fetchPlanRevenue`.

## Change FCR-125 — Consume `totalRevenueMinor` + ISO-4217 `currency`

ID:                        FCR-125
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/schemas/AdminFinancePlanRevenueAnalyticsSchemas.ts
Exact location:            `planRevenueRecordSchema`
Current frontend behavior: Reads numeric `totalRevenue` without `currency` or `totalRevenueMinor`.
Required backend-compliant behavior: Format `BIGINT` `totalRevenueMinor` with ISO-4217 `currency` without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits `totalRevenueMinor`, `currency`, and safe integer mirror.

## Change FCR-126 — Read server `meta` pagination fields on `fetchPlanRevenue`

ID:                        FCR-126
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_plan_revenue_analytics/api/admin_finance_plan_revenue_analytics_api.ts
Exact location:            `AdminPlansRevenueApi.fetchPlanRevenue`
Current frontend behavior: Validates `data` array only without consuming server `meta: { page, limit, total, totalPages }`.
Required backend-compliant behavior: Consume returned `PaginationMeta` for accurate server-side page controls.
Blocking severity:         P2
Can backend proceed without this change: YES — backend returns `data[]` plus `meta` compatibly.

## Change FCR-127 — Add `/api/v1` prefix to `ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_API.pnl`

ID:                        FCR-127
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_profit_and_loss_report/config/admin_finance_profit_and_loss_report.url_config.ts
Exact location:            `ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_API.pnl`
Current frontend behavior: Uses `/admin/reports/pnl` without `/api/v1`.
Required backend-compliant behavior: Route through `/api/v1/admin/reports/pnl`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/reports/pnl`.

## Change FCR-128 — Switch `branchReference` to module-owned `/api/v1/admin/reports/pnl/branch-references`

ID:                        FCR-128
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_profit_and_loss_report/config/admin_finance_profit_and_loss_report.url_config.ts
Exact location:            `ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_API.branchReference`
Current frontend behavior: Points to sibling endpoint `/admin/branches/fetchBranches`.
Required backend-compliant behavior: Use `/api/v1/admin/reports/pnl/branch-references`.
Blocking severity:         P2
Can backend proceed without this change: YES — owned lookup mounted without sibling duplication.

## Change FCR-129 — Consume `*Minor` `BIGINT` precision fields and ISO-4217 `currency`

ID:                        FCR-129
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_profit_and_loss_report/schemas/AdminFinanceProfitAndLossReportSchemas.ts
Exact location:            `pnLRowSchema`, `reportPnLDataSchema.kpis`
Current frontend behavior: Reads integer monetary fields without `currency` or `*Minor` strings.
Required backend-compliant behavior: Consume `*Minor` integer strings with ISO-4217 `currency` without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits `*Minor` strings, `currency`, and safe integer mirrors.

## Change FCR-130 — Route binary report export to async `POST /api/v1/admin/data-export/requests`

ID:                        FCR-130
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_profit_and_loss_report/config/admin_finance_profit_and_loss_report.url_config.ts
Exact location:            `ADMIN_FINANCE_PROFIT_AND_LOSS_REPORT_API.export`
Current frontend behavior: Lists `/admin/reports/export` (PDF throws `BINARY_EXPORT_CONTRACT_UNVERIFIED`).
Required backend-compliant behavior: Submit async exports to `POST /api/v1/admin/data-export/requests`.
Blocking severity:         P2
Can backend proceed without this change: YES — sync binary export intentionally withheld.

## Change FCR-131 — Add `/api/v1` prefix to `ADMIN_FINANCE_REVENUE_REPORT_API.revenue`

ID:                        FCR-131
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_revenue_report/config/admin_finance_revenue_report.url_config.ts
Exact location:            `ADMIN_FINANCE_REVENUE_REPORT_API.revenue`
Current frontend behavior: Uses `/admin/reports/revenue` without `/api/v1`.
Required backend-compliant behavior: Route through `/api/v1/admin/reports/revenue`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/reports/revenue`.

## Change FCR-132 — Switch `branchReference` to module-owned `/api/v1/admin/reports/revenue/branch-references`

ID:                        FCR-132
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_revenue_report/config/admin_finance_revenue_report.url_config.ts
Exact location:            `ADMIN_FINANCE_REVENUE_REPORT_API.branchReference`
Current frontend behavior: Points to sibling endpoint `/admin/branches/fetchBranches`.
Required backend-compliant behavior: Use `/api/v1/admin/reports/revenue/branch-references`.
Blocking severity:         P2
Can backend proceed without this change: YES — owned lookup mounted without sibling duplication.

## Change FCR-133 — Align `trend` enum to uppercase and consume `*Minor` + `currency`

ID:                        FCR-133
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_revenue_report/schemas/AdminFinanceRevenueReportSchemas.ts
Exact location:            `revenueByGymSchema.trend`, `revenueKpisSchema`, `monthlyRevenueSchema`
Current frontend behavior: Uses lowercase `'up' | 'down' | 'flat'` and omits `*Minor` & `currency`.
Required backend-compliant behavior: Use `UP|DOWN|FLAT` (Rule 95) and format `*Minor` integer strings with ISO-4217 `currency` (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical uppercase enums, `*Minor`, `currency`, and integer mirrors.

## Change FCR-134 — Route binary report export to async `POST /api/v1/admin/data-export/requests`

ID:                        FCR-134
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_revenue_report/config/admin_finance_revenue_report.url_config.ts
Exact location:            `ADMIN_FINANCE_REVENUE_REPORT_API.export`
Current frontend behavior: Lists `/admin/reports/export` (PDF throws `BINARY_EXPORT_CONTRACT_UNVERIFIED`).
Required backend-compliant behavior: Submit async exports to `POST /api/v1/admin/data-export/requests`.
Blocking severity:         P2
Can backend proceed without this change: YES — sync binary export intentionally withheld.

## Change FCR-135 — Add `/api/v1` prefix to `ADMIN_FINANCE_SUMMARY_API.summary`

ID:                        FCR-135
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_summary/config/admin_finance_summary.url_config.ts
Exact location:            `ADMIN_FINANCE_SUMMARY_API.summary`
Current frontend behavior: Uses `/admin/finance/summary` without `/api/v1`.
Required backend-compliant behavior: Route through `/api/v1/admin/finance/summary`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/finance/summary`.

## Change FCR-136 — Consume full 6-enum `revenueByMethodBreakdown` and `otherMethodsMinor`

ID:                        FCR-136
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_summary/schemas/AdminFinanceSummarySchemas.ts
Exact location:            `financeSummarySchema.revenueByMethod` & `AdminFinanceSummaryRevenueByMethod.tsx`
Current frontend behavior: Expects only 4 keys (`UPI`, `Cash`, `Card`, `NetBanking`) omitting `CHEQUE` and `ONLINE_GATEWAY`.
Required backend-compliant behavior: Render all 6 DB enum values from `revenueByMethodBreakdown` (`CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE`, `ONLINE_GATEWAY`) and `otherMethodsMinor` without lumping non-cash methods (Rule 118).
Blocking severity:         P1
Can backend proceed without this change: YES — backend preserves 4-key compat (`NetBanking` = `BANK_TRANSFER` only) plus full 6-enum `revenueByMethodBreakdown` and `otherMethodsMinor`.

## Change FCR-137 — Consume `*Minor` `BIGINT` strings, `currency`, and period breakdown fields

ID:                        FCR-137
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_summary/schemas/AdminFinanceSummarySchemas.ts
Exact location:            `financeSummarySchema`, `AdminFinanceSummaryKPIs.tsx`, `AdminFinanceSummaryRevenueSummary.tsx`
Current frontend behavior: Hardcodes `ADMIN_FINANCE_SUMMARY_DEFAULT_CURRENCY_CODE = 'INR'` and omits `*Minor`, `approvedExpensesMinor`, `totalPayrollMinor`, and `period*Minor` fields.
Required backend-compliant behavior: Format `*Minor` integer strings using backend ISO-4217 `currency` and display `approvedExpensesMinor`/`totalPayrollMinor`/`periodNetProfitMinor` honestly (Rule 109 & Rule 118).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits `*Minor` strings, `currency`, and safe integer mirrors.

## Change FCR-138 — Remove pre-split sibling endpoint literals from `finance_summary` leaf URL config

ID:                        FCR-138
Frontend file:             frontend/src/app/frontend_admin/admin_finance/finance_summary/config/admin_finance_summary.url_config.ts
Exact location:            `ADMIN_FINANCE_SUMMARY_API.{paymentsBase,payments,expenses,pendingDues,paymentsByMember}`
Current frontend behavior: Retains pre-split `/admin/finance/payments/fetchExpenses`, `/fetchPayments`, `/member/:memberId`, and `/pending-dues` literals inside `finance_summary`.
Required backend-compliant behavior: Keep only `/api/v1/admin/finance/summary` in `finance_summary`; payments/expenses/pending-dues belong to their owning sibling modules (Rule 0A.2 & Rule 38).
Blocking severity:         P2
Can backend proceed without this change: YES — backend keeps strict 1:1 ownership without duplicating sibling routes.

## Change FCR-139 — Add `/api/v1` prefix to `ADMIN_GYMS_COMPARISON_API.base`

ID:                        FCR-139
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_comparison/config/admin_gyms_comparison.url_config.ts
Exact location:            `ADMIN_GYMS_COMPARISON_API.base`
Current frontend behavior: Uses `/admin/gyms/comparison` without `/api/v1`.
Required backend-compliant behavior: Route through `/api/v1/admin/gyms/comparison`.
Blocking severity:         P1
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/gyms/comparison`.

## Change FCR-140 — Align branch `status` enum literals to `ACTIVE | INACTIVE`

ID:                        FCR-140
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_comparison/constants/AdminGymsComparisonConstants.ts
Exact location:            `COMPARISON_STATUS_STYLES` & `ComparisonBranch.status`
Current frontend behavior: Expects lowercase `'active' | 'inactive'`.
Required backend-compliant behavior: Match canonical `SCREAMING_SNAKE_CASE` (`'ACTIVE' | 'INACTIVE'`) per Rule 95.
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical uppercase status.

## Change FCR-141 — Consume `*Minor` `BIGINT` strings, `currencyCode`, and `netProfitMinor`

ID:                        FCR-141
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_comparison/schemas/AdminGymsComparisonSchemas.ts
Exact location:            `comparisonBranchSchema` & `useAdminGymsComparisonLogic.ts` (`DEFAULT_COMPARISON_CURRENCY_CODE = 'INR'`)
Current frontend behavior: Formats `revenue`/`expenses` with hardcoded `'INR'` and omits `*Minor`, `approvedExpensesMinor`, `paidPayrollMinor`, and `netProfitMinor`.
Required backend-compliant behavior: Format `*Minor` integer strings using each branch's returned `currencyCode` (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits `*Minor` strings, `currencyCode`, and safe integer mirrors.

## Change FCR-142 — Handle `equipmentCountAvailable: false` honestly until equipment inventory table exists

ID:                        FCR-142
Frontend file:             frontend/src/app/frontend_admin/admin_gyms/gyms_comparison/components/AdminGymsComparisonTable.tsx
Exact location:            `equipmentCount` benchmark row & `comparisonBranchSchema`
Current frontend behavior: Renders `equipmentCount` unconditionally as a live branch metric.
Required backend-compliant behavior: Display "N/A" or unavailable indicator when `equipmentCountAvailable === false` because no authoritative equipment table exists in `TENANT_DB` (Rule 03).
Blocking severity:         P2
Can backend proceed without this change: YES — backend honestly returns `equipmentCount: 0` with `equipmentCountAvailable: false` rather than fabricating counts.

## Change FCR-143 — Replace legacy page-shaped `list` URL with `/api/v1/admin/hr/performance`

ID:                        FCR-143
Frontend file:             frontend/src/app/frontend_admin/admin_hr/hr_performance_analytics/config/admin_hr_performance_analytics.url_config.ts
Exact location:            `ADMIN_HR_PERFORMANCE_ANALYTICS_API.list`
Current frontend behavior: Points to page-shaped legacy path `/frontend_admin/admin_staff_franchise/admin_hr/admin_hr_performance`.
Required backend-compliant behavior: Route through canonical REST endpoint `/api/v1/admin/hr/performance`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/hr/performance`.

## Change FCR-144 — Handle `ratingAvailable: false` honestly until staff rating table exists

ID:                        FCR-144
Frontend file:             frontend/src/app/frontend_admin/admin_hr/hr_performance_analytics/schemas/AdminHrPerformanceAnalyticsSchemas.ts
Exact location:            `staffPerformanceRecordSchema.rating` & table/KPI views
Current frontend behavior: Displays numeric `rating` (0..5) unconditionally as a live review score.
Required backend-compliant behavior: Render "N/A" when `ratingAvailable === false` because no staff review/rating table exists in `TENANT_DB` (Rule 03).
Blocking severity:         P1
Can backend proceed without this change: YES — backend honestly returns `rating: 0` with `ratingAvailable: false`.

## Change FCR-145 — Handle `membersAddedAvailable: false` honestly or surface `ptAssignmentsCount`

ID:                        FCR-145
Frontend file:             frontend/src/app/frontend_admin/admin_hr/hr_performance_analytics/schemas/AdminHrPerformanceAnalyticsSchemas.ts
Exact location:            `staffPerformanceRecordSchema.membersAdded` & table/KPI views
Current frontend behavior: Displays `membersAdded` as a live sales attribution count.
Required backend-compliant behavior: Render "N/A" when `membersAddedAvailable === false` (or display real `ptAssignmentsCount`) until `members.added_by` / `sales_staff_id` exists in `TENANT_DB` (Rule 03).
Blocking severity:         P1
Can backend proceed without this change: YES — backend honestly returns `membersAdded: 0`, `membersAddedAvailable: false`, plus real `ptAssignmentsCount`.

## Change FCR-146 — Document deterministic attendance-based `status` derivation and optional `branchId`/`?format=rag`

ID:                        FCR-146
Frontend file:             frontend/src/app/frontend_admin/admin_hr/hr_performance_analytics/api/admin_hr_performance_analytics_api.ts
Exact location:            `AdminHrPerformanceApi.fetchStaffPerformance`
Current frontend behavior: Does not pass `branchId` query filter to backend despite URL scope containing `branchId`.
Required backend-compliant behavior: Pass optional `branchId` UUIDv4 (or `'all'`) and acknowledge `status` (`EXCELLENT|AVERAGE|POOR`) derives from real `attendancePct` (`>=85` / `>=60` / `<60`, `0` logs -> `AVERAGE`).
Blocking severity:         P2
Can backend proceed without this change: YES — backend supports optional `branchId` and `?format=rag`.

## Change FCR-147 — Add `/api/v1` prefix to `ADMIN_PROFILE_OVERVIEW_API` endpoints

ID:                        FCR-147
Frontend file:             frontend/src/app/frontend_admin/admin_profile/profile_overview/config/admin_profile_overview.url_config.ts
Exact location:            `ADMIN_PROFILE_OVERVIEW_API.{fetchProfile,updateProfile,updatePassword}`
Current frontend behavior: Uses `/admin/adminProfile/*` without `/api/v1`.
Required backend-compliant behavior: Route through `/api/v1/admin/adminProfile/{fetchProfile,updateProfile,updatePassword}`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts all 3 canonical `/api/v1` routes.

## Change FCR-148 — Keep UUIDv4 `Idempotency-Key` header and handle password rotation sign-out message

ID:                        FCR-148
Frontend file:             frontend/src/app/frontend_admin/admin_profile/profile_overview/api/admin_profile_overview_api.ts
Exact location:            `AdminProfileApi.updatePassword`
Current frontend behavior: Sends `Idempotency-Key` and expects `data: null`, but does not explicitly reflect server revocation of other device sessions.
Required backend-compliant behavior: Preserve `Idempotency-Key` (UUIDv4) on both `updateProfile` and `updatePassword`, and surface the backend message indicating other active sessions have been signed out.
Blocking severity:         P2
Can backend proceed without this change: YES — backend returns `data: null` with safe revocation message.

## Change FCR-149 — Handle `ADMIN_PROFILE.PASSWORD_UNCHANGED` and phone digit bounds (`7..15` digits)

ID:                        FCR-149
Frontend file:             frontend/src/app/frontend_admin/admin_profile/profile_overview/schemas/AdminProfileOverviewSchemas.ts
Exact location:            `updateAdminPasswordPayloadSchema` & `updateAdminProfilePayloadSchema.phone`
Current frontend behavior: Checks password match and string length (`7..20`) without checking `newPassword !== currentPassword` or numeric digit count (`7..15` digits).
Required backend-compliant behavior: Enforce `newPassword !== currentPassword` and `7..15` digits in client validation matching backend errors `ADMIN_PROFILE.PASSWORD.UNCHANGED` and `ADMIN_PROFILE.PHONE.INVALID`.
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces both constraints server-side.

## Change FCR-150 — Add `/api/v1` prefix to `ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API.overview`

ID:                        FCR-150
Frontend file:             frontend/src/app/frontend_admin/admin_reports/reports_cross_domain_overview/config/admin_reports_cross_domain_overview.url_config.ts
Exact location:            `ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API.overview`
Current frontend behavior: Uses `/admin/reports/cross-domain/overview` without `/api/v1`.
Required backend-compliant behavior: Route through `/api/v1/admin/reports/cross-domain/overview`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/reports/cross-domain/overview`.

## Change FCR-151 — Optional `months` (`1..12`), `branchId`, and `peakWindowLabel = 'N/A'` handling

ID:                        FCR-151
Frontend file:             frontend/src/app/frontend_admin/admin_reports/reports_cross_domain_overview/api/admin_reports_cross_domain_overview.api.ts
Exact location:            `fetchCrossDomainOverview`
Current frontend behavior: Calls overview without `months` or `branchId` query parameters.
Required backend-compliant behavior: Optionally pass `months` (`1..12`) and `branchId` (UUIDv4 or `'all'`), and render `peakWindowLabel === 'N/A'` gracefully when zero check-ins exist.
Blocking severity:         P2
Can backend proceed without this change: YES — bare GET returns default 6-month tenant-wide overview matching schema 1:1.

## Change FCR-152 — Add `/api/v1` prefix to `ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API` endpoints

ID:                        FCR-152
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_membership_growth_report/config/admin_sales_membership_growth_report.url_config.ts
Exact location:            `ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API.{membership,branchReference}`
Current frontend behavior: Uses `/admin/reports/members` and `/admin/reports/members/branch-references` without `/api/v1` prefix.
Required backend-compliant behavior: Route through canonical `/api/v1/admin/reports/members` and `/api/v1/admin/reports/members/branch-references`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts both canonical `/api/v1` routes.

## Change FCR-153 — Route binary report export to async `POST /api/v1/admin/data-export/requests`

ID:                        FCR-153
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_membership_growth_report/config/admin_sales_membership_growth_report.url_config.ts
Exact location:            `ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API.export`
Current frontend behavior: Lists `/admin/reports/export` for synchronous report download.
Required backend-compliant behavior: Submit async export requests to `POST /api/v1/admin/data-export/requests` (`dataType: 'MEMBERS'`, `format: 'CSV' | 'PDF' | 'XLSX'`, Rule 110 48h expiry).
Blocking severity:         P2
Can backend proceed without this change: YES — synchronous binary export is intentionally withheld from this read-only module.

## Change FCR-154 — Document optional `?format=rag` and RFC UUIDv4 `branchId` validation

ID:                        FCR-154
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_membership_growth_report/api/admin_sales_membership_growth_report_api.ts
Exact location:            `fetchMembershipGrowthReport` query params & branch reference mock IDs
Current frontend behavior: Queries `from`, `to`, and optional `branchId` without noting `?format=rag` Markdown support or strict UUIDv4 validation (`'all'` allowed).
Required backend-compliant behavior: Ensure non-`'all'` `branchId` values are RFC UUIDv4 strings (`400` validation error otherwise); optional `format: 'rag'` returns `text/markdown; charset=utf-8`.
Blocking severity:         P2
Can backend proceed without this change: YES — default `json` output preserves `reportMembershipDataSchema` and `{ items }` branch reference schema 1:1.

## Change FCR-155 — Add `/api/v1` prefix to `ADMIN_SALES_MEMBERSHIP_REPORT_API.membershipReport`

ID:                        FCR-155
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_membership_report/config/admin_sales_membership_report.url_config.ts
Exact location:            `ADMIN_SALES_MEMBERSHIP_REPORT_API.membershipReport`
Current frontend behavior: Uses `/admin/sales/membership-report` without `/api/v1` prefix.
Required backend-compliant behavior: Route through canonical `/api/v1/admin/sales/membership-report`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/sales/membership-report`.

## Change FCR-156 — Consume `currencyCode` and `BIGINT` `*Minor` precision fields

ID:                        FCR-156
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_membership_report/components/membership_report/AdminSalesMembershipReportMembershipReport.tsx
Exact location:            `AdminSalesFormatCurrency(..., undefined, locale)` & `schemas/AdminSalesMembershipReportSchemas.ts`
Current frontend behavior: Passes `undefined` currency code (fail-closed) and omits `*Minor` string fields and `planId` UUID.
Required backend-compliant behavior: Pass returned `currencyCode` and format `BIGINT` `*Minor` strings without float math (Rule 109).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits `currencyCode`, `*Minor` strings, `planId`, and safe integer mirrors compatibly.

## Change FCR-157 — Handle `refundAttributed: false` honestly until `payments` FK exists

ID:                        FCR-157
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_membership_report/components/membership_report/AdminSalesMembershipReportMembershipReport.tsx
Exact location:            Per-plan `refund` column & `membershipReportItemSchema`
Current frontend behavior: Renders per-plan `refund` unconditionally as a live plan-attributed deduction.
Required backend-compliant behavior: Display "N/A" or unattributed indicator when `refundAttributed === false` (while `totals.refunds` shows real finalized `payment_refunds` across the scoped gym/branch) until `payments` gains a `subscription_id`/`plan_id` FK (Rule 03).
Blocking severity:         P1
Can backend proceed without this change: YES — backend honestly avoids fabricating per-plan refunds while returning exact `totals.refunds`.

## Change FCR-158 — Document UUIDv4 `branchId` (`'all'` allowed) and optional `?format=rag`

ID:                        FCR-158
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_membership_report/api/admin_sales_membership_report_api.ts
Exact location:            `AdminSalesApi.fetchMembershipReport`
Current frontend behavior: Omits optional `?format=rag` Markdown documentation and strict UUIDv4 `branchId` validation note.
Required backend-compliant behavior: Pass RFC UUIDv4 `branchId` (or omit/`'all'`); optional `format: 'rag'` returns `text/markdown; charset=utf-8`.
Blocking severity:         P2
Can backend proceed without this change: YES — default `json` response matches `membershipReportItemSchema` and `membershipTotalsSchema` 1:1.

## Change FCR-159 — Add `/api/v1` prefix to `ADMIN_SALES_MEMBERSHIPS_API.allMemberships`

ID:                        FCR-159
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_memberships/config/admin_sales_memberships.url_config.ts
Exact location:            `ADMIN_SALES_MEMBERSHIPS_API.allMemberships`
Current frontend behavior: Uses `/admin/sales/all-memberships` without `/api/v1` prefix.
Required backend-compliant behavior: Route through canonical `/api/v1/admin/sales/all-memberships`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/sales/all-memberships`.

## Change FCR-160 — Align `status`, `billingCycle`, `gender`, and `plan.tier` to uppercase enums

ID:                        FCR-160
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_memberships/constants/AdminSalesMembershipsConstants.ts
Exact location:            `ADMIN_SALES_MEMBERSHIP_STATUS` & `mocks/fixtures/AdminSalesMembershipsMockFixtures.ts`
Current frontend behavior: Expects lowercase `'active' | 'expired'`, `'annual' | 'quarterly' | 'monthly'`, TitleCase `'Gold' | 'Male'`.
Required backend-compliant behavior: Match canonical `SCREAMING_SNAKE_CASE` (`ACTIVE|EXPIRED|FROZEN|PENDING|CANCELLED`, `MONTHLY|QUARTERLY|SEMI_ANNUAL|ANNUAL|CUSTOM`, `BRONZE|SILVER|GOLD`, `MALE|FEMALE|OTHER|UNKNOWN`) per Rule 95.
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical uppercase enums.

## Change FCR-161 — Consume `currencyCode`, `*Minor`, `meta`, and masked `email`/`phone`

ID:                        FCR-161
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_memberships/schemas/AdminSalesMembershipsSchemas.ts
Exact location:            `memberSchema` & `AdminSalesMembershipsAllMemberships.tsx` (hardcoded `'INR'`)
Current frontend behavior: Expects hardcoded `'INR'`, omits `paidAmountMinor`/`pendingAmountMinor`/`currencyCode`/`meta`, and displays unmasked fixture email/phone.
Required backend-compliant behavior: Format `*Minor` strings using returned `currencyCode` (Rule 109), consume server `meta: PaginationMeta` (Rule 94), and display masked `email`/`phone` returned by backend (Rule 35).
Blocking severity:         P1
Can backend proceed without this change: YES — backend preserves base field keys compatibly while masking PII.

## Change FCR-162 — Replace non-UUID mock IDs (`m2`, `p2`, `b1`) with RFC UUIDv4 and document `?format=rag`

ID:                        FCR-162
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_memberships/mocks/fixtures/AdminSalesMembershipsMockFixtures.ts
Exact location:            `MOCK_ADMIN_ALL_MEMBERSHIPS[].{id,planId}` & `AdminSalesMembershipsMockHandlers.ts` branch map
Current frontend behavior: Uses synthetic non-UUID IDs (`m2`, `p2`, `b1`..`b4`).
Required backend-compliant behavior: Expect RFC UUIDv4 for `id`, `memberId`, `planId`, and `branchId` (`'all'` allowed); optional `format: 'rag'` returns PII-masked `text/markdown; charset=utf-8`.
Blocking severity:         P2
Can backend proceed without this change: YES — backend enforces UUIDv4 `branchId` and emits real RFC UUIDs.

## Change FCR-163 — Add `/api/v1` prefix to `ADMIN_SALES_PENDING_PAYMENTS_API.pendingPayments`

ID:                        FCR-163
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_pending_payments/config/admin_sales_pending_payments.url_config.ts
Exact location:            `ADMIN_SALES_PENDING_PAYMENTS_API.pendingPayments`
Current frontend behavior: Uses `/admin/sales/pending-payments` without `/api/v1` prefix.
Required backend-compliant behavior: Route through canonical `/api/v1/admin/sales/pending-payments`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts canonical `/api/v1/admin/sales/pending-payments`.

## Change FCR-164 — Align `status`/`billingCycle`/`gender` enums & consume `currencyCode`/`*Minor`/`meta`

ID:                        FCR-164
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_pending_payments/schemas/AdminSalesPendingPaymentsSchemas.ts
Exact location:            `pendingPaymentMemberSchema` & `AdminSalesPendingPaymentsPendingPayments.tsx` (hardcoded `'INR'`)
Current frontend behavior: Expects lowercase `'pending'`, `'annual'`, TitleCase `'Male'`, hardcoded `'INR'`, and omits `*Minor` & `meta`.
Required backend-compliant behavior: Match canonical uppercase enums (`PENDING|OVERDUE`, `MONTHLY|QUARTERLY|SEMI_ANNUAL|ANNUAL|CUSTOM`, `MALE|FEMALE|OTHER|UNKNOWN`), format `*Minor` with returned `currencyCode` (Rule 109), and read `meta: PaginationMeta` (Rule 94).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical enums, `*Minor`, `currencyCode`, and `meta`.

## Change FCR-165 — Move WhatsApp payment reminder dispatch server-side (Rule 35 PII masking)

ID:                        FCR-165
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_pending_payments/utils/AdminSalesPendingPaymentsWhatsAppFormatter.ts
Exact location:            Client-side WhatsApp link builder reading raw `phone`
Current frontend behavior: Constructs external `wa.me/91...` URL in the browser from `member.phone`.
Required backend-compliant behavior: Render masked `phone` (`••••••3210`) returned by the list API and send payment reminders through an authorized server-side dispatch command/provider job (Rule 35).
Blocking severity:         P1
Can backend proceed without this change: YES — backend strictly masks `email` and `phone` in list and RAG responses.

## Change FCR-166 — Replace non-UUID mock IDs (`m1`, `p1`, `b1`) with RFC UUIDv4 and document `?format=rag`

ID:                        FCR-166
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_pending_payments/mocks/fixtures/AdminSalesPendingPaymentsMockFixtures.ts
Exact location:            `MOCK_ADMIN_PENDING_PAYMENTS[].{id,planId}` & `BRANCH_ID_TO_NAME`
Current frontend behavior: Uses synthetic non-UUID IDs (`m1`, `p1`, `b1`..`b4`).
Required backend-compliant behavior: Expect RFC UUIDv4 IDs (`'all'` allowed for `branchId`); optional `format: 'rag'` returns PII-masked `text/markdown; charset=utf-8`.
Blocking severity:         P2
Can backend proceed without this change: YES — backend emits real RFC UUIDs and enforces UUIDv4 `branchId`.

## Change FCR-167 — Add `/api/v1` prefix to `ADMIN_SALES_STORE_SALES_API.{storeOrders,storeSummary}`

ID:                        FCR-167
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_store_sales/config/admin_sales_store_sales.url_config.ts
Exact location:            `ADMIN_SALES_STORE_SALES_API.{storeOrders,storeSummary}` & `tests/api/AdminSalesStoreSalesFeatureUrlContract.test.ts`
Current frontend behavior: Uses `/admin/sales/store-orders` and `/admin/sales/store-summary` without `/api/v1` prefix.
Required backend-compliant behavior: Route through canonical `/api/v1/admin/sales/store-orders` and `/api/v1/admin/sales/store-summary` (update FE URL contract test in lockstep).
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts both canonical `/api/v1` routes.

## Change FCR-168 — Align `status` uppercase & consume `currencyCode`/`*Minor`/`meta`

ID:                        FCR-168
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_store_sales/schemas/AdminSalesStoreSalesSchemas.ts
Exact location:            `storeOrderSchema`, `storeSummarySchema`, `AdminSalesStoreSalesStoreSales.tsx` (hardcoded `'INR'`)
Current frontend behavior: Expects lowercase `'paid'`, hardcoded `'INR'`, and omits `*Minor`, `currencyCode`, and `meta`.
Required backend-compliant behavior: Match canonical uppercase `PENDING|PAID|CANCELLED|REFUNDED` (Rule 95), format `*Minor` strings with returned `currencyCode` (Rule 109), and read `meta: PaginationMeta` (Rule 94).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits canonical enums, `*Minor`, `currencyCode`, `meta`, and safe integer mirrors.

## Change FCR-169 — Handle `methodAvailable: false` and `categoryAvailable: false` honestly

ID:                        FCR-169
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_store_sales/components/store_sales/AdminSalesStoreSalesStoreSales.tsx
Exact location:            Order payment `method` badge & `lowStockProducts[].category`
Current frontend behavior: Renders `order.method` and `product.category` unconditionally as live stored values.
Required backend-compliant behavior: Display "N/A" or hide badge when `methodAvailable === false` / `categoryAvailable === false` because `TENANT_DB.{store_orders,store_products}` (owned by `manager-sales-billing`) do not yet have `method`/`category` columns (Rule 03).
Blocking severity:         P1
Can backend proceed without this change: YES — backend honestly emits `'UNSPECIFIED'`/`'GENERAL'` with explicit availability flags instead of fabricating values.

## Change FCR-170 — Replace non-UUID mock IDs (`ord-1001`, `sp-1`, `b1`) with RFC UUIDv4 and document `?format=rag`

ID:                        FCR-170
Frontend file:             frontend/src/app/frontend_admin/admin_sales/sales_store_sales/mocks/fixtures/AdminSalesStoreSalesMockFixtures.ts
Exact location:            `MOCK_ADMIN_STORE_ORDERS[].{id,branchId}` & `MOCK_ADMIN_STORE_PRODUCTS[].id`
Current frontend behavior: Uses synthetic non-UUID IDs (`ord-1001`, `sp-1`, `b1`..`b4`).
Required backend-compliant behavior: Expect RFC UUIDv4 IDs (`'all'` allowed for `branchId`); optional `format: 'rag'` returns PII-masked `text/markdown; charset=utf-8`. Note `customerPhone` is masked (`••••••3210`) per Rule 35.
Blocking severity:         P2
Can backend proceed without this change: YES — backend emits real RFC UUIDs and masks `customerPhone`.

## Change FCR-171 — Add `/api/v1` prefix to `ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API` endpoints

ID:                        FCR-171
Frontend file:             frontend/src/app/frontend_admin/admin_security/security_audit_logs_explorer/config/admin_security_audit_logs_explorer.url_config.ts
Exact location:            `ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API.{base,detail,kpis,actors}`
Current frontend behavior: Uses `/admin/audit-logs*` without `/api/v1` prefix.
Required backend-compliant behavior: Route through canonical `/api/v1/admin/audit-logs{,/kpis,/actors,/:id}`.
Blocking severity:         P0
Can backend proceed without this change: YES — backend mounts all 4 canonical `/api/v1` routes.

## Change FCR-172 — Align `severity` enum to uppercase `HIGH|MEDIUM|LOW` & consume `meta: PaginationMeta`

ID:                        FCR-172
Frontend file:             frontend/src/app/frontend_admin/admin_security/security_audit_logs_explorer/types/AdminSecurityAuditLogsExplorerTypes.ts
Exact location:            `AuditSeverity` & `auditLogSchema`
Current frontend behavior: Expects lowercase `'high' | 'medium' | 'low'` and omits `meta: PaginationMeta`.
Required backend-compliant behavior: Match canonical uppercase `HIGH|MEDIUM|LOW` (Rule 95) and read `meta` pagination metadata (`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage`).
Blocking severity:         P1
Can backend proceed without this change: YES — backend emits `data: AuditLogView[]` matching `z.array(auditLogSchema)` plus top-level `meta`.

## Change FCR-173 — Route audit-log CSV export to async `POST /api/v1/admin/data-export/requests`

ID:                        FCR-173
Frontend file:             frontend/src/app/frontend_admin/admin_security/security_audit_logs_explorer/api/admin_security_audit_logs_explorer_api.ts
Exact location:            `exportAuditLogs` (`BINARY_EXPORT_CONTRACT_UNVERIFIED`) & `ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API.export`
Current frontend behavior: Throws contract block because no binary export endpoint exists at `/admin/audit-logs/export`.
Required backend-compliant behavior: Submit async export requests to `POST /api/v1/admin/data-export/requests` (Rule 110 48h expiry).
Blocking severity:         P2
Can backend proceed without this change: YES — synchronous binary export is intentionally withheld from this read-only module.

## Change FCR-174 — Handle redacted `before`/`after` values, absent `userAgent`, and optional `?format=rag`

ID:                        FCR-174
Frontend file:             frontend/src/app/frontend_admin/admin_security/security_audit_logs_explorer/schemas/AdminSecurityAuditLogsExplorerSchemas.ts
Exact location:            `auditLogDetailSchema` (`userAgent`, `before`, `after`)
Current frontend behavior: Expects optional `userAgent` (not stored in `MASTER_DB.audit_logs`) and unredacted snapshots.
Required backend-compliant behavior: Treat `userAgent` as absent/optional, render `'[REDACTED]'` values cleanly (Rules 17 & 35), and optionally query `?format=rag` for Markdown output.
Blocking severity:         P2
Can backend proceed without this change: YES — backend recursively redacts secrets/PII before returning `before`/`after`.
