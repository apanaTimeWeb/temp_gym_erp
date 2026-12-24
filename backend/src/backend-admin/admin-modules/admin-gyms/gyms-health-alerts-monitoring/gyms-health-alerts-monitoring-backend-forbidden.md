# Gym Health Alerts Monitoring — Forbidden Patterns & Non-Negotiable Guards

- Do NOT serve API data from the frontend route literal `/frontend_admin/admin_gyms/gyms_health_alerts_monitoring` (use `/api/v1/admin/gym-health-alerts`).
- Do NOT write directly to `branches` or sibling tables (read-only join only).
- Do NOT allow cross-gym alert listing or dismissal; always scope by verified JWT `gym_id`.
- Do NOT allow dismissing an already-`RESOLVED` alert silently (must return `409 HEALTH_ALERTS.ALREADY_DISMISSED`).
- Do NOT rewrite base migration `1766479620000-AdminGymsHealth-CreateHealthAlertsTable.ts`.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
