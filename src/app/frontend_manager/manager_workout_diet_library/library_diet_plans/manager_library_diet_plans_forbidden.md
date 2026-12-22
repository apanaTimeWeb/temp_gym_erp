# Manager Library — Library Diet Plans Forbidden Patterns

## Canonical ownership and isolation
- All business implementation belongs to `manager_library/library_diet_plans/`; do not add business source to the Tier3 root.
- Do not import business components, hooks, schemas, API clients, stores or fixtures from sibling autonomous leaves.
- Do not create sub-submodules, nano-modules, barrel files, duplicate URL config, or unprefixed source filenames.
- Keep route-entry files and the documentation trio in this leaf root; all other code belongs under canonical category folders.
- Preserve the existing root compatibility route and all API endpoint literal values unless a separately verified route contract authorizes a change.

# Forbidden Patterns for `erp/library`

To maintain extreme isolation and enterprise-grade architecture in this module, the following are strictly forbidden:

1. **No Mixed UI and Logic:** Do not mix `useEffect` or state hooks inside UI components. All heavy logic MUST reside in the adjacent custom hook.
2. **No Relative Imports:** Never use `./` or `../../` in any file. Always use absolute paths starting with `@/app/frontend_manager/manager_workout_diet_library/...`.
3. **No Barrel Files:** Do not create `index.ts` files. Import files directly.
4. **No Direct `window.confirm`:** Use a customized `ConfirmationDrawer` or `Modal`.
5. **No Context for Async Data:** Do not use React Context for API data. Use TanStack Query for server/API data; use module-scoped Zustand only for UI-only shared state.
6. **No Arbitrary Tailwind Values:** Do not use values like `bg-[#123456]` or `p-[15px]`. Use design system tokens (`bg-card`, `p-4`).
7. **No Hardcoded Toasts from UI:** UI components should not intercept API errors to show toasts; let the API interceptor or Zustand store handle notifications and state updates.
8. **No Localized API Calls:** UI components should never call `apiFetch` directly. They must trigger actions in custom hooks or stores, which then communicate with `library_api`.


## Mock Isolation Prohibitions
- Do not place feature mock data outside this module.
- Do not create duplicate global mock handlers for this module.
- Do not import another module's business fixtures.
- Do not add component-level fake business fallbacks.
- Do not bypass the module API client by reading fixtures directly.
- Do not modify global MSW bootstrap for a module-local feature change unless registration is actually required.

## Deep Audit Additions (Unit 30)
- Do not reintroduce `getUser()` from `@/lib/api`; use `usePermissions()` from `@/lib/usePermissions` with memoized `tenantId` / `branchId ?? 'all'` / `userId` scope and guarded `placeholderData`.
- Do not use `MANAGER_HTTP_STATUS` or numeric status literals; use `StatusCodes` from `http-status-codes`.
- Do not omit `noValidate` or invalid-field focus/scroll on diet/exercise modals, and never suppress `isError` in `ManagerLibraryDietPlansDeletionRequestsView`.
- Do not ignore the `COUNTED_BUSINESS_FILES=53` Rule 11 split finding (Diet Plans + Exercises + Deletion Requests + overlapping `/api/v1/manager/library/exercises` vs sibling `/api/v1/manager/workouts/exercises`).
