# AI_REPAIR_SCOPE — `admin-members/members-blacklist-management`

- **Role:** `admin`
- **Domain:** `admin-members`
- **Submodule:** `members-blacklist-management`
- **Database Ownership:** `TENANT_DB.member_blacklist_entries` (forward migration `1766481060000-AdminMembersBlacklist-AddScopeAndHistoryColumns.ts`)
- **Read-Only Same-DB Joins:** `members`, `branches`, `tenant_settings` (zero direct writes to `members` or `branches`)
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`MEMBERS.BLACKLIST.{ADDED,REMOVED,TOGGLED,PROPAGATED}`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), `members-directory` (completed Unit 5), `backend-manager/`, `backend-superadmin/`
