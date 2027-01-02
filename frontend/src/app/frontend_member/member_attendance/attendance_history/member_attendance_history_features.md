---
submodule: attendance_history
role: member
domain: member_attendance
api_base: /api/v1/member
status: repaired_unit_7
version: 1.0.0
---
# `member_attendance_history` — Feature Spec (22 Sections)
1. **Purpose:** Member attendance history table & daily QR check-in.
2. **Backend Pair:** `GET /api/v1/member/attendance`, `POST /api/v1/member/attendance/qr-checkin` (BE Unit 2).
3. **Route:** `/frontend_member/member_attendance/attendance_history`.
4. **Transport:** `@/lib/api` `apiFetch<T>` with Zod v4 `dataSchema`.
5. **State:** TanStack Query v5 (`enabled: session.resolved`) scoped by tenant/branch/user.
6. **Idempotency:** Per-intent UUIDv4 `Idempotency-Key` + `disabled={isCheckingIn}`.
7. **Locale Formatting:** `formatAttendanceTime(iso, locale)`.
8. **Display:** `displayValue()` preserves `0`/`false`.
9. **Table:** 4 `th scope="col"` = 4 `td` = `colSpan={4}`.
10. **Boundaries:** SC `page.tsx` + `loading.tsx` + `error.tsx` + `not-found.tsx`.
11. **i18n:** `MEMBER_ATTENDANCE_HISTORY` EN/HI registered cleanly.
12. **Theme:** Semantic tokens only; `motion-safe:`.
13. **Responsive:** `overflow-x-auto` & `min-h-11` (`44px`) touch targets.
14. **A11y:** Distinct `role="alert"` on error vs `role="status"` on success.
15. **Security:** Zero browser storage, zero raw `fetch()`, zero raw `err.message`.
16. **Architecture:** `page.tsx` → `Main` → `useMemberAttendanceQueries` → `api.ts`.
17. **Line Ceilings:** All files strictly under Rule 15 ceilings.
18. **Isolation:** Zero sibling imports; `@/` imports only.
19. **Stubs:** `contracts/host-stubs.d.ts` (2/7 slots).
20. **Tests:** Vitest + RTL covering EN/HI parity, populated rows, and error banner on failed check-in.
21. **Portability:** Self-contained leaf module.
22. **Verification:** `typecheck`, `eslint`, `i18n:merge`, `vitest`, hygiene scan.
