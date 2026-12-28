# Domain Feature Map — `manager-membership-plans`

- **Tier 3 Aggregator:** `manager-membership-plans.module.ts`
- **Autonomous Sub-Modules:**
  - `membership-lifecycle/` — Plan catalog CRUD (same-DB authorized SQL), change requests, and member subscription activate/renew/freeze orchestration (`TENANT_DB.member_subscriptions`, `TENANT_DB.membership_change_requests`).
- **Role Isolation:** `MANAGER` role only (`@Roles(UserRole.MANAGER)`), strictly `BRANCH_SCOPED`.
