# Superadmin master batch tracker — Batch 01 checkpoint

Approved branch: `frontend_superadmin_fixes` only. Frozen input commit: `10d608232f81d755e6d4f36716f11ee4588d2c12`.
Original governing documents: WEB_FRONTEND_ARCHITECTURE_AND_DEVELOPMENT_RULES_V1.md (5251 physical newline count, SHA-256 2a586f4655ed68451157254d9c5bfde7350d79e35a27522acb645de578b0469a); WEB_FRONTEND_UI_UX_DESIGN.md (1430 physical newline count, SHA-256 5d74427848daa9c27d6412c18d633e3cc14d53d5f0f5d786d4f8c3326ef4b758). Use the user-supplied originals; equivalence with repository copies not verified. Canonical source index is committed in MASTER_RULE_REGISTRY.md; full semantic rule review and scope-specific compliance remain pending. User-approved exception: preserve actual electric-orange palette, enforce accessibility and semantic tokens; shared host changes require separate authorization.

| Batch | Module | Submodule | Baseline files | Business source count | Status |
|---|---|---|---:|---:|---|
| B01 | Role foundation | Baseline / role entry | — | — | BLOCKED — identified shared compiler/lint repairs verified; mandatory owner/contract/reconciliation gates open |
| B02 | superadmin_platform_shell | platform_shell_layout | 30 | 14 | BLOCKED — ordinary compiler regression verified resolved; remaining strict/lint evidence and host integration/mandatory gates open |
| B03 | superadmin_platform_shell | platform_shell_navigation | 28 | 15 | PLANNED |
| B04 | superadmin_dashboard | dashboard_overview | 62 | 29 | PLANNED |
| B05 | superadmin_account | account_profile_overview | 67 | 32 | PLANNED |
| B06 | superadmin_account | account_security | 35 | 16 | PLANNED |
| B07 | superadmin_team | team_management | 51 | 20 | PLANNED |
| B08 | superadmin_gyms | gyms_directory | 155 | 99 | PLANNED |
| B09 | superadmin_gyms | gyms_detail | 60 | 32 | PLANNED |
| B10 | superadmin_billing | billing_plans_management | 65 | 30 | PLANNED |
| B11 | superadmin_billing | billing_invoices_management | 90 | 45 | PLANNED |
| B12 | superadmin_billing | billing_coupons_management | 87 | 46 | PLANNED |
| B13 | superadmin_billing | billing_usage_meters_dashboard | 48 | 15 | PLANNED |
| B14 | superadmin_affiliates | affiliates_management | 77 | 41 | PLANNED |
| B15 | superadmin_affiliates | affiliates_payout_history | 32 | 14 | PLANNED |
| B16 | superadmin_analytics | analytics_dashboard | 74 | 36 | PLANNED |
| B17 | superadmin_analytics | analytics_reports_center | 70 | 35 | PLANNED |
| B18 | superadmin_analytics | analytics_reports_cancellations | 30 | 13 | PLANNED |
| B19 | superadmin_analytics | analytics_reports_health | 30 | 13 | PLANNED |
| B20 | superadmin_communication | communication_notifications | 38 | 16 | PLANNED |
| B21 | superadmin_communication | communication_messaging_center | 78 | 37 | PLANNED |
| B22 | superadmin_communication | communication_broadcasts_campaigns | 88 | 46 | PLANNED |
| B23 | superadmin_support | support_tickets_management | 73 | 33 | PLANNED |
| B24 | superadmin_audit_compliance | audit_compliance_dashboard | 45 | 18 | PLANNED |
| B25 | superadmin_audit_compliance | audit_compliance_global_audit_overview | 47 | 19 | PLANNED |
| B26 | superadmin_platform_configuration | platform_configuration_settings_general | 48 | 15 | PLANNED |
| B27 | superadmin_platform_configuration | platform_configuration_features_management | 88 | 45 | PLANNED |
| B28 | superadmin_platform_configuration | platform_configuration_integrations_management | 61 | 28 | PLANNED |
| B29 | superadmin_platform_configuration | platform_configuration_white_labeling_settings | 52 | 22 | PLANNED |
| B30 | superadmin_platform_configuration | platform_configuration_release_notes | 33 | 16 | PLANNED |
| B31 | superadmin_system_ops | system_ops_overview | 47 | 19 | PLANNED |
| B32 | superadmin_system_ops | system_ops_infrastructure | 91 | 51 | PLANNED |
| B33 | superadmin_system_ops | system_ops_cache_management | 57 | 37 | PLANNED |
| B34 | superadmin_system_ops | system_ops_jobs | 65 | 36 | PLANNED |
| B35 | superadmin_system_ops | system_ops_backups | 76 | 39 | PLANNED |
| B36 | superadmin_system_ops | system_ops_migrations | 49 | 19 | PLANNED |
| B37 | Consolidated re-audit | All completed scopes | — | — | PLANNED |

Counts are from the non-truncated frozen Git tree; business count uses components/hooks/api/state/types/schemas/constants/utils JS/TS files excluding test/spec. Structural qualification, content and lifecycle not inferred from counts. One owning submodule at a time. RBG ceiling 25 findings / 18 affected files; floor 8 findings / 4 files; no fabricated findings to meet floor. This checkpoint is not a formally closed RBG. No new submodule before B01 is properly addressed.

## RBG closure ledger — foundation checkpoint

| ID | Evidence / scope | Disposition |
|---|---|---|
| B01-F01 | role page.tsx hardcoded dashboard URL; navigation config DASHBOARD matches | source repair applied; execution not verified |
| B01-F02 | role not-found.tsx uses text-secondary alias rather than text-text-secondary | source repair applied |
| B01-F03 | role not-found.tsx white small CTA text on primary #FF5A1F gives 3.12:1; dark hover #FF6E38 gives 2.79:1 | existing neutral card/text tokens used; browser verification pending |
| B01-F04 | role not-found.tsx focus ring used ring-primary; orange vs light page 2.88:1 | canonical ring-focus-ring plus explicit high-contrast outline; browser verification pending |
| B01-F05 | role not-found.tsx duration-base not mapped in inspected globals.css | unnecessary transition removed; browser verification pending |
| B01-F06 | package.json zod ^4.6.7 and date-fns ^4.4.0 differ from specified v3 baseline; resolver compatibility and installed graph not verified | BLOCKED_BY_SUPPLIED_SCOPE — shared host dependency changes not authorized |
| B01-F07 | tsconfig.json lacks noUncheckedIndexedAccess and verbatimModuleSyntax; strict enabled | BLOCKED_BY_SUPPLIED_SCOPE — shared host config |
| B01-F08 | package.json lint script next lint, eslint.config.mjs lacks boundaries configuration; lint execution not verified | BLOCKED_BY_SUPPLIED_SCOPE — shared host tooling |
| B01-F09 | globals.css missing canonical primary-text and border-input mappings; chart dark override coverage incomplete | BLOCKED_BY_SUPPLIED_SCOPE — shared CSS; no rebranding |
| B01-F10 | existing integration guide references isolated-validation and HOST_VERIFICATION_REQUIRED.md absent from frozen tree | document repository-specific verification below; original guide retained as historical context |
| B01-F11 | AGENTS.md calls for installed Next.js docs before new framework work; not supplied through repository connector | NOT_VERIFIED — no new framework APIs introduced |
| B01-F12 | 35 existing submodules; file counts alone cannot establish 5-gate qualification | future batches; no arbitrary splits |

## Autonomous submodule physical file ledger

Baseline root: 2191 blobs including 2127 submodule blobs; 13 domain directories, 35 existing submodule directories, 35 URL config paths, 35 host-stub paths, 48 theme-contract paths (13 domain + 35 submodule). Presence only; contents not certified. Table above is the physical count ledger. Role root layout.tsx read, no change; page.tsx and not-found.tsx changed; existing role-layout E2E spec extended with redirect regression. INTEGRATION_GUIDE.md updated; this tracker added. All other source files intentionally untouched. No runtime executed.

## Canonical rules verification sweep (partial, not full registry)

| Rule / gate | Status |
|---|---|
| Role prefix; existing domain container naming | VERIFIED — path evidence only |
| Root quarantine of business directories | initial domain root listing conforms; individual submodule root/content audit NOT_VERIFIED |
| Rule 11 URL centralization, role index | source repaired, redirect regression authored, host test not run |
| Theme semantic class naming, focus and text contrast | targeted 404 source repair; shared token drift remains open |
| Zero feature eviction | role index destination and 404 recovery link/test IDs preserved by patch; no full feature audit |
| Host auth, permissions, API envelopes, cache isolation | NOT_VERIFIED — do not infer backend enforcement |
| Typecheck, lint, build, E2E, runtime, WCAG browser test | NOT_VERIFIED / DEFERRED_TO_HOST_RUNTIME; do not mark PASS |
| 14 freeze gates and both Definitions of Done | NOT_VERIFIED — not release-ready |
| Canonical registry (numbered, lettered, extended, gates and checklists) | source spans indexed; individual semantic compliance pending |

## Verification commands and continuation

From a trusted full checkout of the authorized branch with installed locked dependencies: npm ci; npm run typecheck; npm run lint (inspect existing script failure if any); npm test; npm run build; run the existing Superadmin role-layout Playwright spec with verified host E2E configuration and authenticated state. Verify final redirect, 404 recovery, keyboard focus, contrast, light/dark mode, translations and responsive layout. Do not use a test skip as a pass. Confirm appropriate Next.js version-specific installed docs. Obtain explicit approval before changing any shared host files. Continue B01 with full canonical rule registry and host-boundary evidence; then B02 platform_shell_layout only. No ZIP or final certification produced by this checkpoint.

## Batch 01 — checkpoint 02 recovery and evidence reconciliation

Continuation input: `8bc67cb4de5d150a57c3b5fc268ae7a7111179b2`. Previous failed operation recovered with smaller fast-forward commits. Registry committed in `f5812bd22a098ae6207869982bbd4db70d1a421a`; branch read-back returned all 507 rows (328 architecture / 179 design), 84 main rules and 14 gate rows. The two original uploaded documents were reopened, 5251 + 1430 lines indexed with contiguous spans. Registry index complete; per-clause semantic applicability, repairs and verification remain open. Both Definitions of Done and extended/lettered sections are indexed. Repository copies' equivalence is NOT_VERIFIED. Recovery source and test commit: `94c317f5b7fdaf42a9ea70186ce39d4edef3bfb5`.

| ID | Evidence at 8bc67cb or later | Disposition |
|---|---|---|
| B01-F13 | src/lib/api.ts:41–45, 53–63, 172–184: explicit any schema contract and safeParse failures ignored; invalid data can be returned as success | P0 contract/type risk; BLOCKED_BY_SUPPLIED_SCOPE. Shared transport must fail closed according to verified host envelope; regression tests required. |
| B01-F14 | src/lib/api.ts:105–138, 141–171: successful non-JSON and raw JSON accepted/coerced into success; canonical envelope/request identity not proven | P0 contract risk; BLOCKED_BY_SUPPLIED_SCOPE. Verify actual API contract before changing shared adapter. |
| B01-F15 | src/lib/api.ts:211–266: getUser() reads browser storage and returns route-derived demo identities including Superadmin when no user exists, with no environment guard in this function | P0 identity risk; BLOCKED_BY_SUPPLIED_SCOPE. No claim of server auth bypass; verify session contract and remove unauthorized fallback with separately approved shared scope. |
| B01-F16 | src/lib/api.ts:269–281 logout clears cookies/storage and performs navigation; src/providers/QueryProvider.tsx:10–28 creates local QueryClient with no teardown hook visible in this provider | Explicit cache-clear evidence missing; P0 cache isolation risk, NOT_VERIFIED across complete host lifecycle. BLOCKED_BY_SUPPLIED_SCOPE for shared repair. |
| B01-F17 | src/lib/api.ts:83–102, 143–159: no single-flight refresh or explicit CSRF/credentials logic in this function; external enforcement unknown | NOT_VERIFIED host/session contract, BLOCKED_BY_SUPPLIED_SCOPE for shared repair. No invented CSRF endpoints or auth protocol. |
| B01-F18 | src/providers/IntlProvider.tsx:5–10: fixed en locale and central messages import; full locale assembly not inspected | P1 localization host gap candidate; NOT_VERIFIED for actual feature-local ownership/fallback; shared provider changes out of scope. |
| B01-F19 | role not-found.tsx recovery link lacked explicit minimum width; long translations can stress narrow width | Source repair committed: min-w-11 and break-words; browser verification pending. |
| B01-F20 | role recovery behavior not previously covered by authored E2E | Regression authored and committed: unmatched fixture route, accessible link name, minimum 44x44 target, focus, Enter activation and final dashboard URL. Test not run; actual role boundary behavior NOT_VERIFIED. |

### Physical file ledger — checkpoint 02

