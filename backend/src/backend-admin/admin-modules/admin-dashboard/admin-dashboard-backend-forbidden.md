# Domain: `admin-dashboard` — Forbidden Actions

1. No mutations, direct table writes, or duplicate schema migrations.
2. No sibling module imports or proxies.
3. No Rule 118 financial parity violations (`expenses.status = 'APPROVED'` only; deduct finalized refunds consistently).
