# platform-configuration-settings-general — Forbidden Rules

1. **Rule 0A.2:** Never export providers or import sibling business modules (`superadmin-release-notes`, `superadmin-features-management`, etc.).
2. **Rule 16:** Never rewrite applied migration `1766477980000`; use forward additive migrations only.
3. **Rule 53:** Never store plaintext sensitive values (`SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE_KEY|CREDENTIAL`) in `setting_value_json`, `idempotency_keys`, `audit_logs`, `events_outbox`, or RAG markdown.
4. **Rule 53:** Never return `value_encrypted` ciphertext or decrypted secret values in `GET` or `PATCH` API responses.
5. **Rule 12:** Never register `PATCH /:id` ahead of static `GET /governance` or omit `ParseUUIDPipe`.
6. **Rule 103:** Never mutate `platform_settings` without durable PG `IdempotencyService.executeOnce()` and `FOR UPDATE` locking.
