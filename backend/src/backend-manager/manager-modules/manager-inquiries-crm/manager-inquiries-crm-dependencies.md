# Manager Inquiries CRM — Cross-Domain & Event Dependencies (Rule 49)

## Owned Table (`TENANT_DB`)
- `inquiries` (sole owner: `manager-inquiries-crm/inquiries-pipeline`)

## Same-DB Table Interactions (Zero Cross-Module TS Imports)
| Table | Owner | Access Pattern | Purpose |
|---|---|---|---|
| `membership_plans` | `admin-billing/billing-plans-catalog` | Read-only SQL | Plan dropdown, pricing snapshot, conversion price authority |
| `tenant_settings` | `admin-settings/settings-management` | Read-only SQL | Tenant `business_timezone` lookup |
| `members` | `admin-members/members-directory` | Transactional INSERT (UnitOfWork) | Lead-to-member conversion (`POST /:id/convert`) |
| `member_subscriptions` | `manager-membership-plans/membership-lifecycle` | Transactional INSERT (UnitOfWork) | Active subscription created during conversion |
| `payments` | `admin-finance/finance-payments` | Transactional INSERT (UnitOfWork) | Optional initial payment when `paidAmountMinor > 0` |
| `ledger_accounts` | `admin-finance/finance-staff-ledger-management` | Read / idempotent system account INSERT | Chart of Accounts resolution for Rule 119 journal |
| `ledger_entries` | `admin-finance/finance-staff-ledger-management` | Append-only balanced DEBIT/CREDIT INSERT | Immutable double-entry financial journal (Rule 119) |
| `events_outbox` / `audit_logs` | `src/core/` | Transactional INSERT | Outbox relay & redacted mutation audit trail |

## Emitted Domain Events
- `INQUIRIES.INQUIRY.CREATED`
- `INQUIRIES.INQUIRY.UPDATED`
- `INQUIRIES.INQUIRY.DELETED`
- `INQUIRIES.INQUIRY.CONVERTED`

## Consumed Events
- None.
