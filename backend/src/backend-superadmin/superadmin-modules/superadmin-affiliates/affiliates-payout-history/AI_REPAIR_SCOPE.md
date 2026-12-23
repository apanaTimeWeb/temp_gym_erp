# AI_REPAIR_SCOPE — affiliates-payout-history

- **Role:** `backend-superadmin`
- **Domain:** `superadmin-affiliates`
- **Submodule:** `affiliates-payout-history`
- **Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history`
- **Paired Frontend:** `frontend/src/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history`
- **Owned Table:** `MASTER_DB.platform_affiliate_payouts` (`PlatformAffiliatePayoutEntity`)
- **Authorized Same-DB Read Join:** `MASTER_DB.platform_affiliates` (`LEFT JOIN` for `affiliate_name` only; zero TS/entity/repo import)
- **External Core Budget:** `4 / 7` (`ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`)
- **Allowed Write Boundary:** Files strictly inside `affiliates-payout-history/` plus host registration in `superadmin-affiliates.module.ts` (**before** `AffiliatesManagementModule`), `master-runtime-migrations.registry.ts`, `endpoint-sla.registry.ts`, and parent domain docs.
