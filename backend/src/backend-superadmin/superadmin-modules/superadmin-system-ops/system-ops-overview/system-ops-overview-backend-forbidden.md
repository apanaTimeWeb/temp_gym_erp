# `system-ops-overview` — Forbidden Actions & Guardrails

- **NO** `exports:` on `SystemOpsOverviewModule` or `SuperadminSystemOpsModule`.
- **NO** sibling module imports, HTTP calls, or direct writes to any table.
- **NO** DDL migrations or schema mutations (Rule 39A).
- **NO** hardcoded `HEALTHY` / `UP_TO_DATE` / mock counts when DB or Redis is unavailable (Rule 113).
- **NO** exposing tenant/owner PII, `last_error`, or `error_summary` in JSON or RAG responses.
- **NO** destructive operations against `smart_gym_master` or `smart_gym_tenant_demo`.
