---
submodule: profile_settings
role: member
domain: member_profile
api_base: /api/v1/member
status: repaired_unit_10
version: 1.0.0
---
# `member_profile_settings` — Feature Spec (22 Sections)
1. **Purpose:** Self-service Member Profile viewer & editor.
2. **Backend Pair:** `GET/PATCH /api/v1/member/profile` (BE Unit 2).
3. **Route:** `/frontend_member/member_profile/profile_settings`.
4. **Transport:** `@/lib/api` `apiFetch<T>` with Zod v4 `dataSchema`.
5. **State:** TanStack Query v5 (`enabled: session.resolved`) scoped by tenant/branch/user.
6. **Forms:** RHF v7 + `zodResolver` matching BE DTO bounds (`bloodGroup` ABO regex allowing empty string).
7. **Unsaved Guard:** `useMemberProfileUnsavedGuard(isDirty)`.
8. **Idempotency:** Per-intent UUIDv4 `Idempotency-Key` + `disabled={isSaving}`.
9. **Display:** `displayValue()` preserves `0`/`false`.
10. **Boundaries:** SC `page.tsx` + `loading.tsx` + `error.tsx` + `not-found.tsx`.
11. **i18n:** `MEMBER_PROFILE_SETTINGS` EN/HI registered cleanly.
12. **Theme:** Semantic tokens only; `motion-safe:`.
13. **Responsive:** Single-col + 2-col emergency row on `sm+`, `min-h-11` (`44px`).
14. **A11y:** Labels, `aria-invalid`, `aria-describedby`, `role="alert"`/`status`.
15. **Security:** Zero browser storage, zero raw `fetch()`, zero raw `err.message`.
16. **Architecture:** `page.tsx` → `Main` → `Form` / `useMemberProfileQueries` → `api.ts`.
17. **Line Ceilings:** All files strictly under Rule 15 ceilings.
18. **Isolation:** Zero sibling imports; `@/` imports only.
19. **Stubs:** `contracts/host-stubs.d.ts` (2/7 slots).
20. **Tests:** Vitest + RTL covering EN/HI parity, bloodGroup validation, and idempotent PATCH save.
21. **Portability:** Self-contained leaf module.
22. **Verification:** `typecheck`, `eslint`, `i18n:merge`, `vitest`, hygiene scan.
