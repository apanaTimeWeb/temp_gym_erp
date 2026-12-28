# Communications Compose — Forbidden Patterns

1. **NO sibling writes or coupling (Rules 0A.2, 39A):** NEVER import sibling `manager-communications` leaves or write directly to `admin-communication` `campaigns` / `campaign_recipients` or `members`.
2. **NO fake delivery receipts (Rule 03):** NEVER persist `status: 'SENT'` or `deliveredCount > 0` without real provider confirmation callbacks.
3. **NO trusting client `recipientCount` for saved segments (Rule 15):** Always recompute counts server-side from scoped DB rows.
4. **NO PG `CURRENT_DATE` for expiry windows (Rule 71):** Always compute `todayDate` in tenant IANA `business_timezone`.
5. **NO raw PII or message bodies in outbox/audit/logs/RAG (Rules 30, 35, 117).**
6. **NO barrel `index.ts` or `.forRoot()` calls (Rules 0E, 84).**
