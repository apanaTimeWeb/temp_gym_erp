# `superadmin-audit-compliance` — Domain Forbidden Actions

- **NO** `exports:` on `SuperadminAuditComplianceModule` or child leaf modules (`Rule 0A.2`).
- **NO** mutations against immutable `audit_logs` (`BaseImmutableEntity` — append-only).
- **NO** exposing raw PII, credentials, tokens, or unredacted `old_value`/`new_value` secrets in JSON or RAG responses.
- **NO** sibling module imports, HTTP proxies, or duplicate DDL (`Rule 39A`).