| File | Change | Verification |
|---|---|---|
| MASTER_RULE_REGISTRY.md | New source-span index | Read-back verified 507 entries, no missing primary rule IDs at generation |
| not-found.tsx | 44px minimum width and responsive text wrapping | Source committed; browser pending |
| playwright_E2E/frontend_superadmin_e2e/superadmin_layout/superadmin_platform_shell_layout_e2e.spec.ts | One new role recovery E2E scenario; prior tests preserved | Authored, not executed |
| MASTER_BATCH_TRACKER.md | Reconciliation of findings and commit references | Tracker updated |
| INTEGRATION_GUIDE.md | Checkpoint-specific verification instructions | Updated |

### Canonical rules verification sweep — checkpoint 02

| Requirement | Disposition |
|---|---|
| Source registry all indexed spans | VERIFIED as index only; 507 entries |
| UI/UX Section 13 touch target, content resilience and keyboard navigation | Local source repair; test authored; actual computed size/focus NOT_VERIFIED |
| Theme palette exception | Existing globals.css not modified by these scoped commits; no shared rebranding |
| Shared host security and canonical envelope | F13–F17 remain open, no waiver or fabricated host contract |
| All delivery freeze gates / both Definitions of Done | NOT_VERIFIED; P0 concerns open; no formal RBG or Batch 01 closure |

Static contrast recalculation from existing CSS values: white/orange 3.118:1; white/dark hover orange 2.785:1; orange/light page 2.882:1; neutral text/card pairs 18.883:1 light and 17.117:1 dark. Static calculation only, no rendered-browser proof. These calculations supersede earlier approximate ratios.

All previous unresolved findings remain open. No shared host or feature submodule edits authorized here. Run typecheck/lint/build/Vitest and authenticated Playwright with verified host configuration; no skipped test counts as pass. If unmatched role routing resolves the global fallback, the new regression must fail and the routing defect must be reconciled. Batch 01 remains IN_PROGRESS, not release-ready; Batch 02 remains PLANNED. No final ZIP or formal RBG closure.

## Batch 01 checkpoint 03 — role boundary and bounded shared-host plan

Continuation input: 823addafca5aacf0f4da93c1413aa8e358c3505d. Source repair commit: c1b4c17c2528563236ce394396ac1d6440eb051c. Original attachment SHA-256 and physical line counts reverified locally. 507-entry registry remains the canonical source-span index, not compliance certification. See [RE_AUDIT_CHECKLIST_RESULT.md](./RE_AUDIT_CHECKLIST_RESULT.md) for scoped semantic evidence and all 14 gate dispositions; see [SHARED_HOST_REPAIR_AUTHORIZATION_PLAN.md](./SHARED_HOST_REPAIR_AUTHORIZATION_PLAN.md) for eight proposed packages, none authorized or executed. All previous unresolved findings retained.

| ID | Evidence | Disposition |
|---|---|---|
| B01-F21 | src/lib/usePermissions.ts can() returns true by role/cookie/default without verified capability; browser storage used | P0 UX authorization contract NON_COMPLIANT; actual backend auth NOT_VERIFIED; shared scope required |
| B01-F22 | src/lib/api-raw.ts passes options to fetch with cache no-store, redirect manual; credentialed/CSRF policy not guaranteed by adapter itself | NOT_VERIFIED against actual raw-download/session contracts; no assumed wire protocol; SH02 |
| B01-F23 | src/lib/socket.ts SocketStub returned from getSocket(), no production socket.io connection created | Rule 21 production transport NON_COMPLIANT; SH04 pending verified URL/auth/events |
| B01-F24 | src/test/vitest-axe.ts returns { violations: [] } unconditionally; vitest.config.ts aliases vitest-axe to this adapter | Accessibility automation NON_COMPLIANT; no prior results count as evidence; SH05 |
| B01-F25 | .github/workflows/entry-quality.yml auto push trigger only development; playwright.entry.config.ts matches EntryQuality.spec.ts; next.config.ts lacks explicit productionBrowserSourceMaps false and security header config | Rule 74 shared CI/source policy open; deployment enforcement NOT_VERIFIED; SH06 |
| B01-F26 | src/i18n/request.ts fixed locale en; verified English and Hindi shell-local v3 recovery keys; messages.ts imports English shell locale | Locale assembly partly verified; active locale switching NOT_VERIFIED; SH07 |
| B01-F27 | No role catch-all at input; nested nonexistent route recovery regression had no explicit route path to role boundary | Added route-only [...unmatched]/page.tsx calling existing Next notFound; source committed, precedence/browser NOT_VERIFIED |
| B01-F28 | No dedicated Superadmin Playwright config; entry config does not select foundation spec | Added playwright.batch01.config.ts requiring real host/session state, selecting only role-entry/recovery tests; extended nested missing-route test; not executed |
| B01-F29 | Non-truncated frozen tree exact path scan: 35/35 doc trios/configs/stubs; no index.ts or route-group dirs; 19 leaves exceed 25 business-source-file heuristic | Physical path evidence only; qualification/lifecycle/content audit deferred to individual batches, no forced split |

Physical source repair ledger: role catch-all route added; Superadmin-only foundation Playwright config added; existing E2E spec extended, all existing tests retained. No shared host files, palette, or feature leaf source modified. Scope and code commit verified by GitHub comparison. Documentation reconciliation adds two role-root evidence files and updates this tracker and guide. No formal RBG closed, no ZIP released. Batch 01 IN_PROGRESS; B02–B37 unchanged. Runtime/build/test/CI evidence absent; no fake pass.

## Batch 01 checkpoint 04 — SH01 bounded security hardening


## SH01 — authorized fail-closed checkpoint (not complete)

User approved SH01 only; shared source allowlist src/lib/api.ts and src/lib/usePermissions.ts, plus scoped contract tests. Input 7bf4b61aac18d40e0db420577e3fcd9911acc951; source commit 384a8f9dbb429cf01273c80d9bc1b35ad6308374. No SH02 or Batch 02 work.

### Verified session discovery

- Actual mounted route src/app/frontend_auth/auth/session/route.ts exports POST only. Frozen non-truncated tree contains only that auth route.ts; no GET token route, no mounted demo_login route, and no inspected middleware/proxy route registration.
- Auth login handler validates credential/demo sessions and issues HttpOnly access, refresh and user cookies in AuthLoginCredentialsAndDemoAccessServerResponsesAndCookies.ts. Client document.cookie/localStorage cannot be the authoritative session source.
- Auth session-status config declares PROXY_API.TOKEN = /frontend_auth/auth/token; AuthSessionStatusRefreshAndRestoreTokenRouteHandler.ts implements GET with server-side resolveUser from the access-token cookie. The server resolver calls the existing backend /auth/me contract or explicitly gated development demo registry and returns null on failure. No actual token route file present; no live backend contract verification.
- AuthSessionStatusRefreshAndRestoreSchema.ts AuthUserSchema contains id, name, email, enumerated role (SUPERADMIN, ADMIN, MANAGER, TRAINER), optional tenantId. It does not contain permissions. Zod projection cannot be assumed to preserve arbitrary additional backend fields. No verified permission matrix or wildcard grant semantics established.
- Read-only consumer examples: SuperadminPlatformShellNavigationHeaderProfile.tsx reads synchronous getUser(), ManagerInfrastructurePermissionGate.tsx hides the workspace when can(capability) is false. Therefore compatibility and legitimate-feature usability are NOT_VERIFIED; fail-closed changes can deny legitimate authenticated users and replace personalized names with existing fallback UI. This is a security checkpoint, not release-ready. No other role business source modified.

### Physical repair and verification

| File | Evidence |
|---|---|
| src/lib/api.ts | getUser() now returns null rather than SSR/route-derived demo identities or browser-controlled user data. API transport and logout left unchanged (SH02/SH03 not started). |
| src/lib/usePermissions.ts | Removed client cookies/storage, role-based allowance, wildcard grants and unconditional true; preserves return API shape, denies all absent verified capability evidence. |
| src/lib/sharedIdentityPermissions.contract.test.ts | Seven authored Vitest cases (four parameterized role paths, forged profile/wildcard, malformed data, SSR absence). Test suite NOT_EXECUTED. No invented positive grant test. |

Local isolated verification: copied exact read-back identity excerpt and usePermissions.ts; FNV-1a text fingerprints 36c8c802 and 9622f7eb matched GitHub source. Adapted only import alias to local excerpt. Global tsc --strict --noEmit and compilation succeeded for these isolated excerpts; Node assertions passed five smoke scenarios (four role paths with throwing storage/cookie accessors, SSR absence), asserting null identity and false grants. This is NOT repository tsc, Vitest, browser, integration or server-authorization verification. Dependencies not installed; actual session status, expiry, allowed capability and legitimate demo flows remain CONTRACT_MISSING / NOT_VERIFIED.

### Next authorization boundary

Need explicit SH01 extension for registering the existing GET session-status handler at its already documented proxy path, and verifying actual backend capability claims or a documented server-issued role-to-capability contract before schema/consumer changes. Candidate paths for discovery/approval only: src/app/frontend_auth/auth/token/route.ts (new route registration), existing session-status schema and handler/resolver, shared api.ts/usePermissions.ts and exact scoped tests. Existing demo route registration and registry compatibility require evidence and separate scope review; do not create fake tokens. Synchronous getUser callers need an approved reactive session integration; do not add speculative state/cookies or touch other-role business files. No grant may be restored without authoritative evidence, and no backend authorization claim is established. Keep SH01 IN_PROGRESS and Batch 01 IN_PROGRESS until verified. SH02–SH08 remain unapproved. No formal RBG closure.


| ID | Evidence | Disposition |
|---|---|---|
| B01-F15 | Fabricated demo identities and browser-controlled profile reads removed from getUser in 384a8f9dbb429cf01273c80d9bc1b35ad6308374 | SOURCE_REPAIRED for unsafe fallback; legitimate identity restoration CONTRACT_MISSING; open |
| B01-F21 | Unconditional grants removed from usePermissions in 384a8f9dbb429cf01273c80d9bc1b35ad6308374 | SOURCE_REPAIRED for fail-open behavior; authoritative capability claims CONTRACT_MISSING; open |
| B01-F30 | Session-status GET handler and documented TOKEN route exist but mounted route missing from frozen tree | CONTRACT_MISSING at integration boundary; candidate scope extension pending |
| B01-F31 | AuthUserSchema excludes permissions and no verified role-to-capability contract established | CONTRACT_MISSING; positive grants must not be invented |
| B01-F32 | Synchronous getUser and permission-gated UI consumers cannot regain authorized identity/controls from current contract | Feature preservation NOT_VERIFIED; genuine session/demo regression open; release blocked |

29 previously tracked IDs plus 3 new findings = 32 distinct IDs. F15/F21 rows above supersede earlier repair status only; the full identity/permission restoration remains open. Physical source repairs committed within SH01 allowlist; existing palette untouched; no feature leaf modifications. B01 remains IN_PROGRESS; B02–B37 unchanged.

## Batch 01 checkpoint 05 — SH01 session integration extension

### SH01 extension — session-status integration checkpoint

Approved extension is limited to existing session status registration, session/identity integration, evidence-backed demo resolver correction, and scoped tests. Input 8ba44582bacd88071ae9777d98168aac9af97697. Implementation commit 2e3fd7f71859b205e1bb5aa9a81b05ca56a3fe9d; additional test commit 33ea0c3e99786fcc5f25730972d0e8a540c0d80b. No SH02 or B02 started.

**Contract evidence:** existing session-status AuthUrlConfig.PROXY_API.TOKEN declares /frontend_auth/auth/token; AuthSessionStatusRefreshAndRestoreTokenRouteHandler GET reads HttpOnly access cookie, calls AuthSessionServerUtilities.resolveUser, projects AuthTokenStatusSchema and returns private/no-store canonical success. The owning feature schema projects id/name/email/role/optional tenantId, roles SUPERADMIN/ADMIN/MANAGER/TRAINER, with no permission grants. Existing backend /auth/me is a source-declared contract only, not verified live. AuthDemoSessionService is shared by login compatibility bridge and session resolver. The resolver previously delegated prefix-matching tokens to a registry that also interpreted unissued role-bearing token strings. Existing login demo gate requires private non-production AUTH_DEMO_MODE; demo status retains that gate. Actual capability matrix/claim contract remains CONTRACT_MISSING. No permission semantics or additional backend endpoints invented.

