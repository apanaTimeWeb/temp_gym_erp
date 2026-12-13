---
feature: "superadmin_platform_shell_layout"
owner_role: "superadmin"
module_version: 18
api_contract_source: "current v12 role source; host API definitions unavailable; shell translation contract verified locally"
last_verified_date: "2026-10-30"
last_verified_commit: "not-present-in-supplied-zip"
documentation_status: "v12-source-static-audited; host-runtime-deferred"
portability_score: "NOT_VERIFIED"
---

# Superadmin Layout Shell — Autonomous Sub-Module Contract

This contract is grounded in the current v12 role source tree and the existing parent-domain feature contract. It describes the present leaf boundary after the approved RBG-1 restructuring. Any host behavior not represented by this source is explicitly `NOT_VERIFIED`.

## Shared Domain-Navigation Translation Contract

The `SuperadminPlatformShellLayoutStyles` namespace intentionally exposes a limited shared navigation contract to domain-owned `layout.tsx` files. Keys consumed by domain secondary navigation are `navigation.domain_sections` and `navigation.items.*` labels. Both `locales/superadmin_platform_shell_layout_en.json` and `locales/superadmin_platform_shell_layout_hi.json` must keep these keys in parity. This is a presentation/i18n contract only: it does not grant domain layouts ownership of shell business navigation, API behavior, or business data. Billing consumes `plans`, `invoices`, `coupons`, and `usage_meters`; other domains keep their existing label keys. The shared aria-label key exists for accessible navigation naming.

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)

Approved zero-business role shell presentation, route suspense styling and provider composition; not a business workflow requiring an independent entity API. Superadmins use this workspace within the existing server-provided role scope. Components, contracts, API calls, query state, mocks and tests remain owned by this leaf. Backend permission enforcement and host runtime integration are outside this source-only evidence boundary.

## 2. Screen Inventory & Component Responsibility Map

No business screen route is owned by this leaf. The supplied layout domain documentation identifies this as host-configured role-shell infrastructure; the effective public path/rewrite remains `NOT_VERIFIED` without host routing files.

No standalone business screen is declared for this leaf unless an actual route-entry file is present. A runtime URL alias is `NOT_VERIFIED` without host routing configuration.


### v18 physical component inventory


| Owned component | Source responsibility |
|---|---|
| components/SuperadminPlatformShellLayoutMain.tsx | Renders/orchestrates SuperadminPlatformShellLayoutMain within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminPlatformShellLayoutPageSuspenseSkeleton.tsx | Renders/orchestrates SuperadminPlatformShellLayoutPageSuspenseSkeleton within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminPlatformShellLayoutRouteError.tsx | Renders/orchestrates SuperadminPlatformShellLayoutRouteError within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminPlatformShellLayoutSocketProvider.tsx | Renders/orchestrates SuperadminPlatformShellLayoutSocketProvider within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminPlatformShellLayoutThemeProvider.tsx | Renders/orchestrates SuperadminPlatformShellLayoutThemeProvider within its owning Superadmin feature module; no direct backend implementation. |
| components/SuperadminPlatformShellLayoutTopLoader.tsx | Renders/orchestrates SuperadminPlatformShellLayoutTopLoader within its owning Superadmin feature module; no direct backend implementation. |
| components/error_boundary/SuperadminPlatformShellLayoutErrorBoundary.tsx | Renders/orchestrates SuperadminPlatformShellLayoutErrorBoundary within its owning Superadmin feature module; no direct backend implementation. |

## 3. Navigation Contract & User Flows

The existing `SUPERADMIN_PLATFORM_SHELL_LAYOUT_ROUTES.MAIN` constant is `/superadmin`. This leaf does not own business feature routes or an autonomous business workflow.

Canonical route entries now live beside their owning feature under `frontend_superadmin/`; alias-only entries are removed and documented in the route-preservation matrix. This leaf's route/navigation metadata is sourced from the existing typed URL constants and consuming shell components; do not invent new public paths.

## 4. API Contract & UI Data Requirements

The leaf contains `api/superadmin_platform_shell_layout_api_fetch.api.ts`, a generic wrapper around host `apiFetch` that forwards the supplied URL/options and defaults `Accept-Language` from the browser document when absent. It does not declare business endpoint paths or response entity fields.

