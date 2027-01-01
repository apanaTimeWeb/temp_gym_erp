// RESPONSIBILITY: Owns authoritative TypeORM entity for TENANT_DB.tenant_staff_permission_overrides (Rules 0G, 39A, 58, 115).
// FLOW: admin-security/security-permissions-management -> TenantStaffPermissionOverrideEntity -> TENANT_DB.

import { Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity';

/** Per-staff RBAC permission override row with same-DB FK to TENANT_DB.staff(id). */
@Entity({ name: 'tenant_staff_permission_overrides' })
export class TenantStaffPermissionOverrideEntity extends BaseTenantEntity {
  @Column({
    name: 'staff_id',
    type: 'uuid',
    comment: 'Same-DB foreign key referencing TENANT_DB.staff.id (ON DELETE RESTRICT).',
  })
  staffId!: string;

  @Column({
    name: 'permission_key',
    type: 'varchar',
    length: 80,
    comment: 'Supported permission catalog key (strictly excluding superadmin permissions).',
  })
  permissionKey!: string;

  @Column({
    name: 'is_allowed',
    type: 'boolean',
    default: true,
    comment: 'Explicit per-staff allow/deny override flag over role default.',
  })
  isAllowed!: boolean;

  @Column({
    name: 'updated_by',
    type: 'varchar',
    length: 128,
    comment: 'Acting admin user UUID recorded for accountability and audit parity.',
  })
  updatedBy!: string;
}
