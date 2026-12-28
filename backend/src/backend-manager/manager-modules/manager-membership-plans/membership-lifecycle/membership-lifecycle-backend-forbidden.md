# Forbidden Patterns — `manager-membership-plans/membership-lifecycle`

1. **No Cross-Tenant / Cross-Branch Access (Rules 0G, 39):** Always bind `gym_id` + `branch_id` from verified JWT `TenantContextService`.
2. **No Duplicate DDL Ownership (Rule 39A):** Never create a duplicate `membership_plans` or `members` TypeORM entity or DDL migration inside this module.
3. **No Floating-Point Money or 100x Distortion (Rule 109):** Keep all plan and subscription prices in integer minor units + ISO-4217 `currency`. Convert `taxRate <-> tax_rate_bps` strictly once.
4. **No Activating/Renewing/Freezing Blacklisted Members:** Always lock member `FOR UPDATE` and reject `status === 'BLACKLISTED'` with `409 Conflict`.
5. **No Deleting In-Use Plans:** Block soft-delete when active/frozen/pending subscriptions reference `plan_id` (`409`).
6. **No Freezing Disallowed Plans or Non-ACTIVE Subscriptions:** Reject with `409`.
7. **No Applied Migration Edits, Barrels, or Sibling Imports (Rules 0A.2, 24, 84).**
