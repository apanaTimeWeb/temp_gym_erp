# Forbidden Patterns for `admin-security/security-permissions-management`

1. **No Self-Permission Modification:** Never allow an admin to update or reset their own permission overrides (`403 PERMISSIONS.SELF.MODIFICATION_FORBIDDEN`).
2. **No Superadmin/Admin Escalation:** Never allow overriding `SUPERADMIN` or `ADMIN` role targets, or accepting permission keys outside the 19-key catalog.
3. **No Audit Log Suppression:** Every override update and reset writes an immutable `audit_logs` row and outbox event in the same transaction.
4. **No Sibling Table Writes:** `TENANT_DB.staff` is strictly read-only (`FOR SHARE`); never mutate it here.
5. **No Cross-DB Physical Joins or FKs:** Keep `MASTER_DB` catalog reads strictly on `MasterDataSourceProvider`.
6. **No Client-Controlled Tenant ID:** Derive `gymId` strictly from `TenantContextService.getGymId()`.
7. **No Swallowed DB Errors or Fake Permission Defaults:** Never invent fake role grants when `MASTER_DB` catalog rows are missing.
8. **No Pre-Commit Cache Invalidation:** Run `redisCache.delMany` strictly in `onAfterCommit`.
9. **No Relative Imports, Barrels, `any`, `console`, or `process.env`.**
10. **No Editing Applied Migration `1766478420000`:** Per-staff overrides use forward migration `1766480880000`.
