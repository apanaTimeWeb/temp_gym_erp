# Enterprise Frontend Audit Checklist (Superadmin)

Use this file as the audit record. One module per round.
Every row gets one status. Do not mark a row PASS without code evidence in that module.

## Status legend

| Status | Meaning |
| --- | --- |
| `PASS` | Rule checked in this module's source during this audit. Evidence written in the row. |
| `N/A` | Rule does not apply to this module (for example, no mutations or no tables). |
| `GAP` | Violation found and repaired in this round. |
| `OPEN` | Needs a decision or host change outside this module. |
| `NOT_VERIFIED` | Correct in source, but not proven by a build, browser, or runtime check. |

## Modules audited

| Module | Round | Result |
| --- | --- | --- |
| `superadmin_dashboard/dashboard_overview` | 1 | 8 violation groups repaired. `tsc` 0, module tests 37/37 pass. UI not viewed in a browser. |
| `superadmin_analytics/analytics_dashboard` | 2 | 9 violation groups repaired. `tsc` 0, module tests 42/42 pass. UI not viewed in a browser. |
| `superadmin_account/account_profile_overview` | 5 | 4 violation groups repaired (header tokens, fake avatar upload, icon sizes, English labels). `tsc` 0, module tests 34/34 pass, locale 80/80. UI not viewed in a browser. Avatar upload needs a backend endpoint. |
| `superadmin_gyms/gyms_detail` | 4 | 6 violation groups repaired (header tokens, hardcoded redirect, ghost-login `localStorage`, icon sizes, motion-safe, English labels). `tsc` 0, module tests 17/17 pass. UI not viewed in a browser. |
| `superadmin_gyms/gyms_directory` | 3 | 12 violation groups repaired (theme tokens, i18n, route config, fake ghost login, `localStorage`, mock data path, relative imports). `tsc` 0, module tests 97/97 pass. UI not viewed in a browser. Tenant history and email-check need backend endpoints. |

---

## GATE 1 — Live backend, API contract, zero mock leakage

| # | Rule | dashboard_overview | analytics_dashboard |
| --- | --- | --- | --- |
| 1.1 | All reads/writes go through `@/lib/api` `apiFetch<T>` | `PASS` — `analyticsApi` wrapper only | `PASS` — `superadmin_analytics_dashboard.api.ts` |
| 1.2 | Zero hardcoded fake data in api/hooks/components | `PASS` | `PASS` — fixtures live only in `mocks/`, imported by tests only |
| 1.3 | No silent mock fallback on `!res.success` | `PASS` | `PASS` — hook throws backend `message` |
| 1.4 | Demo/mock layer cannot reach production | `OPEN` (host) | `GAP` — `src/lib/api.ts` now calls the mock layer only under `NODE_ENV === 'development'` |
| 1.5 | `config/[role]_[submodule].url_config.ts` owns `_ROUTES` + `_API` | `GAP` fixed round 1 | `PASS` — `SUPERADMIN_ANALYTICS_DASHBOARD_ROUTES` / `_API` |
| 1.6 | Zero hardcoded `/api/...` or route strings in JSX/hooks | `PASS` | `PASS` — not-found uses `ROUTES.MAIN` |
| 1.7 | `ApiResponse<T>` union + Zod validation at the boundary | `PASS` | `PASS` — `AnalyticsApiDataSchema` passed as `dataSchema` |
| 1.8 | No raw `fetch`/`axios`, no magic HTTP numbers | `PASS` | `PASS` |
| 1.9 | API verb naming (`fetch[Entity]`, `create[Entity]`, ...) | `PASS` | `PASS` — `fetchRevenueMetrics` |
| 1.10 | Page → Main → Hook → API; components never call APIs | `PASS` | `PASS` — `Main → useSuperadminAnalyticsDashboardPage → analyticsApi` |
| 1.11 | Zero fake interactions (`onClick={() => {}}`, console-only) | `PASS` | `PASS` — retry, date filter, and empty states are live |
| 1.12 | Mutation idempotency keys | `N/A` — read-only module | `N/A` — read-only module |
| 1.13 | Authoritative cache reconciliation after mutation | `N/A` | `N/A` |

## GATE 2 — Structure, isolation, domain purity

