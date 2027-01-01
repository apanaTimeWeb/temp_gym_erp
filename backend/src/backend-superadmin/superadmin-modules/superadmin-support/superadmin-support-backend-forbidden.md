# `superadmin-support` — Domain Forbidden Actions

- **NO** `exports:` on `SuperadminSupportModule` or `SupportTicketsManagementModule` (`Rule 0A.2`).
- **NO** sibling module imports, HTTP proxies, or duplicate DDL (`Rule 39A`).
- **NO** skipping durable PostgreSQL `Idempotency-Key` enforcement on ticket mutations (`Rule 103`).
- **NO** exposing reporter PII or private internal messages in `?format=rag` or `audit_logs` (`Rule 52`, `Rule 117`).