No business endpoint, payload field, response field, or HTTP method may be introduced on the basis of this leaf alone. Host-provided transport behavior remains subject to the actual `@/lib/api` contract.


### v18 source-derived transport map

Expressions below reference the leaf URL configuration; no endpoint is inferred from a UI label. Runtime backend compatibility remains unverified.


| API source and line | Method | Endpoint expression | Runtime data schema |
|---|---|---|---|
| api/superadmin_platform_shell_layout_api_fetch.api.ts:19 | GET | url | See API wrapper validation |

Response types: `types/superadmin_platform_shell_layout_infrastructure.types.ts`, `types/superadmin_platform_shell_layout_props.types.ts`.

Validation schemas: `schemas/superadmin_platform_shell_layout_api_response.schemas.ts`.


### Typed UI data-consumer evidence (v18)

The component-to-contract property map is recorded in `validation-evidence/ui-data-map.json` at delivery root. This leaf has 6 typed property reads with source and declaration line numbers. This is source linkage evidence; live API/OpenAPI and browser rendering remain separate checks.

## 5. Query Key Registry & Server State

No leaf-owned TanStack Query key registry is evidenced in the current leaf. If source scans identify a query key after further repair, add it here from its exact `config/` file; otherwise this section remains not applicable.

## 6. Mutation Inventory & Lifecycle Operations

No leaf-owned business mutation is evidenced. User-intent mutations remain owned by the individual business leaf that declares the API operation. The layout transport adapter is a generic transport boundary, not a business mutation API.

## 7. Permissions and Role Rules

Role scope is Superadmin. The source package does not include the full host authorization/session configuration; frontend visibility does not replace backend authorization. Unobserved permission names and business gates are `NOT_VERIFIED`, not inferred.

## 8. State Ownership & Architecture Flow

The current layout infrastructure provides role-level providers, dialog/unsaved-change hooks, error recovery, and transport adaptation. It must not persist business records or own domain cache state.

## 9. Offline, Loading, Empty, and Error States

A complete offline/reconnect contract is not evidenced in this role-only archive. Do not claim offline support. Any reconnect behavior requiring host services is `NOT_VERIFIED` until the actual host adapter contract and tests are available.

## 10. Security and PII Rules (Data Masking & Guards)

- Never expose credentials, access tokens, secrets, or private tenant data in UI state, logs, navigation metadata, or browser storage.
- Backend authorization remains authoritative.
- Do not introduce `gymId`/`branchId` or other tenant identity into mutation bodies unless an explicitly verified contract requires it; the authentication context governs tenant identity.
- Preserve existing source behavior and test fixtures during structural moves.

## 11. Accessibility Requirements (A11y)

Follow WCAG 2.2 AA, semantic HTML, keyboard operation, visible focus, descriptive accessible names, and reduced-motion preferences from the governing web design system. Preserve the currently supplied keyboard/focus behavior and the leaf-local accessibility tests. Any host-only checks must be labelled `DEFERRED_TO_HOST_RUNTIME`.

## 12. Background Tasks & Realtime Events

No background task, scheduler, or timer-owned business process is declared for this leaf. Loading indicators and route progress UI do not establish a business background-task contract.

## 13. Feature Flags & Tenant Settings

No leaf-owned feature-flag contract is evidenced in current source. Do not infer a rollout flag or invent a new flag name.

## 14. Cache Invalidation & Consistency

No leaf-owned business query cache is evidenced. Do not add query invalidation to shell infrastructure. Feature-owned TanStack Query keys and their cache updates remain in the owning feature leaf.

## 15. Migration, Rollback & Edge Cases (AI Warnings)

RBG-1 removes the seven artificial category parents and promotes domain roots to `frontend_superadmin/`. This leaf is the terminal execution unit below `superadmin_platform_shell_layout`. If rollback is necessary, use the immutable original `frontend-superadmin-v5-fix.zip`; do not reintroduce the seven category parents into the repaired tree.

## 16. Test Coverage Map & Quality Gates

