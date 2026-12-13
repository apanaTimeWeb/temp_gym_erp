# B01 — shared-host repair authorization proposal (not approved, not executed)

Repository: apanaTimeWeb/temp_gym_erp; target branch: frontend_superadmin_fixes only.
Discovery baseline: 823addafca5aacf0f4da93c1413aa8e358c3505d. Role-only repair checkpoint: c1b4c17c2528563236ce394396ac1d6440eb051c.
Existing Electric Orange palette is protected. No backend changes, other branches, other role business files, force pushes, or invented host contracts. Shared infrastructure affects other roles; approval must explicitly permit its bounded cross-role impact. Read consumer contracts before proposing changes, with separate approval for additional paths. The following packages are proposals, not RBG closure or permission to implement everything at once.

| Package | Primary scope (candidate file allowlist; additions require scope review) | Evidence / rules | Acceptance |
|---|---|---|---|
| SH01 Identity and permissions | src/lib/api.ts; src/lib/usePermissions.ts; related shared session contract tests (new names to be agreed) | F15, F21; Architecture Rules 25, 58; UX DoD security | Obtain verified session claims and backend auth contract; remove unconditional privileged demo/permission fallbacks from production; fail closed in UX; genuine explicitly authorized demo flow kept separate; tests for unauthenticated, denied, allowed, expired, malformed session. No invented claims or server auth assertion. |
| SH02 Transport and canonical envelope | src/lib/api.ts; src/lib/api-raw.ts; transport contract tests | F13–14, F17, F22; Rules 14, 22, 31, 58 | Freeze actual endpoints, auth/CSRF, refresh, platform versus tenant scope and raw download exceptions; reject invalid schemas/envelopes; preserve request identity and normalized errors; credentials and single-flight refresh only per verified contract; test 400/401/403/invalid schema/invalid envelope/network/abort/retry. |
| SH03 Query/session lifecycle | src/providers/QueryProvider.tsx; src/lib/api.ts; shared lifecycle contract tests | F16; Rule 22; Delivery Gate 12 | One verified session change/logout integration, cancel/clear query cache and reset appropriate stores before new scope renders; test tenant/user/branch switch and expiry. Additional session integration paths require explicit approval. |
| SH04 WebSocket adapter | src/lib/socket.ts; adapter contract tests | F23; Rule 21 | Obtain verified socket URL/auth/event contract and environment policy; use actual WebSocket-only socket.io-client in production; deterministic mock isolated to test/dev; cleanup, reconnect, invalid event and authorization tests. No invented events or URL. |
| SH05 Theme/accessibility | src/app/globals.css; src/test/vitest-axe.ts; vitest.config.ts; package.json and lockfile only for approved test dependency changes | F03–04, F09, F24; UX §§1, 13, 13A | Preserve exact existing primary and surface palette; repair contrast via accessible foreground/focus semantic tokens, not rebranding. Replace no-op axe adapter with actual axe execution and positive-control failure test. Token mapping, dark/light and affected-consumer regression checks. |
| SH06 Toolchain and CI | package.json; package-lock.json; tsconfig.json; eslint.config.mjs; next.config.ts; .github/workflows/entry-quality.yml; new security/architecture workflow and precommit files only after precise allowlist approval | F06–08, F11, F25; Rules 61, 63, 74 | Check installed Next docs/locked dependency graph; fix lint/build commands, strict flags, mechanical boundaries and theme checks; actual dependency/secret scan and source-map/security-header verification. Dependency downgrades require compatibility proof, not blind replacement. No credential file contents or secrets in evidence. |
| SH07 Locale host | src/providers/IntlProvider.tsx; src/i18n/request.ts; src/i18n/messages.ts; locale contract tests | F18, F26; Extended Rule 18 | Verify active locale sources, fallback and namespaced feature-local assembly; preserve current translations; no invented locale switching behavior or other-role source changes. |
| SH08 Shared regression integration | Shared test config and approved existing test files only; exact paths to be agreed after dependency discovery | Rules 15A, 61, 74; both DoD | Run real typecheck, lint, Vitest, authenticated E2E and build in trusted host; no skipped tests or stubbed checks counted as passes. Record changed-file scope, actual test outputs and residual risks. |

## Authorization boundaries

Recommended: approve SH01 discovery and a bounded implementation RBG first, limited to the named shared paths and explicitly approved contract tests. Freeze session/permission and production-versus-demo behavior from supplied evidence before code mutation. Do not modify other role business files. SH02–SH08 remain separate pending packages. The same file appears in more than one package; use sequential commits and rebase the plan on verified HEAD before each package. Limit each repair RBG according to the governing workload rules, and do not fabricate findings to satisfy a minimum. If a contract is absent, label CONTRACT_MISSING and continue independent authorized repairs; no invented endpoints or permissions. User approval is required to touch shared files, and backend enforcement remains BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND until actual backend evidence is supplied. No Batch 02 start implied by this plan.

## Verification and rollback

Capture baseline commit and relevant contracts, exact allowed paths, behavior preservation matrix, before/after tests, and commit compare. Roll back only the package commit using an approved non-destructive revert if regressions are confirmed; no force push. A passing client permission check is not server-side authorization proof. Keep all P0/security findings open until physically verified. No final release or formal RBG closure from this proposal.

## SH01 authorization and execution status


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