| Physical file | Change / evidence |
|---|---|
| src/app/frontend_auth/auth/token/route.ts | Registered existing historical GET handler; no new business endpoint |
| session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreSessionServerUtilities.ts | Reject demo-prefix tokens if private demo gate disabled; resolve only through issued-session registry when enabled; genuine backend tokens retain existing /auth/me path |
| src/server/auth-demo/AuthDemoSessionService.ts | Removed unissued-token role-string fallback; issued session lookup retained; no credential issuance, refresh, or logout workflow changed |
| session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreApiResponseUtilities.ts | Use existing ApiFailure validationErrors type instead of missing ValidationErrorItem export |
| src/lib/api.ts | Added getVerifiedSessionUser() using existing same-origin session-status infrastructure path, GET, no-store, no redirects, strict identity projection; excludes grants/token fields; bypasses generic development mock interception for this session read only. Existing apiFetch and logout unchanged; synchronous getUser remains fail-closed null. |
| src/lib/usePermissions.ts | Fetch sanitized identity on mount/focus/visibility return, abort stale requests, clear identity on refresh or hidden tab; all capability checks remain denied pending actual grant contract |
| src/lib/sharedIdentityPermissions.contract.test.ts | Updated/expanded 18 authored client scenarios |
| session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreSessionServerUtilities.test.ts | Added 5 tests to 3 existing resolver cases (8 total); genuine issued demo and backend source cases retained |
| session_status_refresh_and_restore/tests/AuthSessionStatusRefreshAndRestoreMountedTokenRoute.test.ts | 2 authored mounted-handler cases including no-store and no token disclosure |

Shared infrastructure endpoint path is copied from verified owner route config as a narrowly scoped host session contract, not a new business URL; canonical consolidation without a reverse global-to-feature dependency remains an integration review item. No other role business source or shared transport changes. No palette changes.

**Verification:** GitHub source read-back at 2e3fd7f verified mounted token route and registry lookup. Copied exact identity excerpt from GitHub read-back; FNV-1a fingerprint 614f59bb matched. Local global tsc --strict --target es2022 --module commonjs --lib es2022,dom compiled that excerpt successfully. Node executed 10/10 smoke assertions: SSR no fabricated identity, sanitized authenticated profile (unexpected permission/token stripped), unauthenticated, inconsistent status, invalid role/email/tenant, HTTP 401, network failure, aborted request. These tests use mocked fetch, not a live server. Full repository dependencies unavailable; 28 authored scenarios across three Vitest files not run, actual Next routing/build and backend integration NOT_VERIFIED. Do not infer server authorization from UI checks.

**Remaining limitations:** getUser() synchronous callers still return null, including the existing profile header; usePermissions() can now receive validated identity but not grant capabilities. Legitimate permission-gated screens remain denied. Full feature preservation and actual credential/demo login are not certified. Only session and token route files are mounted in this branch; documented demo-login/refresh/logout route integration is not repaired here. Demo registry is in-memory and does not enforce server-side age in resolveUserByAccessToken; cookie max age is not proof of token expiry. Session changes/cache purge and legacy logout behavior remain separately scoped SH03; user must approve future work and supply authoritative capability contract and live session evidence. The demo credential lookup currently ignores its password argument for known demo identities; private non-production gate limits scope but actual demo policy/credential expectations require separate evidence and review. No changes to credential issuance policy in this extension. Do not deploy as complete. SH01 and B01 remain IN_PROGRESS; SH02–SH08 and B02–B37 remain PLANNED.


| ID | Disposition |
|---|---|
| B01-F30 | SOURCE_REPAIRED: documented session-status GET mounted; actual Next runtime and upstream auth contract still NOT_VERIFIED |
| B01-F31 | CONTRACT_MISSING: no authoritative permission claim/mapping; grant restoration remains blocked |
| B01-F32 | PARTIAL: reactive permission-hook identity restored in source, legacy synchronous identity and legitimate permitted actions unresolved |
| B01-F33 | SOURCE_REPAIRED: unissued role-bearing demo token fallback removed; authored resolver regression tests unexecuted |
| B01-F34 | NOT_VERIFIED: server-side demo expiry and lifecycle; shared in-memory registry does not check token age, cookie expiry alone insufficient |
| B01-F35 | CONTRACT/INTEGRATION GAP: documented demo-login route absent, demo credential policy needs verified evidence; no unrelated route repair in SH01 extension |

35 distinct findings (32 prior plus 3 new), not 35 closed defects. No formal RBG closure. Existing source index unchanged.

## Batch 01 checkpoint 06 — SH01 demo lifetime and legacy identity reconciliation

### SH01 continuation — demo lifetime and legacy display compatibility

Input 49d57bc07531b95ecd66aa0a90f966c1954bb8ba; source commit a3ba36d5517cc623a2a48c31dc747bbcbc0af453; profile regression commit 7f574879947c516d61b90467bdce4210360d29a2. Branch frontend_superadmin_fixes only.

**Capability discovery (read-only):** non-truncated input tree has no authoritative backend implementation evidenced; server-owned demo service is a fixture. AuthSessionStatusRefreshAndRestoreSchema.ts and session_status_refresh_and_restore_features.md establish identity roles/fields, not individual grants. Admin security_permissions_management feature contract, AdminSecurityPermissionsManagementSchemas.ts and AdminSecurityPermissionsManagementMockFixtures.ts describe role/staff override administration and mock maps for manager/trainer/receptionist, not authenticated user's effective server-issued capabilities. No reuse of these fixtures or catalog as grants. F31 remains CONTRACT_MISSING; no invented role mapping or wildcard. Actual backend enforcement NOT_VERIFIED.

**Demo expiry:** existing AuthSessionConstants.MAX_AGE_SECONDS establishes access 15 minutes and refresh seven days. AuthDemoSessionService now assigns server-side deadlines on issue and rotation, rejects at the exact deadline, allows a valid refresh after access expiry, keeps revocation effective during that period, rejects expired refresh, and refuses idempotent replay after expiry, revocation or further rotation. Existing live same-intent retries and sliding rotation semantics retained. No upstream refresh handler/transport/route registration changed; this is only fixture lifetime behavior. Duplicate lifetime constants mirror owner contract without global-to-feature dependency. In-memory registry/intent retention and real demo credential policy still require review; missing mounted demo-login/refresh/logout routes remain open. The current fixture is not production authentication. Existing server resolver's private demo gate unchanged.

**Identity compatibility:** read-only targeted scan of five shell/account profile main/header candidates (not full repository consumer audit) identified SuperadminPlatformShellNavigationHeaderProfile.tsx as direct synchronous getUser consumer. Migrated only that display integration to existing reactive usePermissions user projection and appended matching host-stub signature. Existing UI, links, logout handler, tokens and fallback labels untouched. Added one targeted header regression covering fallback, valid profile display and clearing. This is an explicitly requested SH01 dependency reconciliation in the Superadmin navigation leaf, NOT opening B02/B03 or broad feature repair. Legacy getUser remains null with updated compatibility documentation; no browser storage/cache workaround, no unrelated role business file edits. Other synchronous callers, true session change/expiry refresh in browser, and authoritative capability claims remain unresolved. Profile header's pre-existing visual/role/status display details and full navigation audit remain later-batch work. No palette change.

**Actual local verification:** retrieved full AuthDemoSessionService.ts from GitHub, copied exact text to isolated temporary local workspace; FNV-1a fingerprint be431567 matches committed/read-back source. Node v22.16.0, global TypeScript 5.8.3: `tsc --strict --noUncheckedIndexedAccess --target es2022 --module commonjs --lib es2022,dom --outDir out AuthDemoSessionService.ts` exit 0. Ran actual compiled full service under controlled Date.now using node:assert/strict (no dependency stubs), nine scenarios passed: exact access boundary; valid refresh after access expiry + rotation; exact refresh boundary; live/conflicting/expired login retry; revoked login replay; refresh replay after further rotation; refresh replay after returned access expiry; revoke after access expiry; forged unissued token rejected. These are isolated service checks, not full repository tsc/Vitest/Next/browser/backend verification. Eight new Vitest service tests and one header regression authored, not run; previous 28 authored scenarios remain unexecuted. No CI pass inferred. No new backend contract.

**Changed scope:** src/server/auth-demo/AuthDemoSessionService.ts and its contract test; src/lib/api.ts compatibility comment only; Superadmin navigation profile component, local host stub, local profile regression; role-root tracker, plan, re-audit and integration guide. No apiFetch transport or shared query/cache changes, no other-role business files or global CSS edits. SH02–SH08 and B02–B37 not started. SH01 and Batch 01 remain IN_PROGRESS / release blocked. 

| ID | Disposition |
|---|---|
| B01-F31 | CONTRACT_MISSING — read-only Admin permission catalog is not current-user effective grants |
| B01-F32 | PARTIAL — direct Superadmin profile consumer migrated; remaining legacy callers and permission-gated functionality unresolved |
| B01-F34 | SOURCE_REPAIRED — isolated full service lifetime checks passed; integrated server/browser behavior unverified |
| B01-F36 | SOURCE_REPAIRED — expired, revoked and superseded credential pairs no longer returned via idempotent fixture replay; isolated checks passed |

36 distinct findings, not 36 closed defects. B01 remains IN_PROGRESS. No formal RBG closure.


## SH01 — truthful profile identity and presence checkpoint

Input: 1d9cb6fcc2449827c83f900dde5f82ccad86825e. Scope: existing SH01 profile identity consumer and its regression test; no new business module, SH02 or B02 work. User master eight-gate supplement requires evidence per atomic obligation; see MASTER_ENTERPRISE_GATE_CHECKLIST.md when added. Original uploaded ARCH and UX source ranges reopened; 507-entry prior registry remains the canonical source-span index, not proof of compliance.

- Profile component: previously substituted localized Superadmin name/role, a fabricated initial, and unconditional online indicator even when no session identity existed. Uses existing displayValue for nullable fields and unknown status; verified session role remains display-only. No presence or permission contract invented. Existing logout, profile and security navigation retained; logout server invalidation remains unresolved.
- Added regression exercising absent identity, arrival of verified identity, absence of fabricated presence, and loss of identity. Test authored, NOT_EXECUTED. Full repository verification DEFERRED_TO_HOST_RUNTIME (container cannot clone GitHub; no checkout/installed dependencies/live browser or backend available).
- Adjacent read-only header discovery: DEFAULT_SUPERADMIN_HEADER_NOTIFICATIONS is an unconditional fabricated dataset and mark-all-read is local-only. Gate 1 P0 failure; separate B03 notification contract/repair required; not changed under SH01. Header hardcoded color and 40px control patterns are recorded for later scope; no blanket responsive PASS.
- SH01 remains IN_PROGRESS; authoritative capability grants and live authenticated flows remain CONTRACT_MISSING/NOT_VERIFIED. No formal RBG closure. No other role source changed.


## B01 consolidated execution — shared infrastructure checkpoint

User instructed complete one batch without per-package approval interruptions. Interpret this as bounded SH01–SH08 source repair authorization on existing frontend_superadmin_fixes branch, including necessary shared host and test changes; no backend mutation, no other-role business leaf edits, no B02 start. Baseline 51d245797371a8a6282a3171900ed393fac7e763. Scope: SH02 API strict envelope/schema failure handling and explicit development-only mock flag; SH03 host 401 and logout cache invalidation event; SH05 actual locked axe-core adapter, false-pass mock removal, semantic foreground/input/focus/duration and nullable display repair; SH06 ESLint invocation. Auth logout server route, refresh, scope-switch reset, socket contract, locale merge/selection and broader toolchain still need further work. Tests authored, not executed; exact lock entry 4.14.0 already present as eslint-plugin-jsx-a11y transitive dependency, promoted to direct dev dependency, npm ci pending. Existing backend contract not verified; strict canonical rejection can expose legacy callers relying on raw or malformed responses; assess actual caller contracts and preserve real feature flows. No release certification.


## B01 consolidated execution — session routes and further independent repairs

Input c35c55676f3cdb9645ce1b68a005e364af858220. Registered the existing documented POST logout, refresh and private demo-login handlers under their historical auth routes. Replaced browser cookie/storage-only logout with actual same-origin POST, stable UUIDv4 retry identity, one in-flight logout, cache invalidation and visible retry banner; server handler explicitly provides best-effort upstream revocation plus local HttpOnly cleanup, NOT proof of backend revocation. Login cache reset now runs before writing newly authenticated query state. Shared socket no longer claims simulated connection/delivers fake events in production; authoritative shared URL/auth/event contract remains missing; genuine role-owned socket provider source exists, but it does not prove the shared contract. Added baseline HTTP headers/source-map policy; full CSP source inventory required. Locale script checks actual active registry for conflicting leaves; no claim of active Hindi or collision-free merge. New regression authored, execution pending. Branch only; no backend or other role business changes. B01 remains open for contract/runtime requirements and source-wide compatibility.


## B01 consolidated scope checkpoint — a97d8e7bff46a113361e9d0f0a76d56dccec8084

