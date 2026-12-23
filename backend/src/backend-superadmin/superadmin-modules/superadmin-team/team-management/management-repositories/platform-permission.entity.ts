// RESPONSIBILITY: Authoritative TypeORM entity for MASTER_DB.platform_permissions (Rules 39A, 58, 60, 100).
// FLOW: team-management repositories & catalog seed -> PlatformPermissionEntity.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Canonical permission key catalog table (e.g. gyms.read, gyms.write). */
@Entity({ name: 'platform_permissions' })
export class PlatformPermissionEntity extends BaseMasterEntity {
  @Column({
    name: 'permission_key',
    type: 'varchar',
    length: 80,
    comment: 'Unique dot-separated permission identifier.',
  })
  permissionKey!: string;

  @Column({
    name: 'description',
    type: 'varchar',
    length: 200,
    comment: 'Human-readable description of granted capability.',
  })
  description!: string;
}
