// RESPONSIBILITY: Pure security & authorization invariants for staff permission mutations (zero ORM/Nest deps).
// FLOW: Orchestrator/Mapper -> domain guards -> prevents self-modification, escalation, and invalid keys.

import {
  PERMISSIONS_CATALOG_KEYS,
  PERMISSIONS_MUTABLE_ROLES,
  type PermissionCatalogKey,
  type PermissionsMutableRoleCode,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';
import {
  AdminPermissionsProtectedRoleException,
  AdminPermissionsSelfModificationForbiddenException,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-exceptions/admin-security-permissions-management.exceptions';

import type { RawStaffTargetRow } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';

const CATALOG_SET: ReadonlySet<string> = new Set(PERMISSIONS_CATALOG_KEYS);
const MUTABLE_ROLE_SET: ReadonlySet<string> = new Set(PERMISSIONS_MUTABLE_ROLES);

/** Returns true strictly when key belongs to the 19-key tenant staff permission catalog. */
export function isSupportedPermissionKey(value: string): value is PermissionCatalogKey {
  return CATALOG_SET.has(value);
}

/** Returns true strictly when role code is one of MANAGER, TRAINER, or RECEPTIONIST. */
export function isMutableStaffRole(value: string): value is PermissionsMutableRoleCode {
  return MUTABLE_ROLE_SET.has(value.toUpperCase());
}

/** Converts a verified role code string to its canonical uppercase enum literal. */
export function normalizeMutableRole(value: string): PermissionsMutableRoleCode | null {
  const upper = value.toUpperCase();
  return MUTABLE_ROLE_SET.has(upper) ? (upper as PermissionsMutableRoleCode) : null;
}

/**
 * Enforces server-authoritative self-modification ban and protected-role escalation guard (ISSUE-230).
 * Must run inside the mutation transaction against the locked target staff row.
 */
export function assertCanMutateStaffPermissions(
  actorUserId: string,
  targetStaff: RawStaffTargetRow,
): PermissionsMutableRoleCode {
  if (
    targetStaff.id === actorUserId ||
    (targetStaff.user_id !== null && targetStaff.user_id === actorUserId)
  ) {
    throw new AdminPermissionsSelfModificationForbiddenException();
  }

  const mutableRole = normalizeMutableRole(targetStaff.role_code);
  if (!mutableRole) {
    throw new AdminPermissionsProtectedRoleException();
  }
  return mutableRole;
}
