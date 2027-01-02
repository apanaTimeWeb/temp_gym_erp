---
submodule: membership_overview
role: member
domain: member_membership
api_base: /api/v1/member
status: repaired_unit_6
version: 1.0.0
---
# `member_membership_overview` — Feature Spec (22 Sections)
1. **Purpose:** Read-only subscription history table for the authenticated member.
2. **Backend Pair:** `GET /api/v1/member/membership` (BE Unit 2).
3. **Route:** `/frontend_member/member_membership/membership_overview`.
4. **Transport:** `@/lib/api` `apiFetch<T>` with Zod v4 `dataSchema`.
5. **State:** TanStack Query v5 (`enabled: session.resolved`) scoped by tenant/branch/user.
6. **Idempotency:** Safe read-only GET.
7. **Money:** Single-conversion `memberMembershipFormatCurrency(minor, currency, locale)`.
8. **Display:** `displayValue()` preserves `0`/`false`.
9. **Table:** Semantic `table/thead/tbody/th scope="col"/td`, `colSpan={7}` match.
10. **Boundaries:** SC `page.tsx` + `loading.tsx` + `error.tsx` + `not-found.tsx`.
11. **i18n:** `MEMBER_MEMBERSHIP_OVERVIEW` EN/HI registered cleanly.
12. **Theme:** Semantic tokens only; `motion-safe:` animations.
13. **Responsive:** `overflow-x-auto` scoped horizontal scroll container.
14. **A11y:** `scope="col"`, `role="alert"`, `min-h-11` Retry button.
15. **Security:** Zero browser storage, zero raw `fetch()`, zero raw `err.message`.
16. **Architecture:** `page.tsx` → `Main` → `useMemberMembershipQueries` → `api.ts`.
17. **Line Ceilings:** All files strictly under Rule 15 ceilings.
18. **Isolation:** Zero sibling imports; `@/` absolute imports only.
19. **Stubs:** `contracts/host-stubs.d.ts` (2/7 infra slots).
20. **Tests:** Vitest + RTL covering EN/HI parity, anti-100× currency, populated & empty & error states.
21. **Portability:** Self-contained leaf module.
22. **Verification:** `typecheck`, `eslint`, `i18n:merge`, `vitest`, hygiene scan.