User explicitly requested completing a batch without repeated package approvals; treat SH01–SH08 as one bounded B01 source-repair scope, not authorization for unrelated role business rewrites. Actual implementation commits c35c556 and a97d8e7. B01 remains IN_PROGRESS (not release-ready), B02–B37 not started. SH01 effective capability contract and residual consumers unresolved; SH02 canonical envelope repaired, verified CSRF/tenant/refresh integration missing; SH03 logout/401/login cache source repairs, feature store and scope transitions incomplete; SH04 production simulation disabled, shared live socket contract missing; SH05 actual axe engine, nullable display and shared token changes, browser pending; SH06 lint script/security headers source changes, strict flags/approved dependencies/CI gates incomplete; SH07 active registry collision checker added, Hindi runtime and namespace repairs incomplete; SH08 new test cases authored, no full execution. Actual GitHub read-back and diff evidence only. Local git network DNS failure persists. No formal closure or ZIP. Do not turn source repairs into runtime PASS.


## B01 actual CI result and repair checkpoint — 2f5e5454f686966c0e48a90986552611d8de1fee

GitHub Actions run 49098254301: npm ci and installed Next documentation check passed; 4 shared-host test files / 29 tests passed. Full tsc failed with 5 reported errors (ambient host stub shadowing identity exports, mock response compatibility, axe overload). ESLint reported 523 errors / 857 warnings. Locale check found 41 conflicting leaf keys across 142 sources. Full Vitest 4594 passed / 89 failed of 4683; 25 failing files of 1798. Manager attendance fixture inspection confirms missing canonical requestId; public booking/contact tests also supply missing requestId and inconsistent failure HTTP statuses. No weakening strict production boundary or globally fabricating missing response fields. Full build/audit outcome not yet captured. New source repair isolates identity implementation under a non-shadowed path, preserves legacy compatibility exports, derives mock HTTP status from discriminated response, fixes axe overload and removes shared test i18n any. Full CI rerun needed. Shared-host source repaired, no closure. Other-role business/locale migrations are independent scope dependencies; no deletion or silent precedence override. B01 remains IN_PROGRESS.


### B01 shared contract dependent-test migration

Input e9a56c37e1588d61d27a77bab4678633c12c6460. Original run 49098254301 completed FAILURE; production compilation succeeded then tsc failed on same five errors; audit found 10 vulnerabilities (7 moderate, 2 high, 1 critical). Eight fixture/test-only files repaired: public booking/contact mock trace becomes canonical UUIDv4, deliberate service failure fixtures return HTTP 503 and matching envelope, success fixtures include requestId; scenario tests now assert UUIDv4 rather than noncanonical mock prefix. Trainer displayValue tests assert the user-requested canonical dash (—). No other-role business production code touched; no assertions removed or tests skipped. Manager test dependencies still need individual canonical fixtures. Audit dependency upgrades need actual resolver output; no guessed lock integrity. B01 remains open. 


### B01 verification-driven continuation — 13 December 2026

Original CI 49098254301 failed build/typecheck/lint/locale/full tests/audit; 29 shared-host tests passed. TypeScript and shared regressions then passed in CI 49100085705 (e9a56c3) and 49100186470 (c32a41f). ESLint and localization remain failing on e9a56c3. Subsequent direct dependency fixture repairs in 986ecf5, dcf415a and 3bcde5d, plus this checkpoint, address missing/noncanonical request IDs, failure status/data/error codes and pagination metadata. Changed other-role test and mock fixtures only, not business production implementations. No test skip or relaxed production schema. The latest fixture repairs are not yet verified by a completed full CI run. Remaining manager schedule/PT/payroll/diet fixture work, locale namespace conflicts, repository lint findings, security dependency resolver updates, real permission/tenant/CSRF/realtime contracts, live browser/mobile E2E, build and security scan remain open. B01 IN_PROGRESS; no B02 and no formal closure.

### B01 verification-driven continuation — remaining Manager fixtures

Input `9751ac8daf7bb9f93b50daf9cadfdc93a7954429`. Run 49100554053 verified install, installed Next docs, TypeScript and shared-host regression step success; ESLint and locale collision steps failed, full unit/component suite still running at inspection. Original completed run 49098254301 identified PT assignment, trainer schedule, payroll/ledger and library diet-plan failures. Eight test/mock files repaired: native UUIDv4 response IDs, complete matching HTTP failure envelopes for not-found/server-error fixtures, and stronger payroll envelope UUID assertions. Existing success payloads, mutation replay identity, empty and failure scenarios and business source unchanged. Rule 14/31 and Rule 75D scoped test-fixture repair; no production mock fallback or adapter relaxation. Full updated CI not executed at this checkpoint; no PASS claimed. All eight master gates and 507-rule semantic checklist remain open where evidence is absent. B01 IN_PROGRESS; B02–B37 PLANNED. No backend contracts invented.

### B01 shared locale assembly repair

Input 4166190. Reopened original architecture Extended Rule 18 and UI/UX locale naming clauses. Replaced the shared any-typed mutating merge with a typed non-aliasing merge; dangerous dictionary keys are rejected, existing registry order and translation content retained. Corrected collision checker to follow runtime registry order, detect branch/leaf conflicts in both directions and reject incomplete/duplicate registration. Added six authored Vitest cases and five Node test cases; CI locale command now runs the Node tests before auditing. No translations or feature consumers edited, no collisions suppressed; 41 historical collision events require namespace-owner migration, active Hindi and full next-intl compatibility unverified. Source-level repairs only; current full CI pending. B01 remains IN_PROGRESS. B02–B37 unchanged.

**Isolated verification at a87d468:** exact read-back fingerprints dcd5570d (merge helper), cec7cc59 (collision checker), 135d3256 (Node tests) matched local copies. TypeScript 5.8.3 strict + noUncheckedIndexedAccess compilation of helper passed; Node v22.16.0 executed six isolated helper smoke cases and the committed Node test file (5/5 passed). These are not full repository TypeScript, Vitest, build or actual 142-source collision audit. Previous 4166190 CI run 49101825276 confirmed install, Next docs, TypeScript and shared regression steps PASS; lint and locale audit FAIL, full suite running at inspection. No release closure.

### B01 transport destination policy and remaining test-fixture reconciliation

Input ed1494f5d87f70acae293e70bb9bf90638a9220e. Completed run 49100465489 at 3bcde5d: npm ci, TypeScript, 29 shared regressions, and production build PASS; 4645/4683 full tests passed, 38 failed in 12 files (historical baseline 4594/4683, 89 failures). Lint and locale checks failed. Audit reports 7 moderate, 2 high, 1 critical (cross-spawn, minimatch/typescript-eslint, ws/engine.io-client); resolver-generated lockfile update still required. No dependency versions or integrity fabricated. At ed1494f run 49102241741 install, Next docs, TypeScript and shared regression step passed; full suite running, ESLint and localization failed. 

Shared JSON transport previously resolved arbitrary absolute or protocol-relative destinations and forwarded caller headers. Introduced explicit HTTP(S) origin policy: same-origin proxy and configured NEXT_PUBLIC_API_URL origin only, no URL userinfo, fragment or unrelated origin, fail before fetch or development fixture dispatch. Preserves configured backend and same-origin credentials behavior; does not establish CSRF/tenant/backend authorization or cover raw adapter. Authored 13 pure policy cases and 5 transport-level rejection cases; shared CI includes policy tests. Member empty-state fixture now carries required page/limit per actual API schema; POS behavioral test explicitly selects owning handlers instead of catalog handler shadowing on shared URL. No other-role business production code changed. Attendance display-status vs canonical enum, dashboard real axe violations, report fixture failures, locale namespace ownership and dependency resolver remain open; no test assertions removed. Source-only evidence until verified. B01 IN_PROGRESS; B02–B37 unchanged.

**Verified isolated source at b65d63a:** read-back FNV-1a fingerprint 1cb259b1 matched exact locally reconstructed api_endpoint_policy.ts. Node 22.16.0 + TypeScript 5.8.3 strict/noUncheckedIndexedAccess compile passed; all 13 independent Node assertions passed (same origin, configured backend, server base, eight invalid inputs, invalid backend configuration cases). Five integrated Vitest transport cases and whole repository CI still pending. GitHub changed-file list confirms all nine paths. Local GitHub clone attempt failed DNS, so no local full checkout/runtime claims.

**SH06 dependency audit remediation path:** Added independent read-only CI job using npm audit fix --package-lock-only --ignore-scripts --no-force to generate a candidate package/lock diff, resolver log and post-resolution audit JSON as an artifact. No automatic commits, install scripts, forced upgrade, or dependency version fabrication. Existing mandatory audit against committed lock remains unchanged. Candidate must be inspected and applied to a subsequent reviewed commit followed by locked install, regression, build, security audit. Actual dependency remediation and release remain OPEN; candidate job not yet verified. B01 remains IN_PROGRESS.

### B01 dependency verification and focused accessibility/regression repair

Input d56a84e. Original Architecture Rule 75D re-opened; source-declared attendance schema, dashboard DOM and payroll endpoint fixtures inspected. Latest user directive explicitly authorizes identified dashboard accessibility repairs; narrow exception to previous other-role production freeze limited to four Manager Dashboard semantic markup files, no redesign, no unrelated business source. Other Manager changes confined to owning fixture/test paths. No B02 work.

Completed CI run 49101825276 at 4166190: 4675/4683 tests passed, 8 failed in 5 files; production build/TypeScript/shared regression PASS, lint 519 errors/854 warnings and 41 locale conflicts FAIL. 91.0% failure reduction vs 89 baseline. At d56a84e run 49103590746 locked npm ci, installed Next docs, full TypeScript and shared regression steps PASS; dependency-remediation-candidate job 151047030553 PASS. Downloaded artifact 16671264923: dependency.patch zero bytes; candidate-audit.json metadata vulnerabilities all severities zero; resolver/audit exit codes 0/0. This verifies already-committed dependency graph under lock-only audit, not full release compatibility; main job lint/full tests/build/security pending at inspection. Manifest unchanged; exact lock blob f81ec2b4eacbeb030d488b48fb3278054436c094.

Source repairs: Dashboard recent-members mobile list uses native UL/LI only when nonempty, keeps empty explanation outside list, chart headings H2 in populated/empty states. Existing axe assertions retained and native semantics/heading regression assertions added. Attendance fixture statuses now use source-declared PRESENT/ABSENT enum (lateMinutes preserved for two late records, no schema widening); additional test parses entire fixture array. Payroll modal behavior selects owning handlers explicitly rather than allowing shared staff URL shadowing. Three scoped shared lint warnings removed (named default exports, unused permission parameter; fail-closed unchanged). No production mock addition or API contract invention. Full suite/new commit checks pending; browser WCAG/mobile and all other namespace conflicts, lint and auth contract blockers remain open. B01 IN_PROGRESS.

### B01 consolidated regression and shared development transport repair

Input 49f43c4. Completed CI 49102241741 at ed1494f: TypeScript/shared tests/build passed, 4681/4689 Vitest tests passed with eight failures and an additional native-node suite incorrectly collected by Vitest. 514 lint errors/854 warnings; 39 actual registry-order collision events (historical 41 leaf findings were from older checker). Fixed runner ownership: npm test runs the existing five node:test checks before Vitest, exact Node test excluded only from the wrong runner, no test omitted. Shared development envelope code consolidated across five legacy handler files into one typed infrastructure helper, canonical UUIDv4, complete pagination navigation flags derived from supplied fixture metadata, no arbitrary any in helper signatures and no fabricated production data. Converted only CI-evidenced never-reassigned bindings to const (25 declarations). Three regression cases authored; full repo tsc/build/test and actual dev fixture compatibility pending. Legacy role-specific global mock routing and remaining explicit any/business fixture issues not claimed fixed. No production adapter weakened, B02 untouched.

### B01 consolidated locale formatting-conflict repair (input c9b86ff)

Source evidence: actual CI run 49102241741, 39 registry-order collision events; retrieved each involved dictionary for the formatting-only groups and compared exact strings. Explicitly resolved 27 historical conflict events across 19 distinct leaf keys by normalizing only case, boundary whitespace and equivalent HTML entity/quotation punctuation. Existing last-registered wording retained (with literal punctuation instead of HTML-encoded entities in plain next-intl text). No collision suppression in checker, no dictionary key deletion, no business logic change. This is a shared-host direct locale dependency repair across role-local dictionaries, not later feature batch execution. 12 historical semantic/ownership events remain unresolved; no claim of unique namespace ownership, active Hindi, current full registry CI or rule-level PASS. Admin error/report copy, Trainer semantically different navigation labels, workout required-marker differences and shell domain-label ownership need consumer-specific migration rather than string overwrite.

