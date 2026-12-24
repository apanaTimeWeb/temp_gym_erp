# Domain: `admin-data-export` — Master Contract Index

| Submodule | Method | Path | Auth / Role | Idempotency | SLA Tier |
|---|---|---|---|---|---|
| `data-export-requests` | `POST` | `/api/v1/admin/data-export/requests` | JWT + `UserRole.ADMIN` | Required (`Idempotency-Key`) | `TIER_4_ASYNC_BACKGROUND` |
