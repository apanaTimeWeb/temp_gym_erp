---
submodule: dashboard_overview
role: member
domain: member_dashboard
api_base: /api/v1/member
status: repaired_unit_5
version: 1.0.0
---

# `member_dashboard_overview` — Feature Spec (22 Sections)
1. **Purpose:** Member self-service dashboard KPIs & daily QR check-in.
2. **Backend Pair:** `GET /api/v1/member/dashboard`, `POST /api/v1/member/attendance/qr-checkin` (BE Unit 2).
3. **Route:** `/frontend_member/member_dashboard/dashboard_overview`.
4. **Transport:** `@/lib/api` `apiFetch<T>` with Zod v4 `dataSchema`.
5. **State:** TanStack Query v5 (`useQuery` + `useMutation`) scoped by `tenantId`, `branchId`, `userId`.
6. **Idempotency:** UUIDv4 `Idempotency-Key` reused on retry, cleared on success.
7. **Money:** Single-conversion `memberDashboardFormatCurrency(minor, currency, locale)`.
8. **Display:** `displayValue()` preserves `0` (e.g. `0` visits).
9. **Feedback:** Distinct success (`border-success`) vs error (`border-danger`, `role="alert"`) check-in banners.
10. **Boundaries:** `page.tsx` SC + `loading.tsx` + `error.tsx` + `not-found.tsx`.
11. **i18n:** `MEMBER_DASHBOARD_OVERVIEW` in EN & HI registered in `messages.ts` / `messages-hi.ts`.
12. **Theme:** Semantic tokens only; `motion-safe:` transitions.
13. **Responsive:** 1/2/4-col KPI grid, `min-h-11` (`44px`) touch targets.
14. **A11y:** `role="alert"` / `status`, `aria-busy`, `aria-hidden` icons.
15. **Security:** Zero `localStorage`/`sessionStorage`, zero raw `fetch()`, zero raw `err.message`.
16. **Architecture:** `page.tsx` → `Main` → `useMemberDashboardQueries` → `api.ts`.
17. **Line Ceilings:** All files strictly under Rule 15 ceilings.
18. **Isolation:** Zero sibling imports; `@/` imports only.
19. **Stubs:** `contracts/host-stubs.d.ts` (2/7 infra slots).
20. **Tests:** Vitest + RTL covering EN/HI parity, anti-100× currency (`300000 -> 3,000`), `0` visits preserved, error banner styling on check-in failure.
21. **Portability:** Self-contained leaf module.
22. **Verification:** `typecheck`, `eslint`, `i18n:merge`, `vitest`, hygiene scan.
