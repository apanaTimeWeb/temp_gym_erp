---
role: superadmin
domain: superadmin-gyms
database: MASTER_DB
status: IMPLEMENTED_WAVE_2A
version: 1.0.0
---

# superadmin-gyms — Master Domain Backend Architecture

Owns `MASTER_DB.platform_gyms`, append-only `MASTER_DB.platform_gym_lifecycle_events`, tenant DB provisioning state transitions (`Rule 39`), and the Wave 1 deferred foreign key `FK_auth_utm_plat_gyms_gym_id`.

## Sub-Modules
- `gyms-directory/` — CRUD, stats, Rule 39 provisioning transitions, export & impersonate `Rule 81` stubs.
- `gyms-detail/` — `GET /api/v1/superadmin/gym-detail/business-overview` (zero sibling imports, honest zeroed defaults for Wave 2B/2C billing/usage/support blocks).
