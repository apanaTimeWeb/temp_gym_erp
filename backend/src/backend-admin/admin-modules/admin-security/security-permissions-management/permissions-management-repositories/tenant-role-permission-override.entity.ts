// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.tenant_role_permission_overrides (Rules 0G, 39A, 58).
// FLOW: admin-security/security-permissions-management -> TenantRolePermissionOverrideEntity.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Per-tenant RBAC permission overrides keyed logically to MASTER_DB role_code & permission_key. */
@Entity({ name: 'tenant_role_permission_overrides' })
export class TenantRolePermissionOverrideEntity extends BaseTenantEntity {
  @Column({ name: 'role_code', type: 'varchar', length: 40 })
  roleCode!: string;

  @Column({ name: 'permission_key', type: 'varchar', length: 80 })
  permissionKey!: string;

  @Column({ name: 'is_allowed', type: 'boolean', default: true })
  isAllowed!: boolean;
}
