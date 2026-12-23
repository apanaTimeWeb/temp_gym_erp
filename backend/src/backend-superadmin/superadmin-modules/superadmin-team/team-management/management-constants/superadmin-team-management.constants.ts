// RESPONSIBILITY: Owns constants, events, error codes, and RBAC catalog baseline for team-management (Rules 0G-B #7, 50, 64).
// FLOW: Entities, seed helper, exceptions, and orchestrator -> local team-management constants.

/** Local durable event names aggregated into src/core/event-registry.constants.ts (Rule 50). */
export const SUPERADMIN_TEAM_EVENTS = {
  ALERT_PREFERENCES_UPDATED: 'SUPERADMIN.TEAM.ALERT_PREFERENCES_UPDATED',
} as const;

/** Local error codes following 3-part DOMAIN.ENTITY.REASON convention (Rule 64). */
export const SUPERADMIN_TEAM_ERROR_CODES = {
  UNAUTHENTICATED: 'TEAM.AUTH.REQUIRED',
  DUPLICATE_ALERT_NAME: 'SUPERADMIN.TEAM.DUPLICATE_ALERT_NAME',
  ALERT_NOT_FOUND: 'SUPERADMIN.TEAM.ALERT_NOT_FOUND',
} as const;

/** Bounded batch limit for alert preference updates. */
export const SUPERADMIN_TEAM_LIMITS = {
  MAX_ALERT_PREFERENCES_BATCH: 100,
} as const;

/** Canonical system RBAC roles seeded idempotently (Rule 0G-B #7 — zero fake users). */
export const PLATFORM_ROLE_CATALOG = [
  { code: 'SUPERADMIN', name: 'Platform Superadmin', scope: 'MASTER_GLOBAL' },
  { code: 'ADMIN', name: 'Gym Admin', scope: 'TENANT_SCOPED' },
  { code: 'MANAGER', name: 'Branch Manager', scope: 'BRANCH_SCOPED' },
  { code: 'TRAINER', name: 'Floor Trainer', scope: 'SELF_SCOPED' },
] as const;

/** Canonical baseline permission catalog keys synchronized idempotently (Rule 0G-B #7). */
export const PLATFORM_PERMISSION_CATALOG = [
  { key: 'gyms.read', description: 'Read platform gyms directory and detail overviews' },
  { key: 'gyms.write', description: 'Create, update, suspend, and transition gym tenants' },
  { key: 'team.read', description: 'View platform team members, roles, and alert preferences' },
  { key: 'team.alerts.write', description: 'Toggle platform operational alert preferences' },
] as const;
