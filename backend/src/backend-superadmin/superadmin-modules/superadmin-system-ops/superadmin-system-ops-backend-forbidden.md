# `superadmin-system-ops` — Domain Forbidden Actions

- **NO** `exports:` on `SuperadminSystemOpsModule` or any of its 6 child leaf modules (`Rule 0A.2`).
- **NO** sibling module imports, HTTP proxies, or duplicate DDL (`Rule 39A`).
- **NO** `FLUSHALL`/`FLUSHDB` in cache management; strictly bounded `SCAN` + `UNLINK` under `cache:*` (`Rule 106`).
- **NO** faking `COMPLETED`/`SUCCEEDED` when offline Redis or Wave 2D background workers are unavailable (`Rule 113`).
- **NO** deleting `PENDING` live domain events from `events_outbox` or emitting self-referential outbox events.
- **NO** exposing secrets, raw stack traces, signed download tokens, or owner PII in JSON, RAG markdown, or `audit_logs`.