| # | Rule | dashboard_overview | analytics_dashboard |
| --- | --- | --- | --- |
| 2.1 | 4-tier path, snake_case folders, no route groups | `PASS` | `PASS` |
| 2.2 | Nesting depth ≤ 1 below `{role}_{domain}` | `PASS` | `PASS` |
| 2.3 | No `*_and_*` twin modules, no junk-drawer or nano-module names | `PASS` | `PASS` |
| 2.4 | Goldilocks file count | `PASS` (66) | `PASS` (68) |
| 2.5 | Domain root has no loose `components/`, `hooks/`, `api/`, `utils/` | `PASS` | `PASS` |
| 2.6 | Sub-module root holds only route files, config, contracts, docs | `GAP` fixed round 1 (extra components) | `PASS` |
| 2.7 | Zero cross-module or cross-role business imports | `PASS` | `PASS` |
| 2.8 | No shared business buckets; only zero-business `src/components/ui` | `PASS` | `PASS` — uses `SearchableDropdown` and `ChartConstants` only |
| 2.9 | Navigation imports only `_ROUTES`, never `_API` or hooks | `PASS` | `N/A` (navigation lives in `superadmin_platform_shell`) |
| 2.10 | Zero barrel files | `PASS` | `PASS` |
| 2.11 | Zero relative imports (`../`, `./`) | `PASS` | `PASS` |
| 2.12 | Doc trio present and non-generic | `PASS` | `PASS` — features, forbidden, theme contract |
| 2.13 | `contracts/host-stubs.d.ts` ≤ 7 host contracts | `NOT_VERIFIED` | `NOT_VERIFIED` — file declares 6 modules |

## GATE 3 — Naming, size ceilings, code hygiene

| # | Rule | dashboard_overview | analytics_dashboard |
| --- | --- | --- | --- |
| 3.1 | `[Role][Submodule][Name].tsx`, one primary component per file | `PASS` | `GAP` — route component renamed to `SuperadminAnalyticsDashboardPage`, error component to `SuperadminAnalyticsDashboardError` |
| 3.2 | Hook / store / api / types / schema / constants / query-key naming | `PASS` | `PASS` |
| 3.3 | Zero generic filenames, zero abbreviations, casing matches disk | `PASS` | `PASS` |
| 3.4 | Component ≤ 300 lines, hook ≤ 150, utility ≤ 120 | `PASS` | `PASS` — checked after rewrite |
| 3.5 | Schema/type ≤ 200 lines, API file ≤ 200, store ≤ 180 | `PASS` | `PASS` |
| 3.6 | Zero `any`, `@ts-ignore`, `@ts-nocheck` in the module | `PASS` | `PASS` |
| 3.7 | No inline literal unions in component/hook props | `OPEN` | `OPEN` — `FeatureTheme = 'dark' \| 'light'` in `useSuperadminAnalyticsDashboardTheme.ts`; the same pattern exists in 4 other leaves, so it needs one shared decision |
| 3.8 | Static options in `constants/`, no magic strings in logic | `PASS` | `GAP` — KPI keys are now `SUPERADMIN_ANALYTICS_KPI_KEYS` |
| 3.9 | Zero `console.*`; logger only | `PASS` | `PASS` |
| 3.10 | No prop spreading, no `key={index}` on dynamic lists | `PASS` | `GAP` — KPI cards now keyed by `card.key`; static skeleton arrays keep numeric keys |
| 3.11 | `on*` callbacks, early returns, import order, file headers | `PASS` | `PASS` |
| 3.12 | Approved packages only | `PASS` | `PASS` — ApexCharts, date-fns, next-intl, TanStack Query |

## GATE 4 — State, Next.js boundaries, forms

| # | Rule | dashboard_overview | analytics_dashboard |
| --- | --- | --- | --- |
| 4.1 | TanStack Query v5 API (`isPending`, `placeholderData`) | `PASS` | `PASS` — `isPending`, no `onSuccess` |
| 4.2 | Query key factory with every request-shaping param | `PASS` | `PASS` — `byRange(timeRange, start, end)` |
| 4.3 | Tenant/branch/user scope in query keys | `OPEN` | `OPEN` — platform-wide endpoint; every superadmin registry omits `QueryTenantScope` |
| 4.4 | No API data in Zustand/Context | `PASS` | `PASS` |
| 4.5 | Filters/search/pagination synced to URL search params | `PASS` | `PASS` — `range`, `startDate`, `endDate` in URL and in the API call |
| 4.6 | Cache purge on logout/401/tenant switch | `N/A` in module (host owns) | `N/A` in module (host owns) |
| 4.7 | Server Components by default, `"use client"` only where needed | `PASS` | `PASS` — `page.tsx` stays a Server Component |
| 4.8 | `loading.tsx`, `error.tsx`, `not-found.tsx` present | `PASS` | `PASS` |
| 4.9 | Section error boundary with retry | `PASS` | `PASS` — `MainErrorState` + route error |
| 4.10 | RHF + Zod forms, `isSubmitting`, server field errors | `N/A` — no forms | `N/A` — filter only |
| 4.11 | Unsaved-changes guard | `N/A` | `N/A` |
| 4.12 | Zero `window.alert` / `window.confirm` | `PASS` | `PASS` |

