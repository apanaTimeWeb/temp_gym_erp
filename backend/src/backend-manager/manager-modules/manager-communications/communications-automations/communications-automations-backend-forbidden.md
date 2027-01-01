# Forbidden Patterns — `manager-communications/communications-automations`

1. **No Cross-Tenant / Cross-Branch Access (Rules 0G, 39):** Always bind BOTH `gym_id` and `branch_id` from verified JWT `TenantContextService`.
2. **No Unverified `templateId` Linking:** Never store a `templateId` without checking it exists in `TENANT_DB.campaign_templates` inside the caller's gym/branch.
3. **No Duplicate Active Trigger Rules:** Never bypass `UQ_comm_auto_br_trigger`; map PG `23505` to `409 COMM.AUTOMATION.DUPLICATE_TRIGGER`.
4. **No Fake Empty Success on DB Errors (Gate 1 #03):** Surface real DB failures via `CommAutomationQueryFailedException` / `CommAutomationMutationFailedException`.
5. **No Sibling Module Imports, Barrels, or Cross-DB FKs (Rules 0A.2, 39B, 84).**
6. **No Applied Migration Edits (Rule 24):** Never modify `1766479740000-ManagerCommAutomations-CreateAutomationsTable.ts`.
