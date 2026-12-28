# Feature Specification: superadmin_affiliates_payout_history

## 1. Identity & Ownership
- **Role:** `frontend_superadmin`
- **Domain:** `superadmin_affiliates`
- **Sub-Module:** `affiliates_payout_history` (`superadmin_affiliates_payout_history`)
- **Primary Route:** `/frontend_superadmin/superadmin_affiliates/affiliates_payout_history`
- **Primary Entry Component:** `SuperadminAffiliatesPayoutHistoryMain`
- **Status:** Enterprise Audit Repaired (Gates 1–8 Compliant)

## 2. Purpose & Business Scope
Provides Superadmins a live audit ledger of settled and pending affiliate commission payouts:
1. Searchable (`300ms` debounced via `?search=`), status-filtered (`ALL` / `COMPLETED` / `PENDING`), and paginated payout history table (`10`/`25`/`50`/`100` rows per page synced with URL params).
2. Preserves deep-linked `?search=` filters coming from sibling `affiliates_management` row actions.

## 3. Navigation & Cross-Submodule Links
- Links back to sibling `affiliates_management` strictly via `SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES.AFFILIATES_MANAGEMENT` (`/frontend_superadmin/superadmin_affiliates/affiliates_management`) with optional `?search=<affiliateName>` query parameter.
- Zero cross-submodule imports.

## 4. Strict 1:1 API Ownership (`config/superadmin_affiliates_payout_history.url_config.ts`)
Exports strictly `SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES` and `SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API` (`as const`):
- `GET /api/v1/superadmin/affiliates/payout-history` (`PAYOUT_HISTORY`) — Fetch filtered, paginated payout ledger validated with `SuperadminAffiliatesPayoutHistoryDataSchema`.
- Sibling `/api/v1/superadmin/affiliates*` CRUD/mutation endpoints are excluded per Rule 11.

## 5. Server State, Query Keys & Cache Reconciliation
- `SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS` in `api/superadmin_affiliates_payout_history.query_keys.ts` (`all`, `scoped(scope?)`, `lists`, `list(queryParams)`, `scopedList(scope?, queryParams)`).
- Uses TanStack Query v5 (`isPending`) with `usePermissions().user` `{ tenantId, userId }` scope and scope-safe `placeholderData` guard (no stale cross-tenant/cross-user row flash).
- Throws sanitized `Error` via `sanitizeSuperadminAffiliatesPayoutHistoryMessage` on `!response.success` (masking 5xx/SQL internals); never returns mock fixtures in production.

## 6. Mutation Idempotency & Error Handling Lifecycle
- Read-only ledger sub-module (mutations reside strictly in `affiliates_management`).

## 7. Forms, Validation & Guards
- Filter controls validate untrusted URL query parameters through `normalizePayoutHistoryUrlState()` before issuing API calls.

## 8. Security & Server-Side RBAC Enforcement
- Host Superadmin shell enforces authenticated `SUPERADMIN` navigation; backend `/api/v1/superadmin/affiliates/payout-history` validates HTTP-only session cookie and Superadmin RBAC claims server-side.

## 9. PII & Data Classification Table
| Field | Source | Classification | Storage / Masking Policy |
|---|---|---|---|
| `id`, `referenceId` | `/superadmin/affiliates/payout-history` | Audit Identifier | Displayed with `displayValue()`; reference ID copyable for reconciliation; never stored in `localStorage`. |
| `affiliateId`, `affiliateName` | `/superadmin/affiliates/payout-history` | Partner Reference | Displayed in table rows; never emitted to error telemetry logs. |
| `amount`, `currency`, `method`, `status`, `paidAt` | `/superadmin/affiliates/payout-history` | Financial Audit | Formatted via `SuperadminAffiliatesFormatCurrency()` and locale `date-fns` `formatDate()`; negative amounts styled `text-danger-text`. |

