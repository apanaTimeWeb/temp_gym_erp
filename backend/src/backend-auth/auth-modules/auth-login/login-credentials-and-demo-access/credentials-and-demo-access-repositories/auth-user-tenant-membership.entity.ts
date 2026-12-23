// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.auth_user_tenant_memberships (Rules 0G, 39, 39A, 58, 95).
// FLOW: auth-login verifies multi-gym/branch role access -> compact JWT claims (Rule 52).

import { Column, Entity } from 'typeorm';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/**
 * Multi-gym / multi-branch authorization binding for global MASTER_DB users.
 * Note: FK to platform_gyms is added in Wave 2 migration once platform_gyms exists.
 */
@Entity({ name: 'auth_user_tenant_memberships' })
export class AuthUserTenantMembershipEntity extends BaseMasterEntity {
  @Column({ name: 'user_id', type: 'uuid', comment: 'FK to MASTER_DB.users.id.' })
  userId!: string;

  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Tenant gym UUID (NULL for SUPERADMIN).',
  })
  gymId!: string | null;

  @Column({
    name: 'branch_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional primary branch UUID.',
  })
  branchId!: string | null;

  @Column({
    name: 'role',
    type: 'enum',
    enum: UserRole,
    enumName: 'auth_user_role_enum',
    comment: 'Authorized ERP role enum (Rule 83 & 95).',
  })
  role!: UserRole;

  @Column({
    name: 'perm_version',
    type: 'integer',
    default: 1,
    comment: 'Monotonic version for instant JWT/RBAC cache revocation.',
  })
  permVersion!: number;

  @Column({
    name: 'is_primary',
    type: 'boolean',
    default: false,
    comment: 'Default workspace selected on login.',
  })
  isPrimary!: boolean;

  @Column({
    name: 'is_active',
    type: 'boolean',
    default: true,
    comment: 'Whether this workspace binding is active.',
  })
  isActive!: boolean;
}
