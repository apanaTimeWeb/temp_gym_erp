# Domain Dependencies: `admin-reports`

| Sub-module | Owned Tables | Read-Only Tables | Core Contracts | Sibling DI |
|---|---|---|---|---|
| `reports-cross-domain-overview` | None (`0` migrations) | `TENANT_DB.{tenant_settings,branches,payments,payment_refunds,expenses,payrolls,members,member_subscriptions,attendance_records}` | `3/7` host infra | None (0) |