| Source | Key | Previous | Replacement |
|---|---|---|---|
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_MEMBER_NOTES | "Trainer Notes" | "Trainer notes" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_COACHING_PLANS | "Workout Plans" | "Workout plans" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_COACHING_EXERCISES | "Exercise Management" | "Exercise management" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_COACHING_INDIVIDUAL | "Individual Progress" | "Individual progress" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_COACHING_COMPARISON | "Progress Comparison" | "Progress comparison" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_OPERATIONS_MEMBER_ATTENDANCE | "Member Attendance" | "Member attendance" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_OPERATIONS_SELF_ATTENDANCE | "My Attendance" | "My attendance" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_OPERATIONS_AVAILABILITY | "Weekly Availability" | "Weekly availability" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_OPERATIONS_LEAVES | "Leave Requests" | "Leave requests" |
| src/app/frontend_trainer/trainer_navigation/locales/trainer_navigation_en.json | TRAINER_SHELL.NAV_ACCOUNT_PROFILE | "Personal Profile" | "Personal profile" |
| src/app/frontend_manager/manager_communications/communications_automations/locales/manager_communications_campaigns_en.json | MANAGER_COMMUNICATIONS_CAMPAIGNS.COPY_AS_PLACEHOLDER_BACKEND_WILL_REPLACE_IT_MEMBERAPOSS_REAL_NAME | "as a placeholder — the backend will replace it with the member&apos;s real name." | "as a placeholder — the backend will replace it with the member's real name." |
| src/app/frontend_manager/manager_communications/communications_compose/locales/manager_communications_campaigns_en.json | MANAGER_COMMUNICATIONS_CAMPAIGNS.COPY_AS_PLACEHOLDER_BACKEND_WILL_REPLACE_IT_MEMBERAPOSS_REAL_NAME | "as a placeholder — the backend will replace it with the member&apos;s real name." | "as a placeholder — the backend will replace it with the member's real name." |
| src/app/frontend_manager/manager_communications/communications_automations/locales/manager_communications_campaigns_en.json | MANAGER_COMMUNICATIONS_CAMPAIGNS.COPY_CLICKING_QUOT_SEND_QUOT_BELOW_WILL_OPEN_WHATSAPP_PRE | "Clicking &quot;Send&quot; below will open WhatsApp with the pre-filled message. Send it manually to this recipient." | "Clicking \"Send\" below will open WhatsApp with the pre-filled message. Send it manually to this recipient." |
| src/app/frontend_manager/manager_communications/communications_compose/locales/manager_communications_campaigns_en.json | MANAGER_COMMUNICATIONS_CAMPAIGNS.COPY_CLICKING_QUOT_SEND_QUOT_BELOW_WILL_OPEN_WHATSAPP_PRE | "Clicking &quot;Send&quot; below will open WhatsApp with the pre-filled message. Send it manually to this recipient." | "Clicking \"Send\" below will open WhatsApp with the pre-filled message. Send it manually to this recipient." |
| src/app/frontend_manager/manager_communications/communications_automations/locales/manager_communications_campaigns_en.json | MANAGER_COMMUNICATIONS_CAMPAIGNS.COPY_WHATSAPP_PREVENTS_AUTOMATED_BULK_SENDING_CLICK_QUOT_OPEN_QUOT | "* WhatsApp prevents automated bulk sending. Please click &quot;Open&quot; for each recipient to safely message them via WhatsApp Web." | "* WhatsApp prevents automated bulk sending. Please click \"Open\" for each recipient to safely message them via WhatsApp Web." |
| src/app/frontend_manager/manager_communications/communications_compose/locales/manager_communications_campaigns_en.json | MANAGER_COMMUNICATIONS_CAMPAIGNS.COPY_WHATSAPP_PREVENTS_AUTOMATED_BULK_SENDING_CLICK_QUOT_OPEN_QUOT | "* WhatsApp prevents automated bulk sending. Please click &quot;Open&quot; for each recipient to safely message them via WhatsApp Web." | "* WhatsApp prevents automated bulk sending. Please click \"Open\" for each recipient to safely message them via WhatsApp Web." |
| src/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_NO_EXERCISES_FOUND_MATCHING_QUOT_2 | "No exercises found matching &quot;" | "No exercises found matching \"" |
| src/app/frontend_manager/manager_workout_diet_library/exercise_library/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_NO_EXERCISES_FOUND_MATCHING_QUOT_2 | "No exercises found matching “" | "No exercises found matching \"" |
| src/app/frontend_manager/manager_workout_diet_library/workout_plan_management/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_NO_EXERCISES_FOUND_MATCHING_QUOT_2 | "No exercises found matching &quot;" | "No exercises found matching \"" |
| src/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_QUOT_2 | "&quot;." | "\"." |
| src/app/frontend_manager/manager_workout_diet_library/exercise_library/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_QUOT_2 | "”." | "\"." |
| src/app/frontend_manager/manager_workout_diet_library/workout_plan_management/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_QUOT_2 | "&quot;." | "\"." |
| src/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_NO_EXERCISES_FOUND_MATCHING_QUOT_1 | "No exercises found matching &quot;" | "No exercises found matching \"" |
| src/app/frontend_manager/manager_workout_diet_library/exercise_library/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_NO_EXERCISES_FOUND_MATCHING_QUOT_1 | "No exercises found matching “" | "No exercises found matching \"" |
| src/app/frontend_manager/manager_workout_diet_library/workout_plan_management/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_NO_EXERCISES_FOUND_MATCHING_QUOT_1 | "No exercises found matching &quot;" | "No exercises found matching \"" |
| src/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_QUOT_1 | "&quot;." | "\"." |
| src/app/frontend_manager/manager_workout_diet_library/exercise_library/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_QUOT_1 | "”." | "\"." |
| src/app/frontend_manager/manager_workout_diet_library/workout_plan_management/locales/manager_workout_plans_en.json | MANAGER_WORKOUT_PLANS.COPY_QUOT_1 | "&quot;." | "\"." |
| src/app/frontend_superadmin/superadmin_gyms/gyms_detail/locales/superadmin_gyms_detail_en.json | superadmin_gyms.ui.update_the_information_for_527d24e4 | "Update the information for" | "Update the information for " |
| src/app/frontend_superadmin/superadmin_gyms/gyms_detail/locales/superadmin_gyms_detail_en.json | superadmin_gyms.ui.optional_d9e6f344 | "(Optional)" | " (Optional)" |

### B01 owner-specific export notice migration (input 05c60cf)

Resolved two historical Admin report collision events by moving the export-contract-blocked string for attendance, payroll, revenue and profit/loss report owners to their own admin_<submodule>.exportContractBlocked leaf in both EN and HI. Actual existing callers (five source paths) and revenue mutation test updated; original translations preserved exactly, no change to export capability/guards/transport, no export enabled. Sales growth retains original CSV-specific key. Scope limited to direct shared localization dependency; namespace isolation across other keys and current full registry audit pending. Default-branch code search used only to locate paths; each edited file re-read at exact branch SHA. No B02 work. 
- src/app/frontend_admin/admin_attendance/attendance_reports/locales/admin_attendance_reports_en.json: preserved en value in admin_attendance_reports.exportContractBlocked
- src/app/frontend_admin/admin_attendance/attendance_reports/locales/admin_attendance_reports_hi.json: preserved hi value in admin_attendance_reports.exportContractBlocked
- src/app/frontend_admin/admin_finance/finance_payroll_report/locales/admin_finance_payroll_report_en.json: preserved en value in admin_finance_payroll_report.exportContractBlocked
- src/app/frontend_admin/admin_finance/finance_payroll_report/locales/admin_finance_payroll_report_hi.json: preserved hi value in admin_finance_payroll_report.exportContractBlocked
- src/app/frontend_admin/admin_finance/finance_revenue_report/locales/admin_finance_revenue_report_en.json: preserved en value in admin_finance_revenue_report.exportContractBlocked
- src/app/frontend_admin/admin_finance/finance_revenue_report/locales/admin_finance_revenue_report_hi.json: preserved hi value in admin_finance_revenue_report.exportContractBlocked
- src/app/frontend_admin/admin_finance/finance_profit_and_loss_report/locales/admin_finance_profit_and_loss_report_en.json: preserved en value in admin_finance_profit_and_loss_report.exportContractBlocked
- src/app/frontend_admin/admin_finance/finance_profit_and_loss_report/locales/admin_finance_profit_and_loss_report_hi.json: preserved hi value in admin_finance_profit_and_loss_report.exportContractBlocked

### B01 shared presentation label and exercise field ownership (input 0550077)

Eight additional historical conflict events addressed at source. Trainer three remaining navigation labels synchronized to the already-effective host wording used by subsequent registered TRAINER_SHELL dictionaries (same navigation routes, no new behavior). Superadmin documented shared domain-navigation aria-label contract synchronized in EN and HI to existing last-registered label, preserving current runtime wording. Exercise-library modal moves its two differing field labels out of the shared workout namespace into its owner namespace in EN and HI, preserving local translations without altering required field validation or other workout modules. Distinct invoice/payment error and financial privacy label events remain; whole namespace ownership/Hindi runtime and full registry CI not verified. No later batch started.

### B01 consolidated locale ownership evidence (input 0147a5f)

Two final historical registry-order conflict events addressed by preserving invoice-specific financial privacy guidance under each billing owner's namespace in EN/HI (no actual TS consumers found in default-branch indexed search; direct invoice/table read confirms those specific views no longer reference it; exact branch guard checks stale literal references). Payment methods and plans retain their more specific privacy-safe mutation failure notices under unique owner keys; all four existing onError call sites per owner updated; invoice/overview generic message retained. No sensitive backend errors exposed. Added mandatory check_locale_owner_migrations.mjs to validate eight Admin owners' exact migrated EN/HI leaves and reject stale literal references before the full registry audit. Combined source repairs address all 39 historical collision events (27 formatting, 2 report, 8 navigation/exercise, 2 billing); full 142-source CI still required to establish actual zero. Unique root isolation across all features, active Hindi assembly, full semantic rule compliance remain NOT_VERIFIED. Architecture Extended Rule 18, UX §32/localization naming, G8.003/004/026 remain open pending evidence. No B02 execution.

### B01 consolidated verification restructuring

Input 55ad5e7. Latest completed run 49103217919 / b65d63a: 4701/4707 tests passed, six failed in three Manager files; additional native Node suite miscollection (already source-repaired). Shared regression 47/47 passed. Latest c9b86ff and 05c60cf TypeScript steps reported FAIL; full job logs unavailable while running, no diagnostic invented. Found actual full host tsconfig includes isolated feature ambient '@/lib/api' declarations, which omit Response compatibility fields. Dev helper now imports relative real host type to avoid ambient shadowing; actual diagnostics still required. Added independent fast-static-evidence and focused-regression-evidence CI jobs to obtain complete logs without waiting on ~15-minute entire suite. Original mandatory full verification job retained unchanged; no release gates removed or skipped. New jobs include actual full locale, locked install, TypeScript, committed lock audit and recently repaired feature tests. Latest full CI and new job outputs pending. B01 remains IN_PROGRESS, no B02.

### B01 executed consolidated evidence (input 15f93c1)

CI run 49105299676: fast-static-evidence job 151052429268 locked install PASS, full repository TypeScript PASS (relative host import resolved previous typecheck failure), committed-lock npm audit PASS / zero vulnerabilities. Node locale regression tests PASS, eight scoped owners EN/HI migration guard PASS with zero violations. Actual 142-source audit found two newly exposed formatting collisions in communications_history after 39 previous events were source-repaired; no gate waived. Focused-regression-evidence job 151052429100 PASS 59/59 tests across 10 files, including all six prior behavioral failures and new helper/locale tests. Fixed both history duplicate values to literal quotation punctuation after checking exact corresponding strings across all four communications dictionaries. Latest full locale audit must confirm zero; latest full regression, ESLint/build, real authorization/tenant/socket/CSRF and browser gates remain open. G8.003 root uniqueness and active Hindi NOT_VERIFIED even if leaf audit passes. B01 IN_PROGRESS; no B02.

### B01 raw transport origin enforcement

Input 6616c19. Source-declared raw callers located by GitHub search and re-read at exact branch: Auth login, logout, session-status server adapters build absolute HTTP(S) URLs from env.NEXT_PUBLIC_API_URL, reject userinfo, preserve real response status and manual redirects. Shared api-raw.ts now independently enforces configured upstream origin using existing destination policy, rejects relative/unsafe/foreign destinations before sending caller headers, preserves raw Response identity, manual redirects and no-store. Six authored regression scenarios added to focused CI. No new endpoint, no backend/CSRF/auth authority claim. Actual deployment contract and post-repair raw tests pending. Current B01 remains open; latest locale/full CI pending.

### B01 executed locale, raw transport and auth mock boundary checkpoint

Actual CI run 49105467149 / 6616c19 completed fast-static job 151052970438: five Node checks PASS, eight EN/HI owner guards 0 violations, all 142 registered locale sources 0 collision events, locked install/tsc/dependency audit PASS (0 vulnerabilities). Focused job 151052970446 59/59 PASS. At b1c9fd5, focused job 151053255852 65/65 PASS in 11 files including six new raw adapter tests; locale step PASS. These are real executed results, not whole-suite closure. Full CI still pending.

