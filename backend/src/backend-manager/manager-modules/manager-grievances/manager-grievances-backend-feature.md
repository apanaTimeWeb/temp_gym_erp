# Domain Feature Map — `manager-grievances`

- **Tier 3 Aggregator:** `manager-grievances.module.ts`
- **Autonomous Sub-Modules:**
  - `grievance-resolution/` — Branch-scoped member grievance queue, logging, status updates, resolution & closure, KPI stats, and soft delete (`TENANT_DB.grievances`).
- **Role Isolation:** `MANAGER` role only (`@Roles(UserRole.MANAGER)`), strictly `BRANCH_SCOPED`.
