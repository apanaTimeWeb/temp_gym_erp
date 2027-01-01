# superadmin-billing — Domain Dependencies

| Submodule                        | Owned Tables (`MASTER_DB`)                                         | Authorized Read-Only Same-DB Tables            | Events                                                       |
| -------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------ |
| `billing-coupons-management`     | `platform_saas_coupons`, `platform_saas_coupon_redemptions` (immut) | `platform_gyms`, `platform_saas_plans` (joins) | `SUPERADMIN.COUPON.{CREATED,UPDATED,STATUS_CHANGED,DELETED,RESTORED}` |
| `billing-invoices-management`    | `platform_saas_subscriptions`, `platform_saas_invoices`            | `platform_gyms`, `platform_saas_plans`, `platform_settings` (joins/lookup) | `SUPERADMIN.INVOICE.{MANUAL_PAYMENT_RECORDED,RESEND_REQUESTED}` |
| `billing-plans-management`       | `platform_saas_plans`, `platform_saas_plan_upgrade_requests`       | `platform_saas_subscriptions` (activeTenants & delete guard)               | `SUPERADMIN.PLAN.{CREATED,UPDATED,ARCHIVED,DELETED}`            |
| `billing-usage-meters-dashboard` | `platform_usage_meters`                                            | `platform_gyms`, `platform_saas_subscriptions`, `platform_saas_plans`      | None (read-only)                                                |
