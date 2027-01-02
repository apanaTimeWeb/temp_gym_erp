---
submodule: payments_history
role: member
domain: member_payments
api_base: /api/v1/member
status: repaired_unit_9
version: 1.0.0
---
# `member_payments_history` — Feature Spec (22 Sections)
1. **Purpose:** Read-only payment history & receipt table for authenticated member.
2. **Backend Pair:** `GET /api/v1/member/payments` (BE Unit 2).
3. **Route:** `/frontend_member/member_payments/payments_history`.
4. **Transport:** `@/lib/api` `apiFetch<T>` with Zod v4 `dataSchema`.
5. **State:** TanStack Query v5 (`enabled: session.resolved`) scoped by tenant/branch/user.
6. **Idempotency:** Safe read-only GET.
7. **Money:** Single-conversion `memberPaymentsFormatCurrency(minor, currency, locale)` (0/2/3 decimals).
8. **Dates:** Locale-aware `memberPaymentsFormatDate(iso, locale)`.
9. **Badges:** Status-aware semantic badges (`PAID` → success, `REFUNDED`/`FAILED` → danger, others → warning).
10. **Boundaries:** SC `page.tsx` + `loading.tsx` + `error.tsx` + `not-found.tsx`.
11. **i18n:** `MEMBER_PAYMENTS_HISTORY` EN/HI registered cleanly.
12. **Theme:** Semantic tokens only; `motion-safe:`.
13. **Responsive:** `overflow-x-auto` & `min-h-11` Retry button.
14. **A11y:** `scope="col"`, `role="alert"`, `colSpan={5}` exact match.
15. **Security:** Zero browser storage, zero raw `fetch()`, zero raw `err.message`.
16. **Architecture:** `page.tsx` → `Main` → `useMemberPaymentsQueries` → `api.ts`.
17. **Line Ceilings:** All files strictly under Rule 15 ceilings.
18. **Isolation:** Zero sibling imports; `@/` imports only.
19. **Stubs:** `contracts/host-stubs.d.ts` (2/7 slots).
20. **Tests:** Vitest + RTL covering EN/HI parity, anti-100× currency, status badges, and safe error state.
21. **Portability:** Self-contained leaf module.
22. **Verification:** `typecheck`, `eslint`, `i18n:merge`, `vitest`, hygiene scan.
