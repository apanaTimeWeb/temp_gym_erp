// RESPONSIBILITY: Authoritative TypeORM entity for MASTER_DB.platform_role_permissions junction (Rules 39A, 58, 60, 100).
// FLOW: team-management repositories -> PlatformRolePermissionEntity.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Immutable role-to-permission binding table. */
@Entity({ name: 'platform_role_permissions' })
export class PlatformRolePermissionEntity extends BaseImmutableEntity {
  @Column({ name: 'role_id', type: 'uuid', comment: 'FK to MASTER_DB.platform_roles.id.' })
  roleId!: string;

  @Column({
    name: 'permission_id',
    type: 'uuid',
    comment: 'FK to MASTER_DB.platform_permissions.id.',
  })
  permissionId!: string;
}
