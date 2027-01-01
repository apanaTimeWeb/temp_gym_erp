# AI_REPAIR_SCOPE — `admin-security/security-audit-logs-explorer`

- **Unit:** 45 / 45 (`admin-security` 2 / 2 — **FINAL `backend-admin` SUBMODULE!**)
- **Role / Domain / Submodule:** `admin` / `admin-security` / `security-audit-logs-explorer`
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-security/security-audit-logs-explorer`
- **Frontend Read-Only Path:** `frontend/src/app/frontend_admin/admin_security/security_audit_logs_explorer`
- **Status:** IMPLEMENTED & VERIFIED (pending final check run)
- **Owned Routes (4 read-only):**
  1. `GET /api/v1/admin/audit-logs` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`, `?format=rag`)
  2. `GET /api/v1/admin/audit-logs/kpis` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`)
  3. `GET /api/v1/admin/audit-logs/actors` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`)
  4. `GET /api/v1/admin/audit-logs/:id` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`, deep secret/PII redaction)
- **Withheld:** `/admin/audit-logs/export` binary CSV export (logged as `FCR-173` -> async `POST /api/v1/admin/data-export/requests`).
- **Core Infra Slots:** `3 / 7` (`TenantContextService`, `MasterDataSourceProvider`, `RedisCacheService`).
- **Database Scope:** `MASTER_DB.audit_logs` strictly filtered by `gym_id = $1::uuid` (zero `NULL`/platform or cross-tenant exposure). `0` new migrations.
- **Exclusions:** Zero frontend edits (`FCR-171..174`), zero Selenium/E2E/API testing, zero unauthorized packages.
