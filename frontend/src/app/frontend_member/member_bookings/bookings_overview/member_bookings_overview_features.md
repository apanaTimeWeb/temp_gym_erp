---
submodule: bookings_overview
role: member
domain: member_bookings
api_base: /api/v1/member
status: repaired_unit_8
version: 1.0.0
---
# `member_bookings_overview` — Feature Spec (22 Sections)
1. **Purpose:** Displays assigned workout plans, diet plans, PT assignments, and coaching sessions.
2. **Backend Pair:** `GET /api/v1/member/bookings` (BE Unit 2).
3. **Route:** `/frontend_member/member_bookings/bookings_overview`.
4. **Transport:** `@/lib/api` `apiFetch<T>` with Zod v4 `dataSchema`.
5. **State:** TanStack Query v5 (`enabled: session.resolved`) scoped by tenant/branch/user.
6. **Idempotency:** Safe read-only GET.
7. **Contract Parity:** Preserves `calories_target` & `start_date` matching BE Unit 2 mapper.
8. **Bug Fixed:** Previously unrendered `sessions[]` list now renders alongside `ptAssignments[]`.
9. **Display:** `displayValue()` preserves `0`/`false`.
10. **Boundaries:** SC `page.tsx` + `loading.tsx` + `error.tsx` + `not-found.tsx`.
11. **i18n:** `MEMBER_BOOKINGS_OVERVIEW` EN/HI registered cleanly.
12. **Theme:** Semantic tokens only; `motion-safe:`.
13. **Responsive:** `grid-cols-1 lg:grid-cols-2`, `min-h-11` Retry button.
14. **A11y:** `role="alert"`, `aria-busy`, semantic headings.
15. **Security:** Zero browser storage, zero raw `fetch()`, zero raw `err.message`.
16. **Architecture:** `page.tsx` → `Main` → `useMemberBookingsQueries` → `api.ts`.
17. **Line Ceilings:** All files strictly under Rule 15 ceilings.
18. **Isolation:** Zero sibling imports; `@/` imports only.
19. **Stubs:** `contracts/host-stubs.d.ts` (2/7 slots).
20. **Tests:** Vitest + RTL verifying EN/HI parity, sessions & plans rendering, safe error state.
21. **Portability:** Self-contained leaf module.
22. **Verification:** `typecheck`, `eslint`, `i18n:merge`, `vitest`, hygiene scan.
