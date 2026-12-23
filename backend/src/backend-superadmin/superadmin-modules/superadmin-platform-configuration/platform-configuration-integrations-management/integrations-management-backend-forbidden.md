# platform-configuration-integrations-management — Forbidden Violations

- **Rule 52 (P0):** Never store plaintext `secretKey` in `platform_integration_api_keys`, `idempotency_keys.response_body`, `audit_logs`, `events_outbox`, or logs — SHA-256 hash + redacted replay sentinel only.
- **Rule 53 (P0):** Never select or expose `platform_integrations.api_secret_encrypted` or `platform_gyms` owner PII.
- **Rule 0A.2 / 39A (P0):** Never add `exports:` on the module/aggregator, or import/write sibling config modules.
- **Rule 84 (P0):** Never create `common/`, `shared/`, or barrel `index.ts` files.
- **Fake Telemetry (P0):** Never return fake webhook deliveries or fake healthy integrations on an empty DB.
