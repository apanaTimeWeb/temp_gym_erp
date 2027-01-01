// RESPONSIBILITY: Defines the durable transactional outbox table entity preventing dual-write event loss (Rule 8 Edge Case A.1).
// FLOW: UnitOfWork writes domain mutation + EventsOutboxEntity -> OutboxRelayService publishes to Redis Streams -> marks PUBLISHED.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Delivery lifecycle states for events_outbox records (Rule 95). */
export enum OutboxEventStatus {
  PENDING = 'PENDING',
  PUBLISHED = 'PUBLISHED',
  FAILED = 'FAILED',
}

/**
 * Transactional outbox table storing the canonical 8-field domain event envelope atomically with mutations.
 * Authoritative owner: src/core/database/migrations/ (Rule 39A).
 */
@Entity({ name: 'events_outbox' })
export class EventsOutboxEntity extends BaseImmutableEntity {
  @Column({
    name: 'event_id',
    type: 'uuid',
    comment: 'Unique UUIDv4 event identifier for idempotent consumption.',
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
    comment: 'Monotonic event payload schema version.',
  })
  eventVersion!: number;

  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional tenant gym UUID for scoped events.',
  })
  gymId!: string | null;

  @Column({
    name: 'branch_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional branch UUID for branch-scoped events.',
  })
  branchId!: string | null;

  @Column({ name: 'aggregate_id', type: 'uuid', comment: 'Primary aggregate root entity UUID.' })
  aggregateId!: string;

  @Column({
    name: 'correlation_id',
    type: 'uuid',
    comment: 'Request/job trace correlation UUID (Rule 14).',
  })
  correlationId!: string;

  @Column({
    name: 'occurred_at',
    type: 'timestamptz',
    comment: 'UTC ISO-8601 timestamp when mutation occurred.',
  })
  occurredAt!: Date;

  @Column({
    name: 'payload',
    type: 'jsonb',
    comment: 'Versioned opaque event payload JSON (no raw secrets).',
  })
  payload!: Record<string, unknown>;

  @Column({
    name: 'status',
    type: 'enum',
    enum: OutboxEventStatus,
    enumName: 'events_outbox_status_enum',
    default: OutboxEventStatus.PENDING,
    comment: 'Relay publish status.',
  })
  status!: OutboxEventStatus;

  @Column({
    name: 'attempts',
    type: 'integer',
    default: 0,
    comment: 'Number of relay publish attempts.',
  })
  attempts!: number;

  @Column({
    name: 'published_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'UTC timestamp once Redis Streams acknowledged.',
  })
  publishedAt!: Date | null;

  @Column({
    name: 'last_error',
    type: 'text',
    nullable: true,
    comment: 'Sanitized last relay error message.',
  })
  lastError!: string | null;
}