Discovered legacy browser demo token/identity issuance in shared development dispatcher, reachable by direct invocation though apiFetch already excluded auth. Removed localStorage/cookie mutation and auth success branches; all auth paths return null before role dispatch. Real mounted server demo route retained. Manager and Trainer unknown fixture catch-all no longer fabricates success; unimplemented dev fixtures fall through to actual transport. Updated obsolete demo test to verify four original roles through the real mounted POST with HttpOnly cookies, no token exposure, and production denial; preserved UI demo button tests. Added direct dispatcher denial and unknown-path tests; latest new cases pending CI. No production response validation relaxed or grant invented. Remaining global mocks still require owner migration, complete lint and live contract verification. B01 IN_PROGRESS; no B02.

### B01 — completed run 49105804307 and shared dropdown repair (input 319114d)

Actual GitHub Actions run https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49105804307, verification job 151054020904, completed FAIL solely at repository ESLint step: 478 errors / 851 warnings. Locked install, installed Next docs existence, TypeScript, 47/47 shared tests (5 files), full 4728/4728 Vitest tests (1802 files), EN registry check, production build and npm audit (0 vulnerabilities) passed. Focused job 151054021214: 80/80 tests (13 files). Resolver candidate job 151054021200: resolver exit 0 and candidate audit exit 0; no additional lock change applied. All results refer to input 319114d only; they do not certify subsequent edits. Lint diagnostic breakdown: 173 explicit-any, 145 synchronous state-in-effect, 95 ref-during-render, 31 display-name, 9 memoization, 6 render external mutation, 5 prefer-const, 4 unescaped entities, 3 empty object type, 3 rules-of-hooks, 2 optional-chain non-null assertions, 2 impure render. Repository gate remains mandatory. Later business leaf-owned repairs remain assigned to owning scope; no Batch 02 or other later batch started.

Shared source commit 62b957e: src/components/ui/SearchableDropdown.tsx removes synchronous reset in effect, clears search on actual close paths, adds Escape dismissal/trigger focus restoration, native focusable option buttons and disabled state, visible focus token, 44px minimum height and removes fixed minimum-width overflow pressure. Existing selected value and option callbacks retained. New SearchableDropdown.b01.test.tsx tests reset/focus/disabled/selection behavior; auth offline regression const corrected without removing any assertion. New verification is pending; no actual WCAG or viewport pass claimed. G7.027/029/031/036/039 and G8.008/023/024 partial only. The shared component still requires full listbox keyboard semantics and localization review. No unrelated business module changes.

Hindi: src/i18n/request.ts and src/providers/IntlProvider.tsx still fix en; root html lang=en. Existing merge only registers EN. Add separate strict diagnostic for exact registered Hindi companion presence, leaf-key parity and cross-source collisions. This does not activate Hindi or establish a language preference contract. Add public login viewport smoke against real production build without mock or credentials; unauthenticated only; authenticated/live backend, authorization, tenant, session/CSRF/socket and role E2E gates remain open. B01 IN_PROGRESS; B02–B37 unchanged.

### B01 — actual CI 49111434872 / 89d02c0 and consolidated Hindi/runtime repair

Actual run https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49111434872: focused job 151071885092 PASS 82/82 (14 files), including both shared dropdown regressions; fast-static job 151071885216 PASS repository TypeScript, locked install, EN 142 sources/0 collisions, 8 EN/HI scoped owner guards/0 migration violations and npm audit/0 vulnerabilities. Public responsive job 151071885161 PASS production build, real Chromium unauthenticated login, document viewport/content widths exactly 320/320, 768/768, 1280/1280; submit target >=44x44 and inside viewport per executed script. Scope only public login in EN; not authenticated, WCAG, zoom or all-route pass. Hindi diagnostic job 151071885431 FAIL: 142/142 companion files present; 20 key-parity defects (17 missing keys, 3 translated identifiers), 66 collision events (56 store, 8 workout, 2 shell). Main job 151071884911 ESLint step failed; full job not yet complete at retrieval. Historical full 4728/4728 and build pass at 319114d remain historical.

Source commits 2b3169b, 94ec4ce, b62433b: direct shared locale dependency repairs only, preserving English registry, all existing feature behavior and owner files. Restored exact ICU {count} keys and churn recovery copy, notification action, three incorrectly translated maintenance identifiers, missing POS description including thermal receipt behavior. Reconciled 56 store duplicate labels using verified same-meaning English keys and existing complete Hindi translations from order-management owner; reconciled 8 workout duplicate punctuation/copy events and 2 shared shell navigation labels. Expected repair of all observed parity/collision events; fresh strict Hindi audit required. No override of differing English meanings; full namespace isolation and translation quality still open. No B02 execution; shell files changed only shared locale leaves required for global host registry, no shell implementation work.

Source b40a865: removed 24 explicit any annotations in shared development fixture handlers using existing inferred types and guarded sort lookup, typed generic/registry lookup; remaining legacy fixture mutation shapes and repository leaf lint unresolved. No lint rule suppression or production permission changes. Fresh tsc/behavior/lint required. Source b8a2d7f: generated exact 142 Hindi imports in audited English registry order, translated inline host session labels, validated en/hi deployment locale selection, consistent root HTML lang, server request and client provider selected messages, no English fallback for Hindi, no route relocation or cacheComponents relaxation. New deployment setting NEXT_PUBLIC_APP_LOCALE=hi (default en; invalid values rejected); build-time selection, NOT per-user language switching or verified backend preference. Separate EN/HI production Chromium matrix verifies exact login submit translation, html lang, and 320/768/1280 responsive checks; unit selection tests mandatory in focused CI; actual Hindi registry order guarded. New runtime integration is SOURCE_REPAIRED, not VERIFIED until CI. Per-user language switching, complete namespace/ICU/semantic parity, global lint, authenticated/live tenant/auth/CSRF/realtime, complete WCAG and per-clause evidence remain open. G3.016, G7.027/029/031/036/039, G8.003/004/008/022/023/024/026/027/029 scoped evidence only. No gate waived, no formal closure. B01 IN_PROGRESS; B02–B37 unchanged.

### B01 — user-directed static-only execution (input 3c0dff4)

Actual CI run 49111930890: fast-static job 151073468105 EN 142 registered dictionaries/0 collisions, eight scoped EN/HI owner migration guards/0 violations, installed-lock security audit PASS/0 vulnerabilities. Hindi job 151073468367 PASS 142/142 companions, missing 0, key parity defects 0, collisions 0, runtime registry order guard passed; all 86 previously reported dictionary defects resolved at input. Static tsc FAIL: 14 parser diagnostics in manager/superadmin/trainer fixture handlers caused by previous malformed callback replacements. Source 6244c6c corrects all 14 callback parentheses, guards trainer generic sort lookup with existing keys, replaces two Admin fixture argument any casts with exact fixture parameter types. Further type checking/lint must confirm; no claim of zero errors. Prior ESLint step FAIL; full log not retrieved while running.

User explicitly directs static fixes only; do not execute browser/runtime or full behavioral verification for ongoing static work. Existing workflow verification, focused tests and EN/HI browser jobs retained, available on manual workflow_dispatch for later explicit release verification; normal pushes run repository tsc, full ESLint, EN/HI static dictionary diagnostics and dependency audit/resolver only. No lint rule disabled, no test deleted, no gate marked PASS by skipping. Runtime-dependent rules are DEFERRED_TO_HOST_RUNTIME per user direction, not certified. Existing runtime results remain historical. G8.003/004/026 dictionary presence/parity/collision evidence at 3c0dff4, namespace isolation and semantic translation quality remain partial; G8.022 FAIL at input/source correction pending CI; G8.023/024 FAIL at input; G8.029 PASS at input. B01 static scope IN_PROGRESS until static findings reconciled; production/release closure remains unverified; B02–B37 not started. No broad scope expansion.

### B01 — consolidated static-only repair / input f9e3333

Actual completed run https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49113290261: fast-static 151077769795 EN 142 sources/zero collisions, 8 owner migration guards/zero violations, locked npm ci PASS, committed npm audit PASS/0 vulnerabilities; tsc FAIL with ONE TS2322 (superadmin shared jobs retry-all used unsupported PENDING status); ESLint FAIL 450 errors/851 warnings repository-wide (previous 478 errors). Hindi 151077769786 PASS; dependency-remediation-candidate 151077769595 PASS; runtime verification 151077770673, focused regression 151077770708, browser 151077771197 SKIPPED as explicitly directed. No runtime was executed. Historical tests unchanged; no new runtime evidence claimed.

Source c8f55a4: repair sole retrieved tsc defect via existing canonical jobs status DELAYED (queued retry; existing schema has ACTIVE/COMPLETED/FAILED/CANCELLED/DELAYED only), both retry paths use canonical constants; no schema expansion or backend contract invention. Remove 28 explicit any occurrences from shared development fixtures using known types, typed attendance fixture copy and callback inference, known notification unread contract (fix isRead mismatch), typed Admin partial inputs and settings, manager typed attendance record. Remaining legacy mutation shape and third-party chart declaration typing open; JSON boundary validation incomplete. Source d6f7253: shared dropdown semantics, accessible combobox invalid state, listbox separated from search textbox and empty status, native keyboard option activation, Arrow/Home/End navigation and Escape focus return, focus-out dismissal, 44px minimum targets, accessible theme tokens, z-40 and EN/HI shared zero-business strings. Manager shared wrapper now delegates to generic control preserving public props and trigger ID; regression query updated for intentional semantic role change. Full caller compatibility and WCAG not verified (runtime deferred). G3.016 and G8.022/023/024 source repaired partially, fresh CI required. G7.027/029/031/036/039 and G8.003/004/026 partial source/static evidence, no full gate PASS. Existing governing architecture and UX source excerpts re-opened (enum registry, module fixture ownership, semantic tokens, keyboard, 44px, z-40); not full per-rule review in this execution. B01 static IN_PROGRESS; B02–B37 untouched. Global lint failures in later feature owners do not authorize starting those batches. Production certification deferred, not waived.

### B01 — consolidated static-only input 3050a73

Actual completed CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49118003854: job 151092619305 EN registry 142 sources/0 collisions, 8 owner migration guards/0 violations, npm ci PASS, npm audit PASS/0 vulnerabilities; TypeScript FAIL only TS2769 ManagerSearchableDropdown triggerId missing from isolated ambient alias declaration. Prior Superadmin retry-status TS2322 no longer present. ESLint FAIL 422 errors/849 warnings (450/851 prior). Breakdown: 7 Admin shared fixture errors, 12 Superadmin shared fixture errors, 34 Trainer shared fixture errors, 3 chart declaration errors = 56 shared explicit-any errors; 366 other repository errors, not automatically authorized feature work. Manager shared handler no remaining lint errors in input diagnostic. Hindi job 151092619660 PASS; resolver 151092619594 PASS. Runtime/full regression/browser jobs 151092620657/151092620806/151092620925 SKIPPED per user static-only authorization.

8a1185b: removed all 53 identified explicit-any occurrences in three shared fixture handlers, based on real owner types/fixtures/schemas; typed Trainer collections via structuredClone, repaired diet isActive and workout exercises/tags fixture fields, reused canonical trainer progress/session/leave statuses; typed Admin request partials and records; typed Superadmin constructors, restored actual BackupRecord fields (tenantName, timestamp, sizeMB and SUCCESS status, retaining existing compatibility fields), aligned migration duration/status and coupon state. Existing development mock transport guard remains exact NODE_ENV==='development' AND explicit demo flag and excludes auth. Legacy JSON.parse shapes are still not fully validated: annotations do not constitute runtime validation or prove no mock leakage in unrelated leaves. Manager dropdown relative host import intentionally bypasses verified isolated feature host-stubs.d.ts ambient alias collision; same existing pattern used by mock_response.ts. No isolated declarations or feature implementation changed. de98134: eliminated 3 remaining explicit-any occurrences in shared chart declaration using installed ApexCharts domain types, removed unrestricted index signature. Potential new owner chart typing errors must be evaluated against actual compiler; fresh verification required. All 56 input shared explicit-any diagnostics have source repairs, not verified pass. No production backend contract invented. No lint rule suppressed. No runtime/test execution.

Static inspection: role entry still redirects via existing route constant; role 404 uses semantic text/focus/touch classes; root tsconfig strict:true, but noUncheckedIndexedAccess and verbatimModuleSyntax absent (cross-owner migration remains open). Relevant original architecture excerpts (Rule 27 and type strictness, module-owned MSW and API boundaries) re-opened; individual row dispositions updated in enterprise checklist and rule registry without promoting unverified full compliance. Full 507-clause semantic reconciliation remains incomplete, noUncheckedIndexedAccess/verbatimModuleSyntax migration and global lint/fixture owner boundaries remain open. B01 static IN_PROGRESS pending fresh actual tsc/lint and scoped reconciliation. B02–B37 untouched. Production certification deferred.

### B01 — shared static lint verified clean / input 55368e8

Actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49120459572: fast-static job 151100349682 completed; EN 142 sources/0 collisions and 8 scoped owner migration guards/0 violations, locked install, dependency audit 0 vulnerabilities PASS. Hindi job 151100349233 PASS; resolver 151100349470 PASS. Runtime/behavior/browser jobs skipped per user static-only instruction. Ordinary tsc FAIL one TS2769 at ManagerReportsOverviewAttendanceChart.tsx(47,7), caused by widened responsive legend.position string under stricter shared ApexOptions; previous dropdown TS2769 resolved. Global ESLint 366 errors/848 warnings (input 422/849 previously); full log parsed all 366 diagnostic entries including multiline errors. Shared/root Superadmin role-entry errors ZERO: all 56 prior shared explicit-any errors verified resolved. Feature-level error ownership: Admin 143, Manager 69, Public 3, Superadmin 56, Trainer 95. These are not all B01 defects and must not be repaired by unauthorized expansion into later feature owners. Global gate remains FAIL; no false zero-error claim.

1a6e891 source repairs: contextual ApexOptions type on the sole failing Manager chart call, no change to chart layout/data; direct consequence of approved shared chart typing repair, not activation of Manager business scope. ThemeToggle uses semantic color/focus/hover tokens, 44px minimum targets, 18px icons, reduced-motion transition and EN/HI labels; storage failures retain document theme, unused catch bindings removed. Removed unused Manager attendance fixture variable, unchanged fixture logic. Demo session cryptographic UUID generation no Math.random fallback; production/unrecognized environment denied at direct credential lookup/issuance/refresh/identity methods. 3d73bb3: reject unrecognized demo role rather than substituting Admin; direct mock dispatcher rejects environments other than development/test; source production-isolation regression added (not executed). Existing dev email-only credential lookup retained intentionally; not a real authentication contract, security certification not claimed. Real backend and auth cookie paths unchanged. Logout hard navigation warning intentionally retained pending security-safe navigation design; full reload currently clears role-local state after server-confirmed logout. Existing full lint/typecheck gates unchanged.

Strict compiler migration diagnostic added to fast-static workflow with --noUncheckedIndexedAccess --verbatimModuleSyntax --incremental false, separately from ordinary tsc. Root flags remain absent: enabling across all owners without fixing actual diagnostics would be misleading and exceeds bounded B01 work. No compiler suppression or weakened gate. Original architecture strictness excerpts reopened; complete 507-clause review not achieved. Updated 15 individual enterprise gate rows and 7 canonical registry rows with actual evidence. B01 shared lint repair VERIFIED at input, static closure still IN_PROGRESS because fresh ordinary compiler and strict migration diagnostics pending, shared owner boundaries/legacy input validation and rule reconciliation incomplete. B02–B37 remain PLANNED; no runtime certification or execution.

### B01 — ordinary TypeScript verified; strict migration input 38419ac

Actual completed CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49137860782, fast-static job 151155680192: ordinary npm run typecheck PASS (0 errors), previous chart TS2769 resolved; npm ci PASS; 142 EN registered dictionaries zero collisions; 8 EN/HI owner migration guards zero violations; npm audit 0 vulnerabilities. Hindi job 151155680662 PASS; resolver 151155680397 PASS. ESLint FAIL global 366 errors/843 warnings, shared errors ZERO. Runtime/full behavioral/browser jobs 151155681743/151155681835/151155681900 SKIPPED by user direction.

New strict compiler diagnostic (--noUncheckedIndexedAccess --verbatimModuleSyntax --incremental false) FAIL with 281 errors. Actual parsed ownership: 78 shared source errors, 3 public E2E source errors, Admin 61, Auth 3, Manager 13, Public 9, Superadmin feature 51, Trainer 63. No B01 Superadmin root diagnostics. Error codes: TS18048 187, TS2322 27, TS2345 28, TS2532 16, TS2769 14, TS1484 7, TS2538 2. Shared diagnostics: mock dispatcher 21, Trainer fixtures 20, Manager fixtures 19, Superadmin fixtures 11, formatters 3, Admin fixtures 2, EmptyState/MetricCard 2. All 78 shared and 3 Auth diagnostics addressed at source in 3dbe472/f0707f0 (fresh compiler must confirm). Shared guards avoid spreading undefined records, parse query path safely, narrow regex captures, use ISO date slices, validate time components and masked email parts, import icon types only. Selected development fixtures now return a canonical failure rather than unrelated-record success; PT assignment path segment corrected to match existing endpoint pattern, Trainer member/workout/exercise and Manager referral/shift missing targets fail explicitly. These changes are source-only and may alter dev fixture error behavior intentionally; no live endpoint contract changed. Auth login removes Math.random request identity fallback, retains cryptographic generation, narrows own-property error-code mapping. Legacy JSON.parse mutation payload validation remains incomplete; no runtime execution or broad production assurance claimed. Three public E2E diagnostics and 197 remaining feature-owned diagnostics remain assigned to owners, not claimed repaired. Root strict flags not yet enabled because migration remains incomplete. No later batch implementation initiated. Full 507-clause semantic review still incomplete; relevant original architecture rule excerpts re-opened, both full governing documents not reread end-to-end in this turn. Updated 12 enterprise checklist and 7 canonical registry rows. B01 static IN_PROGRESS pending actual fresh CI and remaining bounded reconciliation; ordinary compiler milestone verified; release runtime certification deferred.

### B01 — bounded static disposition, input 59ba371

Actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49142278783 at retrieval: ordinary tsc PASS, EN gate PASS, locked install PASS, Hindi job 151169742886 PASS, dependency resolver 151169743253 PASS. Fast-static job 151169743299 still running: combined strict compiler step completed FAILURE, ESLint in progress, audit pending. Job log endpoint returned 404 BlobNotFound while job running, so exact residual strict diagnostics and confirmation of all 81 source repairs are NOT_VERIFIED. All three runtime/browser/behavior jobs skipped. Historical evidence at 38419ac remains 281 strict errors, 366 lint errors/843 warnings and 0 shared lint errors; no extrapolated new counts.

b4ec5ec source repairs: apiFetch sets default Accept-Language from active deployment locale without overwriting explicit caller values (architecture section lines 4604–4627); regression authored only. EmptyState default EN/HI copy, text/focus semantic tokens, 44px minimum action target and readable wrapping; MetricCard readable title/value/subtitle, semantic focus ring and removal of nested interactive role when href and callback coexist, preserving click callback on native link. Existing palette/decorative KPI colors retained; full token redesign not claimed. No runtime verification or release certification. Relevant original architecture and design excerpts reopened (Accept-Language, typography, touch targets, content overflow); full 507-clause semantic review not complete.

#### Bounded closure decision / genuine unresolved dependencies

| Area | Evidence | Disposition |
|---|---|---|
| Ordinary compiler | Actual 59ba371 CI PASS | VERIFIED at input |
| Shared lint | Actual 38419ac 0 shared errors | VERIFIED historical; fresh lint pending |
| Strict flags | Root flags absent; strict diagnostic failure at 59ba371, unavailable log | OPEN; cannot verify 81 repairs without actual diagnostics |
| Feature-owner defects | 197 feature-owned plus 3 public E2E strict diagnostics at prior input, 366 global lint errors | BLOCKED_BY_SUPPLIED_SCOPE for B01; assign to actual feature owners, no false global pass |
| Effective permissions | src/lib/usePermissions.ts always denies unverified grants; AuthUser does not supply grants | CONTRACT_MISSING; cannot restore positive authorization without authoritative backend contract |
| Realtime | src/lib/socket.ts production stub unavailable; no verified connection/auth/event schema | CONTRACT_MISSING; cannot fabricate live transport |
| CSRF/tenant/refresh | no verified host issuance, tenant override, refresh contract | NOT_VERIFIED / CONTRACT_MISSING; no invented wire contract |
| Shared legacy fixture input | selected indexed guards and canonical errors; remaining JSON.parse payload shape validation | PARTIAL; owner schema migration still needed |
| Full governing rule reconciliation | 507-row index, scoped evidence recorded, not all clauses reviewed | OPEN |
| Runtime release | user requests static-only, no behavioral or browser execution | DEFERRED_TO_HOST_RUNTIME; not a static closure prerequisite, not a release pass |

B01 remains IN_PROGRESS; B02–B37 PLANNED. A successful ordinary compiler cannot waive strict compiler, lint, authority contract or rule requirements. Do not repeat already verified milestones or start unrelated feature work. Next action is to read completed actual CI diagnostics and repair only residual shared-source issues; contract-dependent gaps require supplied authority, not repeated speculative rewrites.

### B01 — final bounded diagnostic disposition / input e9d45d3

Completed actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49142278783 at 59ba371: fast-static job 151169743299 ordinary tsc PASS (0), combined required flags diagnostic FAIL 200 (previous 281; precisely all 78 shared + 3 Auth input findings cleared, no residual shared/Auth source errors), full ESLint FAIL 366 errors/843 warnings (zero shared/Auth/role-entry errors), EN 142 registered sources zero collisions, 8 EN/HI owner migration guards zero violations, npm ci PASS, npm audit 0 vulnerabilities. Hindi job 151169742886 and resolver 151169743253 PASS. Runtime jobs skipped. No remaining compiler/lint diagnostics in authorized shared source from this completed run. Do not generate speculative patches or repeat already verified repairs. Exact remaining error ownership recorded below from actual complete log, not estimates. Latest e9d45d3 CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49142697179 fast-static job 151171062555 at retrieval: Set up job: success; Run actions/checkout@v4: success; Run actions/setup-node@v4: success; Full locale gate (no dependency install required): success; Locked dependency install: success; Repository TypeScript diagnostic: success; Required strict compiler flags migration diagnostic: in_progress; Repository ESLint diagnostic: pending; Committed-lock dependency security audit: pending; Post Run actions/setup-node@v4: pending; Post Run actions/checkout@v4: pending. Hindi/resolver passed; runtime jobs skipped. Latest source changes therefore not fully reverified unless the actual newer completed job establishes that.

| Owner | Strict TS errors | ESLint errors | Disposition |
|---|---:|---:|---|
| frontend_admin/admin_attendance/attendance_dashboard | 8 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_attendance/attendance_reports | 0 | 10 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_coupons_management | 0 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_plans_catalog | 0 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_subscription_invoices | 1 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_subscription_payment_methods | 2 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_subscription_plans | 3 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_subscriptions_overview | 4 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_billing/billing_usage_analytics | 2 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_communication/communication_notices_and_announcements | 2 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_communication/communication_notifications_center | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_communication/communication_whatsapp_campaigns | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_dashboard/dashboard_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_data_export/data_export_requests | 3 | 0 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_expenses | 8 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_payments | 8 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_payouts_management | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_payroll_management | 3 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_payroll_report | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_plan_revenue_analytics | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_profit_and_loss_report | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_revenue_report | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_salary_advance_management | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_staff_dues_management | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_staff_ledger_management | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_finance/finance_summary | 8 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_gyms/gyms_branches_directory | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_gyms/gyms_comparison | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_gyms/gyms_health_alerts_monitoring | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_hr/hr_performance_analytics | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_hr/hr_staff_management | 2 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_members/members_blacklist_management | 2 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_members/members_directory | 0 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_navigation/components | 0 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_navigation/hooks | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_profile/profile_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_membership_growth_report | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_membership_report | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_memberships | 1 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_overview | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_pending_payments | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_sales/sales_store_sales | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_security/security_audit_logs_explorer | 0 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_security/security_permissions_management | 2 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_admin/admin_settings/settings_management | 2 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_attendance/attendance_tracking | 0 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_communications/communications_automations | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_communications/communications_churn_recovery | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_communications/communications_compose | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_dashboard/business_settings | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_dashboard/profile_and_security | 2 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_finance_expenses/expense_register_and_reporting | 5 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_finance_expenses/finance_payments_and_summary | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_grievances/grievance_resolution | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_inquiries_crm/inquiries_pipeline | 0 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_members/members_directory | 0 | 9 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_membership_plans/membership_lifecycle | 0 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_navigation/components | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_reports_referrals/referrals_rewards | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_schedule_personal_training/trainer_schedule | 4 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_staff_hr/payroll_and_ledger | 1 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_staff_hr/staff_directory | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_workout_diet_library/exercise_library | 1 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_workout_diet_library/library_diet_plans | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_manager/manager_workout_diet_library/workout_plan_management | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_public/public_landing/landing_booking | 3 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_public/public_landing/landing_contact | 3 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_public/public_landing/landing_experience | 3 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_account/account_profile_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_billing/billing_invoices_management | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_billing/billing_plans_management | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns | 0 | 7 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_communication/communication_messaging_center | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_dashboard/dashboard_overview | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_gyms/gyms_directory | 51 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_platform_shell/platform_shell_layout | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_support/support_tickets_management | 0 | 31 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_backups | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_cache_management | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_infrastructure | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_jobs | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_system_ops/system_ops_migrations | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_superadmin/superadmin_team/team_management | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_account/account_notifications | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_account/account_personal_profile | 0 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_account/account_security | 0 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_exercise_management | 0 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_individual_progress | 4 | 5 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_progress_comparison | 3 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_sessions | 13 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_coaching/coaching_workout_plans | 0 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_dashboard/dashboard_overview | 3 | 9 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_earnings/earnings_overview_and_ledger | 10 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_members/members_directory_and_profile | 6 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_members/members_trainer_notes | 2 | 3 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_navigation/components | 0 | 2 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_navigation/hooks | 0 | 1 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_operations/operations_leave_requests | 3 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_operations/operations_member_attendance | 6 | 17 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_operations/operations_trainer_attendance | 10 | 4 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| frontend_trainer/trainer_operations/operations_weekly_availability | 3 | 6 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| public E2E source | 3 | 0 | BLOCKED_BY_SUPPLIED_SCOPE — owning feature / public E2E source |
| Total | 200 | 366 | Global gate FAIL |