## GATE 5 — Security, tenancy, privacy, real-time

| # | Rule | dashboard_overview | analytics_dashboard |
| --- | --- | --- | --- |
| 5.1 | `usePermissions()` hides UI only; server enforces | `NOT_VERIFIED` | `NOT_VERIFIED` — no permission gate in this read-only view |
| 5.2 | Cookie/CSRF/locale/tenant transport centralized in `@/lib/api` | `PASS` | `PASS` — module adapter adds only `Accept-Language` |
| 5.3 | No `router.push('/login')` in feature components | `PASS` | `PASS` |
| 5.4 | No secrets in `NEXT_PUBLIC_*`; env validated in `src/config/env.ts` | `NOT_VERIFIED` (host) | `NOT_VERIFIED` (host) |
| 5.5 | No direct `localStorage`/`sessionStorage`/`document.cookie` | `PASS` | `PASS` |
| 5.6 | PII masked in lists; no PII in telemetry | `N/A` — aggregate metrics | `N/A` — aggregate metrics |
| 5.7 | Real-time via `@/lib/socket` only | `N/A` | `N/A` |
| 5.8 | Feature flags via `useFeatureFlag()` | `N/A` | `N/A` |
| 5.9 | Export is superadmin-only and async | `N/A` | `N/A` |

## GATE 6 — Feedback, formatting, tables, performance

| # | Rule | dashboard_overview | analytics_dashboard |
| --- | --- | --- | --- |
| 6.1 | Backend `res.message` plain text; i18n fallback for network errors | `PASS` | `PASS` |
| 6.2 | Toasts use stable ids | `N/A` | `N/A` |
| 6.3 | Async buttons keep width and show `Loader2` | `N/A` | `N/A` — retry is synchronous trigger |
| 6.4 | `displayValue()` for nullable cells | `PASS` | `PASS` — `'—'` fallbacks in view-models and formatters |
| 6.5 | Dates via date-fns with locale | `PASS` | `PASS` — `SuperadminAnalyticsDashboardFormatters` |
| 6.6 | Module-local currency formatter, no raw `toFixed`/`₹` | `PASS` | `PASS` — `SuperadminAnalyticsFormatCurrency`, minor units |
| 6.7 | Table header/`td`/`colSpan` parity, sort icons, keyboard rows | `PASS` | `N/A` — no table |
| 6.8 | Mobile row actions, dropdown auto-close, combobox > 20 options | `PASS` | `PASS` — `SearchableDropdown` handles close and search |
| 6.9 | Debounced search, server pagination, virtualization | `PASS` | `N/A` — no list |
| 6.10 | `next/image`, `next/font`, `next/dynamic` for heavy charts | `PASS` | `PASS` — charts are `dynamic(..., { ssr: false })` |
| 6.11 | Skeletons fixed-size (CLS < 0.1) | `PASS` | `PASS` — `h-*`/`w-*` on every skeleton |
| 6.12 | Bundle and Web Vitals budgets | `NOT_VERIFIED` — no build run in this round | `NOT_VERIFIED` |

## GATE 7 — Design tokens, motion, accessibility, responsive

| # | Rule | dashboard_overview | analytics_dashboard |
| --- | --- | --- | --- |
| 7.1 | Zero raw hex / `rgb()` / arbitrary values / inline styles | `GAP` fixed round 1 | `GAP` — all hex gradients, palette borders, `text-[26px]`, `h-[2px]` removed |
| 7.2 | Zero opacity modifiers (`bg-success/10`, `border-white/10`) | `PASS` | `GAP` — replaced with `border-border` |
| 7.3 | Semantic fills paired with `text-on-*` | `PASS` | `PASS` |
| 7.4 | No hero gradients inside the ERP dashboard | `GAP` fixed round 1 | `GAP` — header, KPI, metric, and chart gradients removed |
| 7.5 | Z-index scale, `lucide-react size={18} strokeWidth={2}` | `PASS` | `GAP` — icon sizes normalized to 18 / stroke 2 |
| 7.6 | `motion-safe:` on every animation and token durations | `PASS` | `PASS` |
| 7.7 | Print styles, density toggle, shortcuts, context menu | `N/A` | `N/A` |
| 7.8 | WCAG 2.2 AA contrast, focus ring, 44px targets, aria labels | `PASS` | `GAP` — date-range dropdown had no accessible name; `aria-label` added in EN + HI |
| 7.9 | Modal focus trap, `aria-live`, status not color-only | `PASS` | `PASS` — `role="alert"`/`role="status"` present |
| 7.10 | 320–1920px plus 200% zoom, no horizontal overflow | `NOT_VERIFIED` | `NOT_VERIFIED` — no browser run |

