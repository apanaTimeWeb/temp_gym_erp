# Communications Churn Recovery — Forbidden Patterns

1. **NO sibling writes or coupling (Rules 0A.2, 39A):** NEVER import from `communications-automations`, `communications-history`, `communications-compose`, or write directly to `campaigns`, `campaign_recipients`, or `members`.
2. **NO fake delivery receipts (Rule 03):** NEVER persist `status: 'SENT'` or `deliveredCount: 1` without a real provider confirmation callback.
3. **NO client-trusted contact/tenant fields (Rules 15, 39):** NEVER trust client-supplied `memberName`, `phone`, `email`, or `x-tenant-id` over verified JWT context and DB `members` rows.
4. **NO raw PII in outbox/audit/RAG/logs (Rules 30, 35, 117):** Always mask phone/email in RAG markdown and omit contact addresses from `events_outbox` and `audit_logs`.
5. **NO float/major-unit money conversion (Rule 109):** Always return `members.cached_paid_minor` as exact integer minor units + ISO-4217 `currency`.
6. **NO guessed churn reasons (Rule 0A):** NEVER infer `price`/`relocation`/`dissatisfied` from free-text notes using regex heuristics; keep `'unknown'` until a structured enum column is contracted.
7. **NO barrel `index.ts` or `.forRoot()` calls (Rules 0E, 84).**
