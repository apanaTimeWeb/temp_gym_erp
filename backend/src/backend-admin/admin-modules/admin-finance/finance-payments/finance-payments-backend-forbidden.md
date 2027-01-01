# Finance Payments — Forbidden Patterns & Non-Negotiable Guards

- Do NOT mount or duplicate `GET /api/v1/admin/finance/summary` (owned by sibling `admin-finance/finance-summary`).
- Do NOT return unmasked `member.email` or `member.phone` in JSON or `?format=rag` projections (Rule 35).
- Do NOT accept raw `gymId` from query/body to override JWT tenant context.
- Do NOT rewrite base migration `1766478960000-AdminFinancePayments-CreatePaymentTables.ts`.
- Do NOT interpolate `search` or `sortKey` directly into SQL without allowlisting and `ESCAPE '\'`.
- Do NOT leak raw `search` text inside Redis cache keys (always use SHA-256 hash).
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero `.forRoot()` calls.