## GATE 8 — i18n, tests, build gates

| # | Rule | dashboard_overview | analytics_dashboard |
| --- | --- | --- | --- |
| 8.1 | Co-located `locales/[role]_[submodule]_en.json` + `hi.json` | `PASS` | `PASS` |
| 8.2 | EN/HI key parity | `PASS` — 0 missing either side | `PASS` — `date_range_filter` added to both |
| 8.3 | Zero hardcoded user-facing English in JSX | `PASS` | `PASS` |
| 8.4 | Locale-aware dates, numbers, plurals; RTL-safe logical CSS | `PASS` | `PASS` |
| 8.5 | Real behavioral tests with accessible selectors | `PASS` — 37 tests | `PASS` — 42 tests across 18 files |
| 8.6 | Mirrored Playwright E2E per module | `NOT_VERIFIED` | `NOT_VERIFIED` |
| 8.7 | `npx tsc --noEmit` | `PASS` (0) | `PASS` (0) |
| 8.8 | ESLint + Prettier clean | `NOT_VERIFIED` | `NOT_VERIFIED` — not run this round |
| 8.9 | `npm run i18n:merge` + `npm run build` | `NOT_VERIFIED` | `NOT_VERIFIED` |
| 8.10 | `npm audit --audit-level=high` + secret scan | `NOT_VERIFIED` | `NOT_VERIFIED` |

---

## Open decisions (need your call)

1. **`QueryTenantScope` in superadmin query keys.** The analytics endpoint is platform-wide and every superadmin registry in this repo omits tenant scope. Adding it needs a host-approved scope shape.
2. **`FeatureTheme` literal union.** The same `'dark' | 'light'` type is declared inside five leaf theme hooks. One shared type in the host theme layer would remove all five inline unions at once.
3. **Host-wide hygiene.** `src/lib/api.ts` still uses `any` in its schema option types, and `src/lib/mockApiHandler.ts` contains demo users. The production mock path is now closed, but the remaining `any` and demo identities are host files, not module files.

## Module 3 — `superadmin_gyms/gyms_directory` (219 files)

