---
role: superadmin
domain: superadmin-gyms
database: MASTER_DB
status: IMPLEMENTED_WAVE_2A_AUDITED
version: 1.1.0
---

# superadmin-gyms — Master Domain Backend Architecture

Owns `MASTER_DB.platform_gyms`, append-only `MASTER_DB.platform_gym_lifecycle_events`, tenant DB provisioning state transitions (`Rule 39`), and the Wave 1 deferred foreign key `FK_auth_utm_plat_gyms_gym_id`. Zero `exports:` on aggregator or submodules.

## Sub-Modules

- `gyms-directory/` — CRUD, active `GET /plans` dropdown, stats, `POST /:gymId/email` outbox queueing, Rule 39 provisioning transitions, export & impersonate `Rule 81` stubs (audited Unit 20).
- `gyms-detail/` — `GET /api/v1/superadmin/gym-detail/business-overview` (live `MASTER_DB` reads across `platform_gyms`, lifecycle events, subscriptions, plans, invoices, usage meters, and support tickets; audited Unit 19).
