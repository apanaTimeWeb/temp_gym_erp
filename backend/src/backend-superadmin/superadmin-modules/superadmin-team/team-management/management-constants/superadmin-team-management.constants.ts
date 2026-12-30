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
  { code: 'RECEPTIONIST', name: 'Front Desk Receptionist', scope: 'BRANCH_SCOPED' },
] as const;

/** Canonical baseline permission catalog keys synchronized idempotently (Rule 0G-B #7, FCR-012). */
export const PLATFORM_PERMISSION_CATALOG = [
  { key: 'gyms.read', description: 'Read platform gyms directory and detail overviews' },
  { key: 'gyms.write', description: 'Create, update, suspend, and transition gym tenants' },
  { key: 'team.read', description: 'View platform team members, roles, and alert preferences' },
  { key: 'team.alerts.write', description: 'Toggle platform operational alert preferences' },
  { key: 'members.view', description: 'View tenant members directory and profiles' },
  { key: 'members.create', description: 'Create tenant member records' },
  { key: 'members.edit', description: 'Edit tenant member profiles and memberships' },
  { key: 'members.delete', description: 'Deactivate or remove tenant member records' },
  { key: 'finance.view', description: 'View tenant finance dashboards, payments, and summaries' },
  { key: 'finance.collect', description: 'Collect member fee payments and receipts' },
  { key: 'finance.expenses', description: 'Manage and record tenant operational expenses' },
  { key: 'finance.refunds', description: 'Process payment refunds and reversals' },
  { key: 'hr.view', description: 'View tenant staff directory and HR summaries' },
  { key: 'hr.manage', description: 'Manage tenant staff profiles and assignments' },
  { key: 'hr.payroll', description: 'Manage tenant staff payroll, advances, and dues' },
  { key: 'attendance.view', description: 'View member and staff attendance records' },
  { key: 'attendance.mark', description: 'Mark or update member and staff attendance' },
  { key: 'reports.view', description: 'View tenant operational and financial reports' },
  { key: 'reports.export', description: 'Request asynchronous report data exports' },
  { key: 'settings.view', description: 'View tenant gym settings and integrations' },
  { key: 'settings.edit', description: 'Update tenant gym settings and integrations' },
  { key: 'store.view', description: 'View branch retail store catalog and orders' },
  { key: 'store.manage', description: 'Manage branch retail store products and orders' },
  { key: 'manager.access', description: 'Access the branch manager operational workspace' },
  { key: 'trainer.view', description: 'Access the trainer coaching workspace' },
] as const;

/** Baseline verified workspace-entry grants per system role (Rule 83 — least privilege). */
export const PLATFORM_ROLE_PERMISSION_GRANTS: ReadonlyArray<{
  readonly roleCode: string;
  readonly permissionKeys: readonly string[];
}> = [
  { roleCode: 'MANAGER', permissionKeys: ['manager.access'] },
  { roleCode: 'TRAINER', permissionKeys: ['trainer.view'] },
];
