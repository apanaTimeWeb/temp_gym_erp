# Domain: `admin-members` — Dependencies

## `members-directory`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `AesEncryptionService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `branches`, `member_subscriptions`, `membership_plans`, `member_blacklist_entries`, `attendance_records`, `pt_assignments`, `staff`, `tenant_settings`.
- **Audit-Only Write:** `audit_logs` (`MEMBERS.DIRECTORY.EXPORTED`).
- **Consumed Reference Endpoint:** `GET /api/v1/admin/branches/fetchBranches?consumer=members` (`admin-gyms/gyms-branches-directory`).

## `members-blacklist-management`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `members`, `branches`, `tenant_settings`.
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`MEMBERS.BLACKLIST.{ADDED,REMOVED,TOGGLED,PROPAGATED}`).
- **Sibling Module Coupling:** NONE.
