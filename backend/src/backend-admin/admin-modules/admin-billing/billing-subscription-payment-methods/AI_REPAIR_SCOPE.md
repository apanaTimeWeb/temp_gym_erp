# AI_REPAIR_SCOPE — `admin-billing/billing-subscription-payment-methods`

- **Role:** `admin`
- **Domain:** `admin-billing`
- **Submodule:** `billing-subscription-payment-methods`
- **Database Ownership:** `TENANT_DB.tenant_payment_methods` (base migration `1766478780000`, additive forward migration `1766481240000-AdminBillingPayMethods-AddMethodTypeAndDisplayColumns.ts`)
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.PAYMENT_METHOD.{DEFAULT_SET,REMOVED}`)
- **PCI / Privacy Boundary (Rule 35):** Tokenized gateway IDs only; zero raw PAN/CVV/bank secrets; `gateway_token_id` omitted from reads, responses, logs, audit rows, and outbox payloads.
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 4 `admin-billing` submodules (pending)