## 10. File & Folder Structure
- `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- `config/superadmin_affiliates_payout_history.url_config.ts`, `contracts/host-stubs.d.ts`
- `api/`, `constants/`, `types/`, `schemas/`, `utils/`, `hooks/`, `components/`, `locales/`, `mocks/`, `tests/`

## 11. Next.js Route Boundaries
- Server `page.tsx` exports `Metadata` and wraps `SuperadminAffiliatesPayoutHistoryMain` in `Suspense`.
- `loading.tsx` renders `SuperadminAffiliatesPayoutHistoryPageSuspenseSkeleton`.
- `error.tsx` logs non-PII error metadata via `@/lib/logger` and provides recoverable Retry.
- `not-found.tsx` links to `SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES.MAIN`.
- `SuperadminAffiliatesPayoutHistorySectionErrorBoundary.tsx` isolates table render failures.

## 12. Visual Design System & Token Compliance
- Canonical semantic tokens only (`bg-card`, `bg-floating`, `bg-input`, `border-border`, `border-border-input`, `focus:border-border-focus`, `text-text-primary`, `text-text-secondary`, `text-primary-text`, `bg-success-bg text-success-text`, `bg-warning-bg text-warning-text`, `bg-danger-bg text-danger-text`, `ring-focus-ring`). Zero hardcoded hex colors, zero opacity modifiers, zero arbitrary brackets.

## 13. Motion & Reduced-Motion Compliance
- Transitions and animations guarded by `motion-safe:` (`motion-safe:duration-base`, `motion-safe:animate-spin`, `motion-safe:animate-pulse`).

## 14. Responsive Layout & Breakpoints
- Verified for 320px–1920px: filter bar wraps cleanly (`flex-col sm:flex-row flex-wrap`), `<768px` table renders semantic vertical card stack labeled by column header translations, controls maintain `min-h-11` (`44px`).

## 15. Accessibility (WCAG 2.2 AA)
- Table `th` cells use `scope="col"`, empty/loading/error rows preserve `colSpan === 6`, status pills pair semantic icons (`CheckCircle2`/`Clock`) with localized text, icon actions meet `44x44px`.

## 16. Localization (i18n)
- Co-located `affiliates_payout_history_en.json` and `affiliates_payout_history_hi.json` (`192/192` parity) verified collision-free via `npm run i18n:merge`. Zero hardcoded UI strings.
- **Known shared-namespace note:** Both `affiliates_management` (B14) and `affiliates_payout_history` (B15) currently share root namespace `superadmin_affiliates`. Splitting into dedicated per-submodule namespaces requires updating both siblings together in a separate authorized pass.

## 17. Logging & Telemetry Privacy
- Non-PII error metadata logged only via `@/lib/logger` in `error.tsx`.

## 18. Data Tables, Empty States & 5-Gate Split Assessment
- Dedicated `SuperadminAffiliatesPayoutHistoryEmptyState.tsx`, server pagination with `Pagination` primitive, `aria-live="polite"` summary, and page-size selector (`10`, `25`, `50`, `100`).
- **5-Gate Qualification (2026-12-19):** Total files = `38`, counted executable business files = `18` (within 5–20 Goldilocks target).
  - (a) Independent navigation URL: Yes (`/frontend_superadmin/superadmin_affiliates/affiliates_payout_history`).
  - (b) Independent state & lifecycle: Yes (read-only payout history ledger).
  - (c) Counted business files: `18` (`5–20` target).
  - (d) Independently testable: Yes (4 Vitest test files + isolated MSW dev harness).
  - (e) Backend entity lifecycle & 1:1 API: Yes (`GET /superadmin/affiliates/payout-history` only).
- **Split Decision:** **NO SPLIT**.

## 19. Dependencies & Host Compatibility
- Approved libs only; external host signatures isolated in `contracts/host-stubs.d.ts`.

## 20. Verification, Run & Test Harness
- Vitest + RTL: `npx vitest run src/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history`
- Development harness: `tests/harness/SuperadminAffiliatesPayoutHistoryDevelopmentHarness.tsx`
- Playwright E2E: `playwright_E2E/frontend_superadmin_e2e/superadmin_affiliates/superadmin_affiliates_payout_history_e2e.spec.ts`

## 21. Portability & Host Decoupling
- Strict `@/` imports, zero barrels, zero relative imports.

## 22. Known Constraints & Audit Sign-Off
- **Backend Parity Note (2026-12-23):** Live endpoint `GET /api/v1/superadmin/affiliates/payout-history` backed by `MASTER_DB.platform_affiliate_payouts` (`amount_minor BIGINT`, `method` enum `'BANK_TRANSFER' | 'PAYPAL'`). `normalizePayoutHistoryUrlState()` clamps `limit` to `100` matching backend DTO validation. DB `'PAID'` maps to `'COMPLETED'`; `'PROCESSING'`/`'FAILED'` currently project to `'PENDING'` pending future UI badge decision.
- Requires live backend `GET /api/v1/superadmin/affiliates/payout-history` returning `ApiResponse<AffiliatePayoutRecord[]>`.
