# Feature Specification: superadmin_affiliates_management

## 1. Identity & Ownership
- **Role:** `frontend_superadmin`
- **Domain:** `superadmin_affiliates`
- **Sub-Module:** `affiliates_management` (`superadmin_affiliates_management`)
- **Primary Route:** `/frontend_superadmin/superadmin_affiliates/affiliates_management`
- **Primary Entry Component:** `SuperadminAffiliatesManagementMain`
- **Status:** Enterprise Audit Repaired (Gates 1–8 Compliant)

## 2. Purpose & Business Scope
Manages platform partner and reseller affiliates:
1. Searchable (`300ms` debounced), status-filtered (`ALL` / `ACTIVE` / `INACTIVE`), date-range-filtered, and server-paginated affiliate directory (`10`/`25`/`50`/`100` rows per page synced to URL search params).
2. Create and edit affiliate partner profiles with referral code validation, commission rate bounds (`0–100%`), and optional payout details.
3. Status activation/suspension (`useConfirm()` guarded), deletion (`useConfirm()` danger modal), and pending commission payout trigger (`useConfirm()` financial confirmation).

## 3. Navigation & Cross-Submodule Links
- Links to sibling `affiliates_payout_history` strictly via `SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES.PAYOUT_HISTORY` (`/frontend_superadmin/superadmin_affiliates/affiliates_payout_history`) with `?search=` query parameter or legacy `?tab=PAYOUTS` redirect.
- Zero cross-submodule TypeScript imports.

## 4. Strict 1:1 API Ownership (`config/superadmin_affiliates_management.url_config.ts`)
Exports strictly `SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES` and `SUPERADMIN_AFFILIATES_MANAGEMENT_API` (`as const`):
- `GET /api/v1/superadmin/affiliates` (`LIST`) — Paginated affiliate list validated with `SuperadminAffiliatesListDataSchema` (`limit` clamped `<= 100` per backend `@Max(100)`).
- `POST /api/v1/superadmin/affiliates` (`CREATE`) — Create affiliate with `Idempotency-Key`.
- `PATCH /api/v1/superadmin/affiliates/:id` (`DETAIL`) — Update affiliate with `Idempotency-Key`.
- `PATCH /api/v1/superadmin/affiliates/:id/status` (`STATUS`) — Toggle `ACTIVE`/`INACTIVE` with `Idempotency-Key`.
- `DELETE /api/v1/superadmin/affiliates/:id` (`DELETE`) — Delete affiliate with `Idempotency-Key`.
- `POST /api/v1/superadmin/affiliates/:id/pay` (`PAY_COMMISSION`) — Pay pending commission with `Idempotency-Key`.
- Sibling `/api/v1/superadmin/affiliates/payout-history` endpoint is excluded per Rule 11.

## 5. Server State, Query Keys & Cache Reconciliation
- `SUPERADMIN_AFFILIATES_QUERY_KEYS` in `api/superadmin_affiliates_management.query_keys.ts` (`all`, `scoped(scope?)`, `lists`, `list(queryParams)`, `scopedList(scope?, queryParams)`).
- Uses TanStack Query v5 (`isPending` / `status === 'pending'`) with `usePermissions().user` `{ tenantId, userId }` scope and scope-safe `placeholderData` guard (no stale cross-tenant/cross-user row flash).
- Mutations invalidate `SUPERADMIN_AFFILIATES_QUERY_KEYS.scoped(scope)` on success with zero retained speculative writes on financial/destructive operations.

## 6. Mutation Idempotency & Error Handling Lifecycle
- `useSuperadminAffiliatesManagementMutations` generates UUIDv4 idempotency keys per intent (`create`, `update:id`, `status:id`, `delete:id`, `pay:id`), reusing on identical retries and clearing on success. Guards all 5 actions with `if (isMutating) return null;` and fail-closed `try/catch` around `confirm()`.
- `useSuperadminAffiliatesManagementMutation` applies layered error feedback via `sanitizeSuperadminAffiliatesMessage`: masks 5xx and SQL/stack patterns, surfaces safe 4xx domain `res.message`, falls back to localized `state.success` when `response.message` is empty, and shows `errors.network` / `errors.unexpected` for transport/runtime errors.

