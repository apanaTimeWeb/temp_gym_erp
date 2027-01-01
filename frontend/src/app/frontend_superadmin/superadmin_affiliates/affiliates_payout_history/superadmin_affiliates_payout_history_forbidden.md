# Forbidden Patterns & Architecture Boundaries: superadmin_affiliates_payout_history

1. **Cross-Submodule HTTP Coupling (Rule 11 P0):**
   - Never add `/api/v1/superadmin/affiliates`, `/api/v1/superadmin/affiliates/:id`, `/status`, or `/pay` endpoints to `SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_API`.
2. **Production Mock Leakage (Gate 1):**
   - Never fall back to `MOCK_SUPERADMIN_AFFILIATE_PAYOUT_HISTORY` when `fetchPayoutHistory` fails.
3. **Cross-Module Imports & Relative Paths (Gate 2):**
   - Never import components/hooks/types from `affiliates_management`; cross-link strictly via `SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES.AFFILIATES_MANAGEMENT`.
   - Zero `../`, `./`, or `index.ts` barrel re-exports.
4. **Styling & Accessibility Violations (Gate 7):**
   - Zero hardcoded hex (`#...`), `rgb(...)`, `bg-slate-*`, `dark:border-white/*`, `h-[2px]`, `text-[11px]`, or animations without `motion-safe:`.
   - Never render raw `new Date()` in JSX; always format via `formatDate(value, locale)`.
