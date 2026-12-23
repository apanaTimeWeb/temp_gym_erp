# `system-ops-jobs` — Forbidden Actions & Guardrails

- **NO** `exports:` on `SystemOpsJobsModule` or `SuperadminSystemOpsModule`.
- **NO** sibling module imports, HTTP calls, or shared repositories/DTOs.
- **NO** core DDL edits or new migrations modifying `events_outbox` or `events_outbox_status_enum` (Rule 39A).
- **NO** self-referential outbox event emission when mutating `events_outbox`.
- **NO** deletion of `PENDING` domain events via `DELETE /:id` or `POST /bulk-delete`.
- **NO** resurrecting explicitly cancelled jobs during `POST /retry-all`.
- **NO** exposing unredacted secrets, PII, tokens, or multi-line stack traces in wire JSON, RAG markdown, or `audit_logs`.
- **NO** fabricating `ACTIVE` / `running > 0` jobs when `events_outbox` has no in-flight state.
- **NO** writing to `deleted_at` or `updated_at` (`events_outbox` is `BaseImmutableEntity`).
- **NO** destructive operations against `smart_gym_master` or `smart_gym_tenant_demo`.
