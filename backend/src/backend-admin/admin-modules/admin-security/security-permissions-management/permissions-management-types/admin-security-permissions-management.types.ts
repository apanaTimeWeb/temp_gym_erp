// RESPONSIBILITY: Declares pure TypeScript domain, persistence, and wire contracts for security-permissions-management.
// FLOW: Repositories -> mappers -> services -> controllers using shared local types.

import type {
  PermissionCatalogKey,
  PermissionsMutableRoleCode,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';

/** Single role-default permissions matrix entry (Rule 95 canonical uppercase role). */
export interface RolePermissionsWire {
  role: PermissionsMutableRoleCode;
  permissions: Record<string, boolean>;
}

/** Single staff-level permission overrides entry (Rule 95 canonical uppercase role). */
export interface StaffOverrideWire {
  staffId: string;
  staffName: string;
  role: PermissionsMutableRoleCode;
  overrides: Record<string, boolean>;
}

/** Raw role-permission row read from MASTER_DB. */
export interface RawCatalogRolePermissionRow {
  role_code: string;
  permission_key: string;
  is_granted: boolean;
}

/** Raw role-level override row read from TENANT_DB.tenant_role_permission_overrides. */
export interface RawRoleOverrideRow {
  role_code: string;
  permission_key: string;
  is_allowed: boolean;
}

/** Raw staff override joined with TENANT_DB.staff metadata. */
export interface RawStaffOverrideJoinedRow {
  staff_id: string;
  staff_name: string;
  role_code: string;
  permission_key: string;
  is_allowed: boolean;
}

/** Raw staff record snapshot locked during permission mutations (read-only on sibling staff table). */
export interface RawStaffTargetRow {
  id: string;
  gym_id: string;
  primary_branch_id: string | null;
  user_id: string | null;
  full_name: string;
  role_code: string;
  status: string;
}

/** Raw single-staff override row returned after lock/read. */
export interface RawSingleStaffOverrideRow {
  permission_key: string;
  is_allowed: boolean;
}

/** Validated mutation payload for PATCH /api/v1/admin/permissions/:staffId. */
export interface StaffPermissionUpdateInput {
  permission: PermissionCatalogKey;
  enabled: boolean;
}

/** Idempotent mutation response envelope matching host ApiSuccess<T> contract. */
export interface IdempotentPermissionsResult<T> {
  replayed: boolean;
  statusCode: number;
  body: {
    success: true;
    message: string;
    data: T;
    requestId: string;
  };
}
