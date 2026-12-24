// RESPONSIBILITY: Pure mapper merging MASTER_DB role defaults with TENANT_DB overrides (Rules 39B, 95).
// FLOW: Repositories -> mapper -> QueryService/Orchestrator -> canonical uppercase wire arrays.

import { normalizeMutableRole } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-domain/admin-security-permissions-management.domain';

import type { PermissionsMutableRoleCode } from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';
import type {
  RawCatalogRolePermissionRow,
  RawRoleOverrideRow,
  RawSingleStaffOverrideRow,
  RawStaffOverrideJoinedRow,
  RolePermissionsWire,
  StaffOverrideWire,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-types/admin-security-permissions-management.types';

/** Merges MASTER_DB role defaults with TENANT_DB role-level overrides (zero fabricated defaults). */
export function mapRolePermissionsMatrix(
  catalogRows: readonly RawCatalogRolePermissionRow[],
  tenantRoleOverrides: readonly RawRoleOverrideRow[],
): RolePermissionsWire[] {
  const byRole = new Map<PermissionsMutableRoleCode, Record<string, boolean>>();

  for (const row of catalogRows) {
    const role = normalizeMutableRole(row.role_code);
    if (!role) continue;
    const map = byRole.get(role) ?? {};
    map[row.permission_key] = Boolean(row.is_granted);
    byRole.set(role, map);
  }

  for (const override of tenantRoleOverrides) {
    const role = normalizeMutableRole(override.role_code);
    if (!role) continue;
    const map = byRole.get(role) ?? {};
    map[override.permission_key] = Boolean(override.is_allowed);
    byRole.set(role, map);
  }

  return Array.from(byRole.entries()).map(([role, permissions]) => ({ role, permissions }));
}

/** Groups joined staff override rows by staff member using canonical uppercase role codes (Rule 95). */
export function mapStaffOverridesList(
  rows: readonly RawStaffOverrideJoinedRow[],
): StaffOverrideWire[] {
  const byStaff = new Map<string, StaffOverrideWire>();

  for (const row of rows) {
    const role = normalizeMutableRole(row.role_code);
    if (!role) continue;
    const existing = byStaff.get(row.staff_id);
    if (existing) {
      existing.overrides[row.permission_key] = Boolean(row.is_allowed);
    } else {
      byStaff.set(row.staff_id, {
        staffId: row.staff_id,
        staffName: row.staff_name,
        role,
        overrides: { [row.permission_key]: Boolean(row.is_allowed) },
      });
    }
  }

  return Array.from(byStaff.values());
}

/** Converts single-staff override DB rows into a flat permission-key boolean map. */
export function mapSingleStaffOverridesMap(
  rows: readonly RawSingleStaffOverrideRow[],
): Record<string, boolean> {
  const overrides: Record<string, boolean> = {};
  for (const row of rows) {
    overrides[row.permission_key] = Boolean(row.is_allowed);
  }
  return overrides;
}
