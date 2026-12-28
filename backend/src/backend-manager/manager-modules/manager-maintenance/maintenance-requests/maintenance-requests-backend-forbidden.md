# Forbidden Patterns — `manager-maintenance/maintenance-requests`

1. **No Cross-Tenant / Cross-Branch Access (Rules 0G, 39):** Never read, lock, update, resolve, or soft-delete `maintenance_requests` without BOTH `gym_id` and `branch_id` from verified JWT `TenantContextService`.
2. **No Floating-Point or 100x-Distorted Money (Rule 109):** Always store and transmit `estimated_cost_minor` as integer minor units + ISO-4217 `currency`. Never divide/multiply by 100 inside backend services or mappers; preserve integer `0`.
3. **No Double-Resolve or Terminal Status Edits (Rule 41):** Never mutate a `RESOLVED`, `COMPLETED`, or `CANCELLED` ticket; lock `FOR UPDATE` and return `409 Conflict`.
4. **No Fake Empty Success on DB Failure (Gate 1 #03):** Never catch PostgreSQL errors and return `[]`, `0`, or HTTP `200`.
5. **No Cross-DB Physical Foreign Keys (Rule 39B):** Never add a physical FK from `resolved_by_id` to `MASTER_DB.users`.
6. **No Sibling Module Imports or Barrel Files (Rules 0A.2, 84):** Keep strict WET isolation and zero `index.ts` re-exports.
7. **No Applied Migration Edits (Rule 24):** Never modify `1766479920000-ManagerMaintenance-CreateMaintenanceTable.ts`.
