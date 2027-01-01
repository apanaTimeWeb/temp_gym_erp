# session-ghost-restoration — Forbidden Violations

## 1. Sibling Sub-Module Isolation Violations (P0 Architecture Failure)
- Importing from `session-status-refresh-and-restore`.

## 2. Shared Folder & DRY Violations (P0 Architecture Failure)
- Creating `common/`, `shared/`, or barrel `index.ts` files (`Rule 84`).

## 3. Multi-Tenancy & Security Violations (P0 Security Failure)
- Omitting `X-Stub-Response: true` while backend impersonation ledger is unimplemented (`Rule 81`).
- Bypassing `JwtAuthGuard` or UUIDv4 `Idempotency-Key` validation (`Rule 103`).
- Fabricating persisted impersonation audit records without a real Wave 2 table.
