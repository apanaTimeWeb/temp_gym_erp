# AI_REPAIR_SCOPE — `admin-members/members-directory`

- **Role:** `admin`
- **Domain:** `admin-members`
- **Submodule:** `members-directory`
- **Mode:** Strictly **READ-ONLY** (writes belong to `backend-manager` per `admin_members_directory_forbidden.md` §1)
- **Database Ownership:** `TENANT_DB.members` (single owner; forward migration `1766481000000-AdminMembersDir-AddMemberProfileColumns.ts`)
- **Read-Only Same-DB Joins:** `branches`, `member_subscriptions`, `membership_plans`, `member_blacklist_entries`, `attendance_records`, `pt_assignments`, `staff`, `tenant_settings`
- **Audit Write Only:** `audit_logs` (`MEMBERS.DIRECTORY.EXPORTED`, redacted filter summary)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `AesEncryptionService`, `RedisCacheService`)
- **Consumed Reference Endpoint:** `GET /api/v1/admin/branches/fetchBranches?consumer=members` (owned by `admin-gyms/gyms-branches-directory`)
- **Excluded Out-of-Scope Folders:** `members-blacklist-management` (pending Unit 6), `frontend/` (read-only contract), `backend-manager/`, `backend-superadmin/`