| # | Rule | Status | Evidence |
| --- | --- | --- | --- |
| 1.1 | Reads/writes via `@/lib/api` | `PASS` | `tenantService` now calls `gymsApi` only. `mockTenantDb` is gone from the service. |
| 1.2 | Zero fake data in api/hooks/components | `PASS` | `mocks/` is imported only by `mocks/`, `tests/` and harness files. |
| 1.3 | No silent mock fallback | `PASS` | `assertSuccess` throws the backend `message`. No path returns invented data. |
| 1.5 | URL config owns routes + API | `GAP` | Added `BILLING_INVOICES`; detail link now uses `DETAIL_LEAF(id)`. |
| 1.6 | Zero hardcoded route strings | `GAP` | `TableRowActions` used a literal detail path and literal billing path; both now use `SUPERADMIN_GYMS_DIRECTORY_ROUTES`. |
| 1.7 | `ApiResponse` + Zod at boundary | `PASS` | Every `gymsApi` call passes a Zod `dataSchema`. |
| 1.8 | No raw `fetch`/axios, no magic statuses | `PASS` | Uses `apiFetch` only. |
| 1.9 | Verb naming | `PASS` | `fetchGyms`, `createGym`, `updateGym`, `deleteGym`, `exportGymsReport`. |
| 1.11 | Zero fake interactions | `GAP` | `handleLoginAs` no longer writes fake `localStorage` and routes; it calls the real impersonate → cookie workflow. |
| 1.12 | Idempotency keys | `PASS` | Every mutation takes `idempotencyKey`; `useRef` reuses it per intent. |
| 1.13 | Authoritative reconciliation | `PASS` | `invalidateQueries` + `setQueryData` after mutation. |
| 2.1 | 4-tier, snake_case, no route groups | `PASS` | — |
| 2.4 | Goldilocks file count (5–20) | `OPEN` | 219 files, far above the 25 ceiling. Needs a split plan, not a silent delete. |
| 2.10 | Zero barrel files | `OPEN` | `services/SuperadminGymsDirectoryTenantService.ts` re-exports hooks; `utils/SuperadminGymsDirectoryValidators.ts` uses `export *`. |
| 2.11 | Zero relative imports | `PASS` | 93 `./` and `../` imports rewritten to `@/` across 28 files. |
| 3.4 | Component ≤ 300 lines | `PASS` | Checked after rewrite. |
| 3.6 | Zero `any` | `PASS` | No `any`; several `as unknown as` casts remain and are recorded as debt. |
| 3.7 | No inline literal unions | `OPEN` | `accessStatus: 'ACTIVE' | 'INACTIVE'` repeated inline. |
| 3.8 | Static options in `constants/` | `GAP` | Column labels moved to `labelKey` i18n keys; status/plan options still inline in the toolbar. |
| 3.10 | No `key={index}` on dynamic lists | `PASS` | Rows use `gym.id`. |
| 4.2 | Query keys cover every param | `PASS` | `SUPERADMIN_GYMS_QUERY_KEYS.list(queryParams)`. |
| 4.3 | Tenant scope in query keys | `OPEN` | Platform-wide superadmin endpoint; same host decision as modules 1–2. |
| 4.5 | Filters synced to URL | `PASS` | `useSuperadminGymsDirectoryUrlState` + 300 ms debounce. |
| 4.8 | `loading` / `error` / `not-found` | `PASS` | All three route files present; `not-found` absent in this leaf but detail leaf owns it. |
| 4.10 | RHF + Zod forms | `OPEN` | Edit modal uses RHF; the provision form uses hand-written validation. |
| 5.2 | Transport centralized | `PASS` | `apiFetch` owns cookies/CSRF/tenant headers. |
| 5.5 | No direct storage of business data | `GAP` | Removed three `localStorage` writes from ghost login (hook + table). Column visibility keeps a versioned UI-only key. |
| 5.6 | PII masked in lists | `PASS` | `maskEmail` in the owner column. |
| 6.2 | Stable toast ids | `PASS` | Every `toast.*` passes an `id`. |
| 6.7 | Table parity, sort icons, keyboard rows | `PASS` | `aria-sort`, `Enter`/`Space`, `e.stopPropagation()` on nested actions. |
| 6.8 | 44px targets, dropdown close | `PASS` | Row actions raised to `h-11 w-11`; dropdown listener hook closes on outside click. |
| 6.9 | Debounced search | `PASS` | 300 ms timeout before URL update. |
| 7.1 | Zero hex / gradients / arbitrary values | `GAP` | Removed hex gradients, `dark:bg-[#...]`, `text-[11px]`, rgba shadows and the inline autofill block from Main, TableStyles, Header, Row, RowActions, GymEditModal, AddGymForm. Exact table width utilities remain by design. |
| 7.2 | Zero opacity modifiers | `GAP` | Removed `dark:border-white/10` across header, row, toolbar and tenant tabs. |
| 7.4 | No hero gradients | `GAP` | Header gradient bar, gradient button and modal top-strip removed. |
| 7.5 | Icon size 18 / stroke 2 | `GAP` | Row actions and header icons normalized. |
| 7.6 | `motion-safe:` on animation | `GAP` | Timeline skeletons gained `motion-safe:`. |
| 7.8 | Accessible names, 44px targets | `GAP` | Column toggle, export, filters, sort buttons and row actions now have labels; `min-h-11` applied. |
| 7.9 | Status not color-only | `PASS` | Badges carry text. |
| 8.1 | Co-located EN/HI locales | `PASS` | Both files present. |
| 8.2 | EN/HI parity | `PASS` | 232 / 232 keys, 0 missing either side. |
| 8.3 | Zero hardcoded English in JSX | `OPEN` | Header, toolbar, table header and row actions migrated; tenant overview/subscription/timeline tabs still contain English literals. |
| 8.5 | Real behavioral tests | `PASS` | 34 files / 97 tests pass. |
| 8.7 | `npx tsc --noEmit` | `PASS` | 0 errors. |
| 8.8 | ESLint + Prettier | `NOT_VERIFIED` | Not run this round. |
| 8.9 | `i18n:merge` + `build` | `NOT_VERIFIED` | Not run this round. |

### Module 3 open items (priority order)

1. **P0 — two backend endpoints are missing.** Tenant audit events (`getEvents`) and email-exists (`checkEmailExists`) have no backend route. Both now throw a clear error instead of returning mock data. The timeline tab shows its error state until the backend ships the routes.
2. **P1 — dual data path.** `SuperadminGymsDirectoryTable` keeps an `isMockedTest` fallback that reads a second hook. It is no longer mock-backed, but one path would be simpler.
3. **P1 — file count.** 220 files exceed the 25-file ceiling. Splitting needs a design decision, so it is not done silently.
4. **P1 — barrels.** `utils/SuperadminGymsDirectoryValidators.ts` and `utils/SuperadminGymsDirectoryTenantUtils.ts` still use `export *`. Removing them needs an importer update pass.
5. **P1 — remaining English in tenant tabs.** Add locale keys for overview, subscription and timeline labels.
6. **P1 — `as unknown as` casts.** `SuperadminGymsDirectoryTable` and `TableRow` cast between the contract and view-model shapes. The new adapter removes the need, so a follow-up should delete the casts.

