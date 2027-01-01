// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.tenant_role_permission_overrides (Rules 0G, 39A, 58).
// FLOW: admin-security/security-permissions-management -> TenantRolePermissionOverrideEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Per-tenant RBAC permission overrides keyed logically to MASTER_DB role_code & permission_key. */
@Entity({ name: 'tenant_role_permission_overrides' })
export class TenantRolePermissionOverrideEntity extends BaseTenantEntity {
  @Column({
    name: 'role_code',
    type: 'varchar',
    length: 40,
    comment: 'Canonical uppercase role code linked logically to MASTER_DB.platform_roles.code.',
  })
  roleCode!: string;

  @Column({
    name: 'permission_key',
    type: 'varchar',
    length: 80,
    comment: 'Permission key from approved 19-key catalog or MASTER_DB.platform_permissions.',
  })
  permissionKey!: string;

  @Column({
    name: 'is_allowed',
    type: 'boolean',
    default: true,
    comment: 'True when tenant grants the permission; false when explicitly revoked.',
  })
  isAllowed!: boolean;
}
