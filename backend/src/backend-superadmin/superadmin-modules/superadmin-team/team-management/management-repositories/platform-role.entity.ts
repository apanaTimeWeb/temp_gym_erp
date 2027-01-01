// RESPONSIBILITY: Authoritative TypeORM entity for MASTER_DB.platform_roles (Rules 39A, 58, 60, 100).
// FLOW: team-management repositories & catalog seed -> PlatformRoleEntity -> MASTER_DB.platform_roles.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Canonical platform RBAC role definition table. */
@Entity({ name: 'platform_roles' })
export class PlatformRoleEntity extends BaseMasterEntity {
  @Column({ name: 'code', type: 'varchar', length: 40, comment: 'Unique uppercase role code.' })
  code!: string;

  @Column({ name: 'name', type: 'varchar', length: 100, comment: 'Display label for the role.' })
  name!: string;

  @Column({ name: 'scope', type: 'varchar', length: 40, comment: 'Authorization scope label.' })
  scope!: string;

  @Column({
    name: 'is_system',
    type: 'boolean',
    default: true,
    comment: 'True for seeded non-removable system roles.',
  })
  isSystem!: boolean;
}