## 7. Forms, Validation & Guards
- `SuperadminAffiliatesManagementAffiliateModal` binds RHF v7 + `zodResolver(AffiliateSchema)`.
- Validation runs on submit with first-invalid focus + `scrollIntoView`; Submit stays clickable during invalid states and disables (`Loader2` spinner + `min-w-36`) only while submitting/mutating.
- `useSuperadminAffiliatesManagementUnsavedChangesGuard` intercepts dirty form closes and route navigation; `useSuperadminAffiliatesManagementDialogA11y` manages focus trap, `Esc` dismissal, scroll lock, and trigger focus restoration.

## 8. Security & Server-Side RBAC Enforcement
- Host Superadmin middleware gates UI access; backend `/api/v1/superadmin/affiliates*` endpoints enforce `SUPERADMIN` role authorization, CSRF validation, HTTP-only cookies, uniqueness checks on `referralCode`, and idempotency deduplication.

## 9. PII & Data Classification Table
| Field | Source | Classification | Storage / Masking Policy |
|---|---|---|---|
| `id`, `name`, `referralCode`, `status` | `/superadmin/affiliates` | Partner Identity | Kept in TanStack Query memory; `referralCode` shareable via explicit copy control. |
| `email`, `phone` | `/superadmin/affiliates` | PII | `email` masked in directory rows via `superadminAffiliatesMaskEmail()`; zero analytics/log emission. |
| `commissionEarned`, `pendingPayout` | `/superadmin/affiliates` | Financial | Formatted in smallest currency unit via `SuperadminAffiliatesFormatCurrency()`; confirmation dialog required before payout. |
| `bankDetails` / `payoutDetails` | Form / API | Payment Metadata | Submitted only on create/edit; never stored in `localStorage` or copied in list views. |

## 10. File & Folder Structure
- `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- `config/superadmin_affiliates_management.url_config.ts`
- `contracts/host-stubs.d.ts`
- `api/`, `constants/`, `types/`, `schemas/`, `utils/`, `hooks/`, `components/`, `locales/`, `mocks/`, `tests/`

## 11. Next.js Route Boundaries
- Server `page.tsx` exports `Metadata` and wraps `SuperadminAffiliatesManagementMain` in `Suspense`.
- `loading.tsx` delegates to `SuperadminAffiliatesManagementPageSuspenseSkeleton`.
- `error.tsx` and inline `SuperadminAffiliatesManagementErrorBoundary` render non-technical recoverable retry surfaces.
- `not-found.tsx` links cleanly to `SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES.MAIN`.

## 12. Visual Design System & Token Compliance
- Preserves the app's Electric Orange (`#FF5A1F`) + Deep Obsidian dark palette using canonical tokens (`bg-card`, `bg-input`, `bg-floating`, `bg-primary text-on-primary`, `bg-danger-bg text-danger-text`, `bg-success-bg text-success-text`, `bg-info-bg text-info-text`, `border-border`, `border-border-input`, `border-border-focus`, `ring-focus-ring`, `text-page-title`, `text-section-title`, `text-kpi`).
- Zero hardcoded hex colors, zero inline `style={{}}`, zero opacity modifiers, zero arbitrary CSS variable brackets.

## 13. Motion & Reduced-Motion Compliance
- Transitions and animations strictly prefixed with `motion-safe:` (`motion-safe:duration-base`, `motion-safe:animate-pulse`, `motion-safe:animate-spin`, `motion-safe:active:scale-95`).

## 14. Responsive Layout & Breakpoints
- Header and filter bars wrap (`flex-col sm:flex-row flex-wrap`, `min-w-0`); `<768px` table switches to accessible vertical card-stack (`MOBILE_CARD_TABLE_CLASSES`) labeled via column translation keys.
- Verified touch targets `>= 44px` (`min-h-11`, `min-w-11`).

