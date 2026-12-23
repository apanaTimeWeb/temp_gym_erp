# AI_REPAIR_SCOPE — affiliates-management

- **Role:** `backend-superadmin`
- **Domain:** `superadmin-affiliates`
- **Submodule:** `affiliates-management`
- **Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management`
- **Paired Frontend:** `frontend/src/app/frontend_superadmin/superadmin_affiliates/affiliates_management`
- **Owned Table:** `MASTER_DB.platform_affiliates` (`PlatformAffiliateEntity`)
- **Same-DB Workflow Write Contract:** `MASTER_DB.platform_affiliate_payouts` (atomic `INSERT` during `POST /api/v1/superadmin/affiliates/:id/pay` under `SELECT ... FOR UPDATE`; DDL/entity owned exclusively by sibling `affiliates-payout-history` — zero TS imports)
- **External Core Budget:** `7 / 7` (`ApiResponse`, `TenantContext`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`, `EventPublisher`, `RolesGuard`)
- **Allowed Write Boundary:** Files strictly inside `affiliates-management/` plus explicit host registration in `superadmin-affiliates.module.ts`, `backend-superadmin.module.ts`, `master-runtime-migrations.registry.ts`, `event-registry.constants.ts`, and `endpoint-sla.registry.ts`.
