# support-tickets-management — Forbidden Rules

1. **Rule 0A.2:** Never export providers or import sibling business modules (`superadmin-gyms`, `superadmin-communication`, etc.).
2. **Rule 0A.2:** Never write to `platform_gyms` or `users`; never fabricate fake assignee UUIDs.
3. **Rule 16:** Never rewrite applied migration `1766478100000`; use forward additive migrations only.
4. **Rule 17:** Never interpolate `search` without `ESCAPE '\\'` parameterization.
5. **Rule 35 / Rule 117:** Never log raw reply bodies/emails in `audit_logs` or expose emails/internal notes in `?format=rag`.
6. **Rule 103:** Never mutate tickets without durable PG `IdempotencyService.executeOnce()` and `FOR UPDATE`.
