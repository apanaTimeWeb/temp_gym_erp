# AI Repair Scope — `admin-gyms/gyms-health-alerts-monitoring`

- **Owned Path:** `backend/src/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring`
- **Read-Only Contract:** `frontend/src/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring`
- **Owned Routes (3):** `GET /api/v1/admin/gym-health-alerts`, `GET /api/v1/admin/gym-health-alerts/summary`, `POST /api/v1/admin/gym-health-alerts/:id/dismiss` (`Idempotency-Key` required)
- **Owned Table (1):** `TENANT_DB.gym_health_alerts` (`GymHealthAlertEntity`, registered at `tenant-entities.registry.ts:97`)
- **Base Migration (untouched):** `1766479620000-AdminGymsHealth-CreateHealthAlertsTable.ts`
- **Additive Forward Migration (#65):** `1766482080000-AdminGymsHealth-AddAlertMetadataAndConstraints.ts`
- **Read-Only Same-DB Join:** `branches` (strictly scoped by `gym_id` + `deleted_at IS NULL`)
- **Host Wiring Updated:** `admin-gyms.module.ts`, `event-registry.constants.ts`, `endpoint-sla.registry.ts`, `tenant-runtime-migrations.registry.ts`
- **Exclusions:** Zero frontend edits, zero sibling module imports/writes, zero Selenium/E2E/API testing.
