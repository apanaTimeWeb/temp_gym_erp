# Forbidden Patterns & Architecture Boundaries: superadmin_affiliates_management

1. **Cross-Submodule HTTP Coupling (Rule 11 P0):**
   - Never add `/api/v1/superadmin/affiliates/payout-history` or any sibling submodule endpoint to `SUPERADMIN_AFFILIATES_MANAGEMENT_API`.
2. **Production Mock Leakage (Gate 1):**
   - Never import `mocks/` inside runtime components/hooks/API files or return fake affiliates on API errors.
3. **Cross-Module Business Imports & Relative Paths (Gate 2):**
   - Never import from `affiliates_payout_history` or any other submodule; use `SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES.PAYOUT_HISTORY` for navigation only.
   - Never use `../`, `./`, or barrel `index.ts` files.
4. **Security & Financial Confirmation Violations (Gates 4 & 5):**
   - Never perform `payAffiliateCommission`, `deleteAffiliate`, or `updateAffiliateStatus` without `useConfirm()`.
   - Never store `bankDetails` / `payoutDetails` or `email` in `localStorage` or log them via `console.*`.
   - Never render unmasked `email` addresses in directory table rows.
5. **Styling & Motion Violations (Gate 7):**
   - Zero hardcoded hex (`#...`), `rgb(...)`, inline `style={{}}`, opacity modifiers (`/10`, `/35`), arbitrary bracket values (`h-[2px]`, `text-[11px]`, `min-w-[200px]`), or unprefixed transitions/animations (`motion-safe:` mandatory).
   - Never apply `text-primary` (orange accent) or `text-secondary` (removed raw color class) to input text or subtitles — always use `text-text-primary`, `text-text-secondary`, `border-border-input`, and `ring-focus-ring`.
