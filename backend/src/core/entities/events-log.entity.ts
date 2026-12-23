// RESPONSIBILITY: Defines append-only events_log entity for zero-overwrite historical analytics (Rule 118).
// FLOW: Critical state transitions -> events_log INSERT only (never UPDATE or DELETE) -> historical analytics queries.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/**
 * Append-only immutable domain event history table powering Rule 118 time-series analytics.
 * Permanently exempt from soft-delete filtering (Rules 29, 58, 110, 118).
 */
@Entity({ name: 'events_log' })
export class EventsLogEntity extends BaseImmutableEntity {
  @Column({
    name: 'event_id',
    type: 'uuid',
    comment: 'Unique UUIDv4 event ID ensuring idempotent log ingestion.',
  })
  eventId!: string;

  @Column({
    name: 'event_name',
    type: 'varchar',
    length: 120,
    comment: '3-part DOMAIN.ENTITY.ACTION name (Rule 50).',
  })
  eventName!: string;

  @Column({
    name: 'event_version',
    type: 'integer',
    default: 1,
    comment: 'Schema version of event payload.',
  })
  eventVersion!: number;

  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Tenant gym UUID (NULL for platform-global events).',
  })
  gymId!: string | null;

  @Column({
    name: 'branch_id',
    type: 'uuid',
    nullable: true,
    comment: 'Branch UUID where applicable.',
  })
  branchId!: string | null;

  @Column({ name: 'aggregate_id', type: 'uuid', comment: 'Entity aggregate root UUID.' })
  aggregateId!: string;

  @Column({ name: 'correlation_id', type: 'uuid', comment: 'Request/job trace correlation UUID.' })
  correlationId!: string;

  @Column({
    name: 'occurred_at',
    type: 'timestamptz',
    comment: 'UTC timestamp when state transition happened.',
  })
  occurredAt!: Date;

  @Column({
    name: 'payload',
    type: 'jsonb',
    comment: 'Immutable versioned analytics event payload snapshot.',
  })
  payload!: Record<string, unknown>;
}
