# Business Settings — Forbidden Patterns

1. **NO duplicate DDL for `tenant_settings` (Rule 39A):** Keep entity/migrations singly owned by `admin-settings/settings-management`.
2. **NO colliding with admin setting keys:** Always prefix manager keys with `manager_*`.
3. **NO fake gym profile defaults (Rule 03):** Never return fabricated gym names, addresses, or phone numbers when rows are absent.
4. **NO unvalidated IANA timezones or `javascript:`/`data:` URLs (Rules 46, 71).**
5. **NO raw PII in outbox/audit/RAG/logs (Rules 30, 35, 117).**
6. **NO barrel `index.ts` or `.forRoot()` calls (Rules 0E, 84).**
