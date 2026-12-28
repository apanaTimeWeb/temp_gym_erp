# Domain Feature Map — `manager-help-support`

- **Tier 3 Aggregator:** `manager-help-support.module.ts`
- **Autonomous Sub-Modules:**
  - `support-tickets/` — Branch-scoped internal Manager support desk, KPI counters, ticket raising, conversation threads, replies, updates, and soft delete (`TENANT_DB.support_tickets`).
- **Role Isolation:** `MANAGER` role only (`@Roles(UserRole.MANAGER)`), strictly `BRANCH_SCOPED`.
