# AI Repair Scope — `public-branding/branding-resolver`

- **Writable Scope:** `backend/src/backend-public/public-modules/public-branding/branding-resolver/**`
- **Role / Plane:** `public` / `MASTER_DB` (`MASTER_GLOBAL` read-only)
- **HTTP Endpoint:** `GET /api/v1/public/branding?host=...` (+ `?format=rag`)
- **DDL Ownership:** Zero DDL (read-only over `platform_custom_domains` + `platform_gyms`).
- **External Dependency Budget:** `5 / 7`