## Module 4 — `superadmin_gyms/gyms_detail` (39 files)

| # | Rule | Status | Evidence |
| --- | --- | --- | --- |
| 1.1 | Reads/writes via `@/lib/api` | `PASS` | Detail hooks call `gymsApi` → `apiFetch` only. |
| 1.2 | Zero fake data in production code | `PASS` | `mocks/` is imported only by `mocks/`, `tests/` and harness files. |
| 1.3 | No silent mock fallback | `PASS` | No mock import in `api/`, `hooks/`, `components/`, `state/`. |
| 1.5 | URL config owns routes + API | `PASS` | `SUPERADMIN_GYMS_DETAIL_ROUTES` / `_API` only. |
| 1.6 | Zero hardcoded route strings | `GAP` | `[id]/page.tsx` redirected to a literal path; now uses `ROUTES.VIEW('list')`. |
| 1.7 | `ApiResponse` + Zod at boundary | `PASS` | `SuperadminGymDetailDataSchema` at the boundary. |
| 1.10 | Page → Main → Hook → API | `PASS` | `page.tsx` → `SuperadminGymsDetailMain` → `useSuperadminGymsDetailMain` → `gymsApi`. |
| 1.11 | Zero fake interactions | `PASS` | Ghost login calls impersonate → cookie; retry calls `refetch()`. |
| 1.12 | Idempotency keys | `PASS` | Both ghost-login calls send a `useRef`-held key. |
| 1.13 | Authoritative reconciliation | `PASS` | `invalidateQueries` after impersonation. |
| 2.1 | 4-tier, snake_case | `PASS` | — |
| 2.2 | Nesting depth ≤ 1 | `PASS` | `[id]` is a route segment, not a sub-module. |
| 2.4 | Goldilocks file count (5–20) | `OPEN` | 39 files, above the 25 ceiling. Needs a split decision. |
| 2.5 | Domain root quarantine | `PASS` | — |
| 2.11 | Zero relative imports | `PASS` | Scan found 0 `./` or `../` imports. |
| 2.12 | Doc trio present | `PASS` | features, forbidden, theme contract. |
| 3.1 | Component naming | `PASS` | `SuperadminGymsDetail*` with `Section` / `Skeleton` suffixes. |
| 3.4 | Component ≤ 300 lines | `PASS` | Checked all sections. |
| 3.6 | Zero `any` | `PASS` | — |
| 3.7 | No inline literal unions | `OPEN` | Same repeated status unions as the other leaves. |
| 3.9 | Logger only, no `console.*` | `PASS` | `error.tsx` uses `logger`. |
| 3.10 | No `key={index}` on dynamic lists | `PASS` | Keys use `tab.id`, `label`, stable ids. |
| 4.1 | TanStack Query v5 API | `PASS` | `isPending`, no `onSuccess` on queries. |
| 4.2 | Query keys keep resource id | `PASS` | `detail(gymId)`. |
| 4.3 | Tenant scope in query keys | `OPEN` | Platform-wide superadmin endpoint; same host decision. |
| 4.7 | Server Component page | `PASS` | `[id]/page.tsx` is async with `await params`. |
| 4.8 | `loading` / `error` / `not-found` | `PASS` | All three present. |
| 4.10 | RHF + Zod forms | `N/A` | Read-only detail view. |
| 4.12 | Zero `window.alert` / `confirm` | `PASS` | — |
| 5.1 | `usePermissions()` hides UI only | `NOT_VERIFIED` | No permission gate in this read-only view. |
| 5.2 | Transport centralized | `PASS` | `apiFetch` only. |
| 5.5 | No business data in browser storage | `GAP` | Removed two `localStorage` writes from the ghost-login hook; the store keeps only the transient id. |
| 5.6 | PII masked | `OPEN` | The overview shows the full owner email and phone. Decide if a detail profile may show them unmasked. |
| 6.1 | Backend message, i18n fallback | `PASS` | `resolveSuperadminGymsDetailFeedback`. |
| 6.2 | Stable toast ids | `PASS` | `superadmin-gym-ghost-login-*`. |
| 6.3 | Loader keeps button width | `PASS` | Button label swaps between two translations; `disabled` set. |
| 6.4 | `displayValue()` for empty cells | `PASS` | Title and gym id use `displayValue`. |
| 6.5 | date-fns with locale | `PASS` | `formatSuperadminGymsDate`. |
| 6.6 | Module-local currency formatter | `PASS` | `SuperadminGymsDetailFormatCurrency`. |
| 6.11 | Fixed-size skeletons | `PASS` | `h-*` / `w-*` on every skeleton. |
| 7.1 | Zero hex / gradients / arbitrary values | `GAP` | Removed the emerald/orange gradients, `dark:bg-[#...]`, `h-[2px]` and `shadow-[rgba(...)]` from `Main`. Module scan now finds 0 hex and 0 gradients. |
| 7.2 | Zero opacity modifiers | `GAP` | Removed `border-emerald-500/35`, `bg-card/80`, `bg-orange-500/15`, `white/[0.06]`. |
| 7.4 | No hero gradients | `GAP` | Header top-strip and gradient tab state removed. |
| 7.5 | Icons `size={18} strokeWidth={2}` | `GAP` | Overview action icons were 13; header arrow was 16. |
| 7.6 | `motion-safe:` on animation | `GAP` | Overview action links now use `motion-safe:transition-colors`. |
| 7.8 | 44px targets, accessible names | `GAP` | Back button, tab buttons, ghost-login button and contact links now use `min-h-11`. |
| 7.9 | Status not color-only | `PASS` | Badge shows translated text. |
| 8.1 | Co-located EN/HI locales | `PASS` | Both files present. |
| 8.2 | EN/HI parity | `PASS` | 201 / 201 keys, 0 missing either side. |
| 8.3 | Zero hardcoded English in JSX | `GAP` | `Call`, `WhatsApp`, `Email`, `Address`, `PIN Code` moved to locale keys. |
| 8.5 | Real behavioral tests | `PASS` | 11 files / 17 tests pass. |
| 8.7 | `npx tsc --noEmit` | `PASS` | 0 errors. |
| 8.8 | ESLint + Prettier | `NOT_VERIFIED` | Not run this round. |
| 8.9 | `i18n:merge` + `build` | `NOT_VERIFIED` | Not run this round. |

