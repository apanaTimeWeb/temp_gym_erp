# Forbidden Patterns — `manager-help-support/support-tickets`

1. **No Cross-Tenant / Cross-Branch Access (Rules 0G, 39):** Always bind BOTH `gym_id` and `branch_id` from verified JWT `TenantContextService` on every query, lock, reply, update, and soft-delete.
2. **No Client-Spoofed `senderRole` or `senderName`:** Replies created via this controller must always be server-attributed as `senderRole: 'MANAGER'`.
3. **No Writes to `CLOSED` Tickets (Rule 41):** Never append replies or edit fields when `status === 'CLOSED'`; return `409 Conflict`.
4. **No Unbounded Thread Growth:** Never append messages beyond `MAX_MESSAGES_PER_TICKET` (`500`).
5. **No Fake Empty Success on DB Errors (Gate 1 #03):** Surface real DB failures via `SupportTicketQueryFailedException` / `SupportTicketMutationFailedException`.
6. **No Cross-DB Physical Foreign Keys (Rule 39B):** Never add a physical FK from `created_by_id` to `MASTER_DB.users`.
7. **No Sibling Module Imports, Barrels, or Applied Migration Edits (Rules 0A.2, 24, 84).**