Current leaf test files:
- `tests/SuperadminPlatformShellLayoutRouteContract.test.ts`
- `tests/hooks/useSuperadminPlatformShellLayoutDialogA11y.test.tsx`
- `tests/hooks/useSuperadminPlatformShellLayoutUnsavedChangesGuard.test.ts`

Test availability is not test success. Tests must be run with the host-supported runner when available; results not executed in this archive environment must remain `DEFERRED_TO_HOST_RUNTIME`.

## 17. Architecture Exceptions (ADRs)

No new architecture exception is introduced by RBG-1. The existing role-shell transport adapter and navigation metadata are retained as found. Any cross-domain infrastructure import constraints are explicitly tracked for a later dependency-isolation pass; no exception is implied by this document.


### v18 explicit infrastructure exceptions

- Dynamic virtual list position/height styles, when present, are generated from TanStack Virtual measured geometry. Semantic token classes still control colors, spacing and focus. Static inline business styling is not permitted.
- Static loading placeholders may use fixed positional keys because they are not reorderable server entities. Stable backend identifiers remain required for data rows.
- Form-library `register` attribute spreads target primitive HTML inputs; no blind business-component prop forwarding is allowed.
- Next.js active navigation shells may use a client boundary for `usePathname`; ownership and mutable business state remain inside the feature leaf.

## 18. Known Contract Gaps & Bug Log

- Host package scripts, TypeScript configuration, root Tailwind tokens, and application routing rewrites are not included in the supplied archive.
- Public route reachability cannot be verified from filesystem entries alone.
- External backend behavior not recorded in source contracts is `CONTRACT_MISSING`.

## 19. Rule Compliance Checklist (35+ Verification Items)

- [x] Leaf directory is exactly one level below its domain container.
- [x] No feature-bearing child submodule exists beneath the leaf.
- [x] Internal organization uses canonical category folders.
- [x] URL configuration is in `config/` and uses the leaf-specific name.
- [ ] Standalone test harness and host contract stubs verified — scheduled for RBG-2.
- [ ] Full 22-section source contract and token reconciliation verified — scheduled for RBG-3 re-audit.

## 20. Standalone Run, Mock & Test Harness

The role archive does not provide the host package manifest needed to assert an executable standalone command. V2.11 requires a leaf-owned `tests/harness/bootstrap.ts` and harness component; these are not present in this RBG-1 checkpoint and are assigned to RBG-2. Existing test filenames are inventoried in Section 16. Do not report a passing isolated run until the harness is authored and the runner is executed.


### v18 isolated validation

The root `isolated-validation` adapter supplies documented host primitives for source tests only. It is not a production session/authentication implementation. Each leaf was also checked independently against its own `contracts/host-stubs.d.ts`; per-leaf results are in `validation-evidence/standalone-typechecks.json`.

## 21. Module Portability & Host Integration Guide

Imports use the `@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/...` alias convention. The host must resolve `@/features` to the feature source root and supply approved zero-business UI, API, logger, socket and display-value infrastructure. The required `contracts/host-stubs.d.ts` portability boundary is present in this leaf and statically inventoried. Standalone semantic typechecking still depends on the host TypeScript/dependency environment and is not claimed as executed here. No root host files are requested or changed as part of this role-module repair.


### v18 external dependency manifest


| Approved host file |
|---|
| @/lib/api |
| @/lib/logger |
| @/components/ui/Feedback/ConfirmProvider |

Deleting this leaf requires removing its route registration/navigation entry only; no sibling business source imports it. Framework libraries are pinned by the isolated validation lockfile.

## 22. Deliverables & Version History (8/8 Portability Score)

- Input baseline: `frontend-superadmin-v5-fix.zip` (SHA-256 recorded in the execution state).
- RBG-1 static gate: terminal leaf and canonical category structure verified; route entries preserved; in-scope import and mock path re-audit passed. Resolved cross-leaf dependencies remain open for RBG-2 and are not claimed as isolated.
- Delivery status at this checkpoint: `IN_PROGRESS`; no completion ZIP is claimed.

### v18 source repair record

Canonical schema/type/constant casing and imports, error-message privacy, explicit cache reconciliation, early-return rendering and standalone host contracts were repaired where applicable. Root evidence records executed checks and outstanding release verification; no 8/8 runtime score is claimed.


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
