# Domain: `admin-data-export` — Master Feature Index

- **Role:** `admin`
- **Domain Module:** `AdminDataExportModule` (pure aggregator, mounted in `BackendAdminModule`)
- **Submodules (`1/1` complete):**
  1. `data-export-requests` — `POST /api/v1/admin/data-export/requests` (`202 Accepted`, `TENANT_DB.data_export_requests`, 48h expiry, `EXPORT.DATA.REQUESTED` outbox event).
