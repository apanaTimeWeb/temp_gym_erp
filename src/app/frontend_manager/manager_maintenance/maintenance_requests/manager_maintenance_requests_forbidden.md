# Manager Maintenance — Maintenance Management Forbidden Patterns

## Canonical ownership and isolation
- All business implementation belongs to `manager_maintenance/maintenance_requests/`; do not add business source to the Tier3 root.
- Do not import business components, hooks, schemas, API clients, stores or fixtures from sibling autonomous leaves.
- Do not create sub-submodules, nano-modules, barrel files, duplicate URL config, or unprefixed source filenames.
- Keep route-entry files and the documentation trio in this leaf root; all other code belongs under canonical category folders.
- Preserve the existing root compatibility route and all API endpoint literal values unless a separately verified route contract authorizes a change.

# Manager Maintenance — Forbidden Patterns

- No sibling Manager business imports.
- No direct business URLs outside `config/manager_maintenance_requests.url_config.ts`.
- No direct toast-library calls in feature components/hooks; use module-local `utils/ManagerMaintenanceRequestsErrorToast.ts` (`sonner` with deterministic `{ id }`).
- No fake success state without a corresponding API/mock state transition.
- No raw Tailwind theme colors or semantic background opacity modifiers.
- No numeric HTTP status literals in API/mock wrappers.


## Mock Isolation Prohibitions
- Do not place feature mock data outside this module.
- Do not create duplicate global mock handlers for this module.
- Do not import another module's business fixtures.
- Do not add component-level fake business fallbacks.
- Do not bypass the module API client by reading fixtures directly.
- Do not modify global MSW bootstrap for a module-local feature change unless registration is actually required.
