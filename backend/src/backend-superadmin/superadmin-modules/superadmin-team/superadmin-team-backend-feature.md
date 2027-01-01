---
role: superadmin
domain: superadmin-team
database: MASTER_DB
status: IMPLEMENTED_WAVE_2A
version: 1.0.0
---

# superadmin-team — Master Domain Backend Architecture

Owns `platform_roles`, `platform_permissions`, `platform_role_permissions`, and `platform_team_alert_preferences` in `MASTER_DB`, plus idempotent RBAC permission-catalog sync (`platform-rbac-catalog.seed.ts`, `Rule 0G-B #7`).
