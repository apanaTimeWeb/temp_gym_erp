// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.auth_push_devices (Rule 123).
// FLOW: Device registration & logout revocation -> AuthPushDeviceEntity -> MASTER_DB.auth_push_devices.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Tenant- and user-scoped mobile push notification token registry (Rule 123). */
@Entity({ name: 'auth_push_devices' })
export class AuthPushDeviceEntity extends BaseMasterEntity {
  @Column({ name: 'user_id', type: 'uuid', comment: 'FK to MASTER_DB.users.id.' })
  userId!: string;

  @Column({ name: 'session_id', type: 'uuid', comment: 'FK to MASTER_DB.auth_device_sessions.id.' })
  sessionId!: string;

  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional tenant gym UUID scope.',
  })
  gymId!: string | null;

  @Column({ name: 'platform', type: 'varchar', length: 20, comment: 'IOS or ANDROID.' })
  platform!: string;

  @Column({
    name: 'app_version',
    type: 'varchar',
    length: 40,
    nullable: true,
    comment: 'Client app version (Rule 120).',
  })
  appVersion!: string | null;

  @Column({ name: 'push_token', type: 'text', comment: 'Provider push notification token.' })
  pushToken!: string;

  @Column({
    name: 'is_active',
    type: 'boolean',
    default: true,
    comment: 'Automatically disabled on logout/revocation/bounce.',
  })
  isActive!: boolean;
}
