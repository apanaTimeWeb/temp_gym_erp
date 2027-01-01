# Domain Feature Map — `manager-maintenance`

- **Tier 3 Aggregator:** `manager-maintenance.module.ts`
- **Autonomous Sub-Modules:**
  - `maintenance-requests/` — Branch-scoped equipment and facility maintenance queue, logging, updates, resolution, KPI stats, and soft delete (`TENANT_DB.maintenance_requests`).
- **Role Isolation:** `MANAGER` role only (`@Roles(UserRole.MANAGER)`), strictly `BRANCH_SCOPED`.
