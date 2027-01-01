# Domain: `admin-data-export` — Dependencies

## `data-export-requests`
- **Host Core Infra (4/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`.
- **Same-DB Read-Only Lookup:** `branches`.
- **Emitted Outbox Events:** `EXPORT.DATA.REQUESTED`.
- **Sibling Module Coupling:** NONE.
