// RESPONSIBILITY: Authoritative immutable entity for MASTER_DB.platform_gym_lifecycle_events (Rules 39, 39A, 58, 118).
// FLOW: gyms-directory write repo -> append-only TenantEvent audit trail linked to platform_gyms.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Append-only lifecycle event ledger (zero updated_at / deleted_at). */
@Entity({ name: 'platform_gym_lifecycle_events' })
export class PlatformGymLifecycleEventEntity extends BaseImmutableEntity {
  @Column({ name: 'gym_id', type: 'uuid' })
  gymId!: string;

  @Column({ name: 'event_type', type: 'varchar', length: 64 })
  eventType!: string;

  @Column({ name: 'from_value', type: 'varchar', length: 120, nullable: true })
  fromValue!: string | null;

  @Column({ name: 'to_value', type: 'varchar', length: 120 })
  toValue!: string;

  @Column({ name: 'reason', type: 'varchar', length: 200, nullable: true })
  reason!: string | null;

  @Column({ name: 'note', type: 'varchar', length: 500, nullable: true })
  note!: string | null;

  @Column({ name: 'actor_id', type: 'varchar', length: 128 })
  actorId!: string;

  @Column({ name: 'actor_name', type: 'varchar', length: 120 })
  actorName!: string;

  @Column({ name: 'attempt_id', type: 'uuid', nullable: true })
  attemptId!: string | null;
}