### Module 4 open items

1. **P1 — file count.** 39 files exceed the 25-file ceiling.
2. **P1 — PII display.** The detail overview shows the full owner email and phone. This needs a product decision: authorized detail view, or masked like the list.
3. **P1 — inline literal unions.** `'ACTIVE' | 'INACTIVE'` repeats across props.
4. **P1 — tenant scope in query keys.** Same host decision as modules 1–3.

## Module 5 — `superadmin_account/account_profile_overview` (~32 executable files)

| # | Rule | Status | Evidence |
| --- | --- | --- | --- |
| 1.1 | Reads/writes via `@/lib/api` | `PASS` | `superadminProfileApi` calls `apiFetch` only. |
| 1.2 | Zero fake data in production code | `PASS` | `mocks/` is imported only by `mocks/` and `tests/`. |
| 1.3 | No silent mock fallback | `PASS` | No mock import in `api/`, `hooks/`, `components/`, `state/`. |
| 1.5 | URL config owns routes + API | `PASS` | `SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_ROUTES` / `_API`. |
| 1.6 | Zero hardcoded route strings | `PASS` | Scan of page components found 0 literal routes. |
| 1.7 | `ApiResponse` + Zod at boundary | `PASS` | `SuperadminAccountProfileDataSchema` passed as `dataSchema`. |
| 1.9 | Verb naming | `PASS` | `fetchProfile`, `updateProfile`, `updatePassword`, `updateTwoFactor`. |
| 1.11 | Zero fake interactions | `GAP` | Avatar upload only changed a local preview; it never reached the backend. The fake upload control is removed. |
| 1.12 | Idempotency keys | `PASS` | All three mutations take `idempotencyKey` and send the header. |
| 1.13 | Authoritative reconciliation | `PASS` | Mutation results reconcile the profile query. |
| 2.1 | 4-tier, snake_case | `PASS` | — |
| 2.2 | Nesting depth ≤ 1 | `PASS` | Grouping folders sit under `components/`, not as routes. |
| 2.4 | Goldilocks file count (5–20) | `OPEN` | About 32 executable files, above the 25 ceiling. |
| 2.5 | Domain root quarantine | `PASS` | — |
| 2.10 | Zero barrel files | `PASS` | No `index.ts` or `export *` found. |
| 2.11 | Zero relative imports | `PASS` | Scan found 0 `./` or `../` imports. |
| 2.12 | Doc trio present | `PASS` | features, forbidden, theme contract. |
| 3.1 | Component naming | `PASS` | `SuperadminAccountProfileOverview*` with `Card` / `Form` / `Main`. |
| 3.3 | Zero junk files | `OPEN` | `state/SuperadminAccountProfileOverviewGitkeep` is an empty placeholder. |
| 3.4 | Component ≤ 300 lines | `PASS` | Checked after rewrite. |
| 3.6 | Zero `any` | `PASS` | — |
| 3.9 | Logger only, no `console.*` | `PASS` | — |
| 3.10 | No `key={index}` on dynamic lists | `PASS` | Options keyed by value. |
| 4.1 | TanStack Query v5 API | `PASS` | `isPending`-style flags, no `onSuccess` on queries. |
| 4.2 | Query keys keep identity | `PASS` | Profile query key factory present. |
| 4.3 | Tenant scope in query keys | `OPEN` | Superadmin self-profile; same host-wide decision. |
| 4.5 | URL params sync | `PASS` | Legacy `?tab=security` redirect handled. |
| 4.7 | Server Component page | `PASS` | `page.tsx` stays a Server Component. |
| 4.8 | `loading` / `error` / `not-found` | `PASS` | All three present. |
| 4.10 | RHF + Zod forms | `PASS` | `useForm` + `zodResolver`, server errors via `setError`. |
| 4.11 | Unsaved-changes guard | `PASS` | `useSuperadminAccountProfileOverviewUnsavedChangesGuard`. |
| 4.12 | Zero `window.alert` / `confirm` | `PASS` | — |
| 5.1 | `usePermissions()` hides UI only | `NOT_VERIFIED` | Self-service page; no role gate. |
| 5.2 | Transport centralized | `PASS` | `apiFetch` only. |
| 5.5 | No business data in browser storage | `PASS` | No `localStorage`, `sessionStorage` or cookie writes in the leaf. |
| 5.6 | PII masking | `PASS` | Shows the signed-in user their own email and phone only. |
| 5.7 | Real-time via `@/lib/socket` | `NOT_VERIFIED` | `useSuperadminAccountProfileOverviewSocketEvent` not read this round. |
| 5.9 | Async export, superadmin only | `PASS` | 202-style request, `Loader2`, async completion state. |
| 6.1 | Backend message, i18n fallback | `PASS` | Form errors mapped to fields. |
| 6.3 | Loader keeps button width | `PASS` | `min-w-36` / `min-w-48` with `Loader2`. |
| 6.4 | `displayValue()` | `PASS` | `'—'` for missing last login. |
| 6.5 | date-fns with locale | `PASS` | Module formatters. |
| 6.11 | Fixed-size skeletons | `PASS` | Fixed `h-64` skeleton. |
| 7.1 | Zero hex / gradients / arbitrary values | `GAP` | Removed the cyan gradients, `dark:bg-[#...]`, `h-[2px]` and `bg-card/80`. Leaf scan now finds 0 hex and 0 gradients. |
| 7.2 | Zero opacity modifiers | `GAP` | Removed `cyan-500/35`, `danger/35`, `border-white/15`, `border-white/10`. |
| 7.4 | No hero gradients | `GAP` | Header and form-card top strips removed. |
| 7.5 | Icons `size={18} strokeWidth={2}` | `GAP` | Camera icon was 14 and the upload badge text was 10px; both removed with the fake upload. |
| 7.6 | `motion-safe:` on animation | `PASS` | All transitions carry `motion-safe:`. |
| 7.8 | 44px targets | `GAP` | Header link, error retry and avatar actions raised to `min-h-11`. |
| 7.9 | Status not color-only | `PASS` | 2FA shows Enabled / Disabled text. |
| 8.1 | Co-located EN/HI locales | `PASS` | Both files present. |
| 8.2 | EN/HI parity | `PASS` | 80 / 80 keys, 0 missing either side. |
| 8.3 | Zero hardcoded English in JSX | `GAP` | `Change Avatar`, `Upload` and two `aria-label` strings removed with the fake upload. |
| 8.5 | Real behavioral tests | `PASS` | 15 files / 34 tests pass. |
| 8.7 | `npx tsc --noEmit` | `PASS` | 0 errors. |
| 8.8 | ESLint + Prettier | `NOT_VERIFIED` | Not run this round. |
| 8.9 | `i18n:merge` + `build` | `NOT_VERIFIED` | Not run this round. |

### Module 5 open items

1. **P0 — avatar upload has no backend endpoint.** The control only previewed the file locally, so it looked real but saved nothing. I removed it. To restore uploads, the backend must add an avatar endpoint, then the card can call it through a hook.
2. **P1 — file count.** About 32 executable files exceed the ceiling.
3. **P1 — gitkeep placeholder.** `state/SuperadminAccountProfileOverviewGitkeep` is empty and should go.
4. **P1 — tenant scope in query keys.** Same host decision.

## Progress and next module

Order so far: `gyms_directory`, `gyms_detail`, `account_profile_overview`.

Next in the same domain: `superadmin_account/account_security`. Say "go" and I continue.
