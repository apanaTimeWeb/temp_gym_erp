// RESPONSIBILITY: Authoritative immutable entity for MASTER_DB.platform_gym_lifecycle_events (Rules 39, 39A, 58, 115, 118).
// FLOW: gyms-directory write repo -> append-only TenantEvent audit trail linked to platform_gyms.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Append-only lifecycle event ledger (zero updated_at / deleted_at). */
@Entity({ name: 'platform_gym_lifecycle_events' })
export class PlatformGymLifecycleEventEntity extends BaseImmutableEntity {
  @Column({ name: 'gym_id', type: 'uuid', comment: 'FK referencing MASTER_DB.platform_gyms.id' })
  gymId!: string;

  @Column({
    name: 'event_type',
    type: 'varchar',
    length: 64,
    comment: 'Lifecycle transition category (e.g. PROVISIONED, ACCESS_CHANGE)',
  })
  eventType!: string;

  @Column({
    name: 'from_value',
    type: 'varchar',
    length: 120,
    nullable: true,
    comment: 'Previous status or metadata snapshot before transition',
  })
  fromValue!: string | null;

  @Column({
    name: 'to_value',
    type: 'varchar',
    length: 120,
    comment: 'New status or target value recorded by event',
  })
  toValue!: string;

  @Column({
    name: 'reason',
    type: 'varchar',
    length: 200,
    nullable: true,
    comment: 'Optional operator-supplied reason code or summary',
  })
  reason!: string | null;

  @Column({
    name: 'note',
    type: 'varchar',
    length: 500,
    nullable: true,
    comment: 'Optional sanitized internal audit note (zero raw email/body PII)',
  })
  note!: string | null;

  @Column({
    name: 'actor_id',
    type: 'varchar',
    length: 128,
    comment: 'Authenticated actor identifier performing the mutation',
  })
  actorId!: string;

  @Column({
    name: 'actor_name',
    type: 'varchar',
    length: 120,
    comment: 'Actor role or display label at event time',
  })
  actorName!: string;

  @Column({
    name: 'attempt_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional provisioning attempt correlation UUID',
  })
  attemptId!: string | null;
}
