# v18 integration guide

Copy frontend_superadmin/ into the host src/app/frontend_superadmin/ and merge the separate playwright_E2E/ tree into its existing test setup. Preserve the production host transport/session providers, global theme CSS and approved UI primitives. The isolated adapters must never replace production authentication or authorization code.

Existing route and wire-path inventories are preserved. The system_ops_cache_management sibling is the independent Redis telemetry/flush workspace; the infrastructure route retains node monitoring and links to it. All 35 URL configs expose one local ROUTES/API pair; imports were updated with the source.

For reproducible isolated checks: from isolated-validation/, run npm ci, npm run typecheck, npm run typecheck:features, npm run typecheck:harness and npm test. The supplied lockfile fixes the tested dependency graph. These tests use real owning-module APIs, handlers and fixtures with declared test-only host adapters.

Browser development entries live under each applicable leaf tests/harness/*DevelopmentHarness.tsx; cache uses its existing local harness. The host serves mockServiceWorker.js and semantic theme CSS. Gyms Detail requires a fixture gymId prop. Shell infrastructure leaves retain provider/navigation harnesses instead of inventing entity empty states. Mount development harnesses only in development/test.

Run the real host gates in HOST_VERIFICATION_REQUIRED.md before production release. Read the current RBG ledger and individual checklist statuses. No all-runtime or all-RBG-complete certification is implied by this ZIP.

Rollback: restore the prior archive and its integration registration. No backend migration or wire-contract rename is introduced by these repairs.

## Batch 01 — current repository verification checkpoint

The previous v18 archive instructions above are historical. The frozen branch tree did not contain the referenced isolated-validation/ directory or HOST_VERIFICATION_REQUIRED.md; do not assert those artifacts or historical test results are available in this checkout. See [MASTER_BATCH_TRACKER.md](./MASTER_BATCH_TRACKER.md) for the exact baseline, pending host checks and repair evidence. The root redirect retains its existing dashboard destination through the role navigation contract; the 404 recovery retains its translation keys, test IDs and destination with accessible neutral styling. The new role-entry regression is authored, not executed. Shared palette, package manifest and other roles are unchanged. Batch 01 remains IN_PROGRESS; no release claim.

## Batch 01 — checkpoint 02 recovery

Read [MASTER_RULE_REGISTRY.md](./MASTER_RULE_REGISTRY.md) (507 contiguous source-span entries) and [MASTER_BATCH_TRACKER.md](./MASTER_BATCH_TRACKER.md) checkpoint 02 for shared transport, identity, cache and localization findings. Registry commit: f5812bd22a098ae6207869982bbd4db70d1a421a; recovery source/test commit: 94c317f5b7fdaf42a9ea70186ce39d4edef3bfb5. The recovery regression requires an authenticated host and 320px viewport; verify role-specific not-found boundary, accessible name, target dimensions, keyboard activation and final dashboard route. Browser, typecheck, lint, tests and build were not run here. Resolve shared P0 risks with separately approved shared-host scope and verified session/API contracts before release; do not waive them. Preserve existing palette. Batch 01 is open and Batch 02 has not started.

## Batch 01 — checkpoint 03

The role-only catch-all uses the existing localized role not-found boundary. Existing declared feature routes and dashboard destination are unchanged in source. The dedicated Superadmin Batch 01 test config requires a real authorized host and session state; set E2E_BASE_URL and E2E_STORAGE_STATE in the trusted host environment, then run `npx playwright test --config=playwright_E2E/frontend_superadmin_e2e/playwright.batch01.config.ts`. Do not put session state files into Git or generate privileged demo cookies. Config selects only foundation redirect and recovery tests. Verify actual route precedence, recovery, focus, dimensions and both themes; tests not run here. See [RE_AUDIT_CHECKLIST_RESULT.md](./RE_AUDIT_CHECKLIST_RESULT.md) and [SHARED_HOST_REPAIR_AUTHORIZATION_PLAN.md](./SHARED_HOST_REPAIR_AUTHORIZATION_PLAN.md). Shared changes remain unauthorized, palette unchanged. Batch 01 remains open; Batch 02 not started.

## Checkpoint 04 — SH01 fail-closed identity checkpoint

Shared identity and permission source was authorized and repaired in 384a8f9dbb429cf01273c80d9bc1b35ad6308374. The synchronous getUser returns null and can denies unverified claims. Existing permission-gated screens may deny legitimate users until the missing mounted session-status route and verified capability contract are repaired; do not deploy as a fully working identity integration. See SHARED_HOST_REPAIR_AUTHORIZATION_PLAN.md for exact source evidence and proposed additional authorization. Seven authored tests are in src/lib/sharedIdentityPermissions.contract.test.ts; run `npx vitest run src/lib/sharedIdentityPermissions.contract.test.ts` on a trusted installed checkout. Only isolated fingerprint-matched source excerpts passed local tsc and five smoke scenarios; full suite not executed. No SH02, SH03 or B02 execution.

## Checkpoint 05 — SH01 session integration extension
The documented GET /frontend_auth/auth/token is now registered. Test from a trusted installed checkout: `npx vitest run src/lib/sharedIdentityPermissions.contract.test.ts src/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreSessionServerUtilities.test.ts src/app/frontend_auth/auth_session/session_status_refresh_and_restore/tests/AuthSessionStatusRefreshAndRestoreMountedTokenRoute.test.ts`. Verify actual credential login, status request with real HttpOnly cookie, logout/expiry, explicitly authorized non-production demo and 401/403 behavior in a trusted host. Do not store credentials or real session responses in Git. No capability contract yet; all can() checks remain denied, getUser() synchronous consumers remain null. Local strict compilation and 10 mock-fetch smoke scenarios passed only for fingerprint-matched identity excerpt; full suites not run. Do not deploy as completed authentication integration. Existing palette protected; no SH02 or Batch 02 work.