Status: B01 BLOCKED, not falsely closed. Identified bounded shared diagnostic repairs VERIFIED at 59ba371. No new source edits in this reconciliation because no actual residual shared diagnostics were found. Root strict flags remain absent, mandatory whole-repository gates remain failing. Feature-specific migration is outside approved B01 scope. Missing authoritative effective permissions, socket connection/auth/event and CSRF/tenant/refresh contracts cannot be fabricated. Legacy dev fixture input validation/physical owner boundaries and full 507-rule semantic reconciliation are incomplete; not a certified static pass. The 200 diagnostics include three public E2E SOURCE type errors (no browser execution). Other feature batches are not started. Runtime remains deferred by user direction. Separate a blocked work disposition from formal closure; no gate waiver. Latest source commit e9d45d3 remains under fresh static CI; only documentary evidence updated here. Resume only to reconcile actual new shared diagnostics or supplied contracts/approved cross-owner migration, not speculative source rewrites.

### B02 — platform_shell_layout / first static execution checkpoint

User explicitly authorized starting B02 after B01 was marked BLOCKED. This changes sequencing only, not the mandatory global gates or B01 contract gaps. B03–B37 remain PLANNED. Input 70b67ab; source commits 24c99f1 and 4064445. Actual completed pre-B02 source CI 49142697179 (e9d45d3), job 151171062555: ordinary tsc PASS, additional strict flags FAIL 200 (none in B02 or shared sources), full ESLint FAIL 366 errors/843 warnings (one B02 error in SocketProvider line 32, react-hooks/set-state-in-effect), EN/HI parity/collision and dependency audit PASS, 0 vulnerabilities. No runtime jobs executed. Source inspection used 30 indexed owner paths and fetched relevant source/contracts/test files; this is not a fresh non-truncated physical tree audit or complete 507-rule semantic review. Original architecture Rule 79 and relevant design/architecture excerpts consulted; no full end-to-end reread claimed.

| Finding | Governing rule/gate | Actual source action | Disposition |
|---|---|---|---|
| B02-F01 | G8.024, React lifecycle | Removed synchronous socket state update from effect and unmount | SOURCE_REPAIRED; fresh lint pending |
| B02-F02 | G7.030/031 | Filter disabled, negative-tabindex, hidden/inert/aria-hidden focus candidates | SOURCE_REPAIRED |
| B02-F03 | G7.030 | Focus dialog itself when no tabbable control; trap Tab outside or on dialog | SOURCE_REPAIRED; regression authored |
| B02-F04 | G7.031 | Cancel RAF on cleanup, restore connected trigger, Escape only if dismissible | SOURCE_REPAIRED |
| B02-F05 | Rule 79/G4.030 | Single in-flight anchor confirmation, prevent late or rejected promise navigation | SOURCE_REPAIRED |
| B02-F06 | Rule 79 | Existing popstate forward assumption and arbitrary router.push cannot establish complete data-loss guard | OPEN; no history-stack contract invented |
| B02-F07 | G4 client boundary | Theme useSyncExternalStore with stable server snapshot | SOURCE_REPAIRED |
| B02-F08 | G5.012 | Optional invalid websocket URL no longer crashes provider; scheme and embedded credentials rejected | SOURCE_REPAIRED |
| B02-F09 | Rule 21/G5.028 | Existing Socket.IO listeners registered before connect, connect_error handled and handlers isolated | SOURCE_REPAIRED |
| B02-F10 | Rule 21/G5.027 | Separate preexisting direct role socket versus required centralized adapter; authority/auth/event contract not established | CONTRACT_MISSING; no transport invented |
| B02-F11 | G1.012/014, Rule 31 | Remove loose transport cast and duplicate language handling; match local discriminated response schema to actual host envelope | SOURCE_REPAIRED |
| B02-F12 | Rule 73/G3.018 | Convert role constants import to type-only | SOURCE_REPAIRED |
| B02-F13 | G7.027/029/Rule 64 | 404/error/retry controls use semantic neutral accessible tokens, 44px minimum and wrapping | SOURCE_REPAIRED |
| B02-F14 | Rule 26/G6.031 | Bound skeleton width and mobile padding; preserve busy status | SOURCE_REPAIRED |
| B02-F15 | G7 tokens/responsive | Remove raw border fallback and add dynamic viewport modal max-height fallback | SOURCE_REPAIRED |
| B02-F16 | G8 behavioral evidence | Empty dialog focus and restore test authored; existing tests preserved | DEFERRED_TO_HOST_RUNTIME |

No new route, API endpoint, business record, permission or event contract invented. Existing route constants and visible controls retained. Scope exclusively B02 source and tracking documents, no B03 source changes. Neutral recovery button styling intentionally replaces low-contrast primary fill while retaining electric-orange palette elsewhere; not a global rebrand. Actual source repairs not yet verified by new CI. Existing local theme/CSS, top-loader mount, route alias, standalone harness, nested dialog behavior, history direction, host-stub synchronization and full owner rules remain open for subsequent bounded verification. B01 blockers preserved; no release or formal closure claimed.

### B02 — consolidated static repair checkpoint / input 1ea7e99

Actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49145075386 completed. Fast-static job 151178737538: ordinary TypeScript PASS, required additional flags FAIL 200 global diagnostics (zero in layout owner), ESLint FAIL 365 errors/843 warnings (zero errors AND warnings in layout owner, prior SocketProvider error resolved), EN 142 registered sources zero collision events, 8 locale owner migration guards zero, locked install and npm audit PASS 0 vulnerabilities. Hindi 151178737154 and resolver 151178737453 PASS. Browser/runtime/behavior jobs skipped. Global gates retained; B01 BLOCKED unchanged. No B03 implementation.

New source commit d99057f: topmost dialog stack controls key/focus events and body scroll lock until last owner closes; hidden/disabled focus filtering retained, out-of-order cleanup does not unlock remaining dialog, connected previous trigger restored only when appropriate. Existing role websocket connection now disconnects on the actual verified host subscribeSessionInvalidated event, rejects subsequent event dispatch, and avoids stale connected state; a fresh authenticated shell mount is required for reconnection. No backend connection/auth/event contract invented. Subscriber stale cleanup guarded. Host root/ThemeToggle use dark class, so provider now observes that single authority rather than stale data-theme. Duplicate ambient API declaration removed within leaf; actual session-event signature added; standalone test harness mounts the real ConfirmProvider. Commit 321ff94: nested-dialog and canonical-response regression source authored, not executed.

| Finding | Rule/gate | Disposition |
|---|---|---|
| B02-F01 | G8.024 | VERIFIED_REPAIRED at 1ea7e99, zero owner lint diagnostics |
| B02-F17 | G7.030/031 | Nested dialog ownership and scroll-lock cleanup SOURCE_REPAIRED |
| B02-F18 | G5 session/Rule 21 | Existing socket disconnects on host invalidation SOURCE_REPAIRED |
| B02-F19 | G7 theme | Single host dark-class authority SOURCE_REPAIRED |
| B02-F20 | G2 portability | Duplicate owner ambient declaration removed, session contract and test harness updated SOURCE_REPAIRED |
| B02-F21 | G8 behavior | Nested dialog and envelope regressions AUTHORED_NOT_RUN |
| B02-F22 | Rule 79/G4.030 | Actual host ConfirmProvider useConfirm returns true if no provider. Current role layout mounts it, but standalone/other callers require separately authorized shared fail-closed repair. BLOCKED_BY_SUPPLIED_SCOPE |

Genuine remaining B02 issues: existing history.forward assumes a Back traversal, cannot establish complete safe Back/Forward or arbitrary programmatic navigation coverage without a verified navigation integration contract and caller migration; no speculative history patch. Existing direct socket vs mandatory centralized adapter remains CONTRACT_MISSING. Current topmost stack only covers this hook's own dialogs, not every shared host overlay. New source static CI pending. Complete 507-clause semantic reconciliation and physical non-truncated tree review not claimed; relevant exact architecture excerpts re-opened, previous design excerpts applied. Legacy docs and existing host stub compatibility across other owners remain incomplete. Static-only runtime evidence deferred by user direction; no runtime pass or formal closure claimed.

### B02 — final bounded static disposition / input 4ff12ef

Actual completed CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49145901765, fast-static job 151181368408: ordinary tsc FAIL 3 TS2305 (src/lib/api.ts missing notifySessionInvalidated and notifyLogoutFailed; src/providers/QueryProvider.tsx missing subscribeLogoutFailed), required additional flags FAIL 203 (200 previous feature/E2E diagnostics + same 3 regression errors), full ESLint FAIL 365 errors/843 warnings, ZERO owner errors/warnings. EN 142 sources zero collisions, 8 migration guards zero violations, locked install and npm audit PASS 0 vulnerabilities; Hindi 151181368556 and resolver 151181368246 PASS. Runtime/browser/behavior jobs skipped. This is a real B02-introduced integration regression from the incomplete ambient module declaration in d99057f, not a new backend defect. No compiler suppression or weakened gate.

| Finding | Rule/gate | Disposition |
|---|---|---|
| B02-F23 | G2.031/G8.022 | Restored all four actual src/lib/session_events.ts exports in owner ambient contract, preserving host code. SOURCE_REPAIRED abccbbf; fresh CI pending |
| B02-F22 | Rule 79/G4.030 | Guard directly reads existing ConfirmContext and denies missing provider instead of using fail-open useConfirm fallback. ConfirmContext ambient signature derived from actual provider. Other host consumers unchanged. SOURCE_REPAIRED locally |
| B02-F24 | Rule 79/G4.030 | Same-document fragment-only navigation no longer unnecessarily prompts or compensates; existing best-effort history handling explicitly documented. SOURCE_REPAIRED; full traversal/programmatic integration not established |
| B02-F25 | G8 behavior | Regression test source for missing confirmation provider and explicit approval added in 6837a03. AUTHORED_NOT_RUN |

Final bounded disposition: B02 BLOCKED, not closed as compliant. Owner ESLint clean at input; ordinary typecheck regression repaired at source but not yet reverified. Legacy history.forward compensation cannot guarantee Back/Forward direction or arbitrary router.push interception; requires verified host navigation integration and actual caller migration. Central WebSocket authority/event contract missing. Shared host confirmation UI accessibility/other caller fail-open behavior remains outside B02; local guard is now fail-closed. Global strict/lint gates remain failing and full 507-clause semantic reconciliation incomplete. Rule 79 original excerpt re-opened; full originals not reread end-to-end. No runtime execution, no invented contracts, no B03 implementation. Source edits limited to actual in-scope defects; do not repeat speculative rewrites. New CI must verify regression fix before ordinary compiler milestone can be restored. B01 BLOCKED unchanged, B03–37 PLANNED.

### B02 — verified ordinary compiler regression resolution / input 2e69e89

Actual CI https://github.com/apanaTimeWeb/temp_gym_erp/actions/runs/49228281321 at retrieval: fast-static job 151445828040 ordinary TypeScript PASS, proving all three previous TS2305 regression diagnostics are cleared (B02-F23 VERIFIED_REPAIRED). Full locale gate and locked install PASS; Hindi job 151445827628 and dependency resolver 151445827971 PASS. Additional strict compiler flags step completed FAILURE; repository ESLint still in progress, committed-lock audit pending. Job log endpoint returned 404 BlobNotFound while running; precise residual strict/lint findings at this commit NOT_VERIFIED. Previous completed 4ff12ef run had zero B02 lint errors/warnings and 203 strict diagnostics (200 preexisting owner/E2E plus 3 regression diagnostics). Do not extrapolate exact new counts. All three runtime/browser/behavior jobs skipped. No new source edit justified by available evidence. Final bounded disposition remains BLOCKED rather than falsely compliant: full navigation traversal/programmatic caller integration, centralized realtime contracts, mandatory global tooling gates and full semantic rule reconciliation remain unresolved. B01 BLOCKED, B03–37 PLANNED. This is evidence-only reconciliation, not a new source change; no additional speculative repair cycle or runtime execution.