## 15. Accessibility (WCAG 2.2 AA)
- Table `th` cells use `scope="col"`, empty state uses `colSpan === 7 === th` count, rows support keyboard `Enter`/`Space` with nested action `stopPropagation()`, badges pair semantic icons with text labels, and modal dialogs trap focus at `z-30`.

## 16. Localization (i18n)
- Co-located `superadmin_affiliates_management_en.json` and Devanagari `superadmin_affiliates_management_hi.json` under namespace `superadmin_affiliates`, verified collision-free via `npm run i18n:merge`.
- Zero hardcoded English strings in JSX, `aria-label`, or `title` attributes.

## 17. Logging & Telemetry Privacy
- Only `error.tsx` emits non-PII metadata (`{ name, digest }`) to `@/lib/logger`; zero `console.*` calls in production code.

## 18. Data Tables, Empty States & 5-Gate Split Assessment
- Server-side search/filter/pagination with `SuperadminAffiliatesManagementEmptyState`, `Pagination` primitive, `aria-live="polite"` pagination summary, and rows-per-page selector (`10`, `25`, `50`, `100`).
- **5-Gate Qualification (2026-12-19):** Total files = `75`, counted executable business files = `38` (excludes route stubs, docs, config, contracts, locales, mocks, tests).
  - (a) Independent navigation URL: Yes (`/frontend_superadmin/superadmin_affiliates/affiliates_management`).
  - (b) Independent state & lifecycle: Yes (single `affiliates` CRUD + status + pay-commission lifecycle).
  - (c) Counted business files: `38` (`>25` heuristic — reviewed below).
  - (d) Independently testable: Yes (22 Vitest test files + isolated MSW harness).
  - (e) Backend entity lifecycle & 1:1 API: Yes (`/superadmin/affiliates*` only; payout history already split to sibling `affiliates_payout_history`).
- **Split Decision:** **NO SPLIT** — all actions belong to one cohesive `affiliates` entity lifecycle; payout history is already separated in `affiliates_payout_history`.

## 19. Dependencies & Host Compatibility
- Approved libs only (`next`, `react`, `@tanstack/react-query`, `react-hook-form`, `zod`, `next-intl`, `lucide-react`, `@/lib/toast` (`sonner` wrapper), `date-fns`, `http-status-codes`); **7/7** host stubs scoped within `contracts/host-stubs.d.ts`.

## 20. Verification, Run & Test Harness
- Vitest + RTL: `npx vitest run src/app/frontend_superadmin/superadmin_affiliates/affiliates_management`
- Development harness: `tests/harness/SuperadminAffiliatesManagementDevelopmentHarness.tsx` using MSW scenarios via `@/lib/api`.
- Playwright E2E: `playwright_E2E/frontend_superadmin_e2e/superadmin_affiliates/superadmin_affiliates_e2e.spec.ts` covering route rendering and `320px`/`1280px` zero horizontal overflow.

## 21. Portability & Host Decoupling
- Strict `@/` imports, zero barrels (`index.ts`), zero relative paths, self-contained formatters and error mappers.

## 22. Known Constraints & Audit Sign-Off
- **Edit Payout Contract Note (2026-12-23):** Backend returns masked `bankDetails` (`****XXXX`); `openEditModal` leaves `payoutDetails` blank so saving Edit without changing payout destination never overwrites encrypted ciphertext. Backend also ignores `""` and `****`-prefixed `payoutDetails` on `PATCH /:id`.
- Mixed-currency guard: `useSuperadminAffiliatesManagementPage` returns `Number.NaN` (`—` in `StatsBar`) if page rows span multiple currencies instead of summing incompatible minor units.
- Requires live backend `/api/v1/superadmin/affiliates*` returning canonical `ApiResponse<T>` envelopes. Zero production mock fallbacks.
