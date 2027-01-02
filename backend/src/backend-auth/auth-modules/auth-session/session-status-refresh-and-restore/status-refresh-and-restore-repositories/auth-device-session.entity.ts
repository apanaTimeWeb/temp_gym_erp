// RESPONSIBILITY: Owns authoritative TypeORM entity for MASTER_DB.auth_device_sessions (Rules 39A, 52, 58, 60, 66).
// FLOW: auth-session repositories -> AuthDeviceSessionEntity -> MASTER_DB.auth_device_sessions.

import { Column, Entity } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/** Authoritative owner: auth-session/session-status-refresh-and-restore (Rule 39A). */
@Entity({ name: 'auth_device_sessions' })
export class AuthDeviceSessionEntity extends BaseMasterEntity {
  @Column({ name: 'user_id', type: 'uuid', comment: 'FK to MASTER_DB.users.id.' })
  userId!: string;

  @Column({
    name: 'device_label',
    type: 'varchar',
    length: 120,
    nullable: true,
    comment: 'Optional human-readable device name.',
  })
  deviceLabel!: string | null;

  @Column({
    name: 'platform',
    type: 'varchar',
    length: 20,
    default: 'WEB',
    comment: 'Client platform (WEB, IOS, ANDROID).',
  })
  platform!: string;

  @Column({
    name: 'app_version',
    type: 'varchar',
    length: 40,
    nullable: true,
    comment: 'Observability-only mobile version (Rule 120).',
  })
  appVersion!: string | null;

  @Column({
    name: 'ip_address',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: 'IP snapshot recorded at login.',
  })
  ipAddress!: string | null;

  @Column({
    name: 'revoked_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp when session was revoked.',
  })
  revokedAt!: Date | null;

  @Column({
    name: 'active_gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Last explicitly selected gym context for this device session (preserves switch across refresh).',
  })
  activeGymId!: string | null;

  @Column({
    name: 'active_branch_id',
    type: 'uuid',
    nullable: true,
    comment: 'Last explicitly selected branch context for this device session.',
  })
  activeBranchId!: string | null;

  @Column({
    name: 'active_role',
    type: 'varchar',
    length: 32,
    nullable: true,
    comment: 'Active ERP role bound to the selected gym membership.',
  })
  activeRole!: string | null;
}
