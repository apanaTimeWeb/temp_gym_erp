// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.platform_superadmin_profiles (Rules 39A, 58, 60, 66).
// FLOW: account-profile-overview repositories -> PlatformSuperadminProfileEntity -> MASTER_DB.platform_superadmin_profiles.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/**
 * Superadmin personal preference extension table stored in MASTER_DB (PLATFORM_SCOPED).
 * Keeps MASTER_DB.users owned exclusively by backend-auth/auth-login (Rule 39A).
 */
@Entity({ name: 'platform_superadmin_profiles' })
export class PlatformSuperadminProfileEntity extends BaseMasterEntity {
  @Column({ name: 'user_id', type: 'uuid', comment: 'FK to MASTER_DB.users.id.' })
  userId!: string;

  @Column({
    name: 'timezone',
    type: 'varchar',
    length: 64,
    default: 'Asia/Kolkata',
    comment: 'Preferred IANA timezone for display and scheduling.',
  })
  timezone!: string;

  @Column({
    name: 'language',
    type: 'varchar',
    length: 8,
    default: 'en',
    comment: 'Preferred UI locale code (en or hi — Rule 107).',
  })
  language!: string;

  @Column({
    name: 'avatar_url',
    type: 'text',
    nullable: true,
    comment: 'Optional verified avatar image URL (never raw binary).',
  })
  avatarUrl!: string | null;
}
