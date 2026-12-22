# Manager Sales — Sales Overview Forbidden Patterns

## Canonical ownership and isolation
- All business implementation belongs to `manager_sales/sales_overview/`; do not add business source to the Tier3 root.
- Do not import business components, hooks, schemas, API clients, stores or fixtures from sibling autonomous leaves.
- Do not create sub-submodules, nano-modules, barrel files, duplicate URL config, or unprefixed source filenames.
- Keep route-entry files and the documentation trio in this leaf root; all other code belongs under canonical category folders.
- Preserve the existing root compatibility route and all API endpoint literal values unless a separately verified route contract authorizes a change.

# Forbidden Patterns for `erp/sales`

To maintain extreme isolation and enterprise-grade architecture in this module, the following are strictly forbidden:

1. **No Mixed UI and Logic:** Do not mix `useEffect` or state hooks inside UI components. All heavy logic MUST reside in the adjacent custom hook.
2. **No Relative Imports:** Never use `./` or `../../` in any file. Always use absolute paths starting with `@/app/frontend_manager/manager_sales_billing/...`.
3. **No Barrel Files:** Do not create `index.ts` files. Import files directly.
4. **No Direct `window.confirm`:** Use a customized `ConfirmationDrawer` or `Modal`.
5. **No Context for Async Data:** Do not use React Context for API data. Use TanStack Query for server/API data; use module-scoped Zustand only for UI-only shared state.
6. **No Arbitrary Tailwind Values:** Do not use values like `bg-[#123456]` or `p-[15px]`. Use design system tokens (`bg-card`, `p-4`).
7. **No Hardcoded Toasts from UI:** UI components should not intercept API errors to show toasts; let the API interceptor or Zustand store handle notifications and state updates.
8. **No Localized API Calls:** UI components should never call `apiFetch` directly. They must trigger actions in custom hooks or stores, which then communicate with `sales_api`.


## Mock Isolation Prohibitions
- Do not place feature mock data outside this module.
- Do not create duplicate global mock handlers for this module.
- Do not import another module's business fixtures.
- Do not add component-level fake business fallbacks.
- Do not bypass the module API client by reading fixtures directly.
- Do not modify global MSW bootstrap for a module-local feature change unless registration is actually required.


## Screen routing contract

- Do not add independent nested route pages for the four Sales screens; they belong to the single `sales_overview/page.tsx` route and `components/`.
- Use only the validated `view` query key and the declared canonical view IDs for new links. Preserve existing `tab` query bookmarks through the compatibility resolver; do not trust arbitrary query values.
- Do not remove or bypass existing filters, exports, loading/error/empty states, pagination, or API contracts while changing view routing.
- Do not expand synchronous CSV exports in `ManagerSalesOverviewToolbar.tsx` to include member PII (phone/email/names); keep PII-bearing views aggregate-only.
