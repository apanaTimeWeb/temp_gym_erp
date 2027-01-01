// RESPONSIBILITY: Owns constants, 19-key permission catalog, events, error codes, and cache keys (Rules 50, 64, 95, 107).
// FLOW: DTOs, domain, repositories, services, and controllers -> local permissions-management constants.

/** Canonical mutable tenant staff roles permitted in Admin Permissions UI (Rule 95 uppercase). */
export const PERMISSIONS_MUTABLE_ROLES = ['MANAGER', 'TRAINER', 'RECEPTIONIST'] as const;

/** Union of mutable staff role codes. */
export type PermissionsMutableRoleCode = (typeof PERMISSIONS_MUTABLE_ROLES)[number];

/** Canonical 19-key catalog matching frontend PERMISSION_FEATURES (zero superadmin keys allowed). */
export const PERMISSIONS_CATALOG_KEYS = [
  'members.view',
  'members.create',
  'members.edit',
  'members.delete',
  'finance.view',
  'finance.collect',
  'finance.expenses',
  'finance.refunds',
  'hr.view',
  'hr.manage',
  'hr.payroll',
  'attendance.view',
  'attendance.mark',
  'reports.view',
  'reports.export',
  'settings.view',
  'settings.edit',
  'store.view',
  'store.manage',
] as const;

/** Union of allowed catalog permission keys. */
export type PermissionCatalogKey = (typeof PERMISSIONS_CATALOG_KEYS)[number];

/** Local durable domain event names aggregated in src/core/event-registry.constants.ts (Rule 50). */
export const PERMISSIONS_MANAGEMENT_EVENTS = {
  STAFF_OVERRIDE_UPDATED: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED',
  STAFF_RESET: 'PERMISSIONS.STAFF.RESET',
} as const;

/** Audit entity type written to TENANT_DB.audit_logs (Rule 30). */
export const PERMISSIONS_AUDIT_ENTITY_TYPE = 'tenant_staff_permission_overrides';

/** Local 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const PERMISSIONS_ERROR_CODES = {
  UNAUTHENTICATED: 'PERMISSIONS.AUTH.REQUIRED',
  INVALID_STAFF_ID: 'PERMISSIONS.STAFF.INVALID_ID',
  STAFF_NOT_FOUND: 'PERMISSIONS.STAFF.NOT_FOUND',
  SELF_MODIFICATION_FORBIDDEN: 'PERMISSIONS.SELF.MODIFICATION_FORBIDDEN',
  PROTECTED_ROLE_FORBIDDEN: 'PERMISSIONS.ROLE.PROTECTED',
  UNSUPPORTED_PERMISSION: 'PERMISSIONS.KEY.UNSUPPORTED',
  QUERY_FAILED: 'PERMISSIONS.QUERY.FAILED',
  UPDATE_FAILED: 'PERMISSIONS.UPDATE.FAILED',
} as const;

/** Local i18n keys matching permissions-management-locales/{en,hi} JSON bundles (Rule 107). */
export const PERMISSIONS_I18N_KEYS = {
  ROLE_DEFAULTS_LOADED: 'messages.security_permissions_management.roleDefaultsLoaded',
  OVERRIDES_LOADED: 'messages.security_permissions_management.overridesLoaded',
  OVERRIDE_UPDATED: 'messages.security_permissions_management.overrideUpdated',
  OVERRIDES_RESET: 'messages.security_permissions_management.overridesReset',
  UNAUTHENTICATED: 'errors.security_permissions_management.unauthenticated',
  INVALID_STAFF_ID: 'errors.security_permissions_management.invalidStaffId',
  STAFF_NOT_FOUND: 'errors.security_permissions_management.staffNotFound',
  SELF_MODIFICATION_FORBIDDEN: 'errors.security_permissions_management.selfModificationForbidden',
  PROTECTED_ROLE_FORBIDDEN: 'errors.security_permissions_management.protectedRoleForbidden',
  UNSUPPORTED_PERMISSION: 'errors.security_permissions_management.unsupportedPermission',
  QUERY_FAILED: 'errors.security_permissions_management.queryFailed',
  UPDATE_FAILED: 'errors.security_permissions_management.updateFailed',
} as const;

/** Redis cache namespace and TTL (matches FE 5-minute staleTime — Rule 106). */
export const PERMISSIONS_CACHE_CONFIG = {
  NAMESPACE: 'admin:security-permissions-management',
  KEY_ROLE_DEFAULTS: 'role-defaults',
  KEY_STAFF_OVERRIDES: 'staff-overrides',
  TTL_SECONDS: 300,
} as const;
