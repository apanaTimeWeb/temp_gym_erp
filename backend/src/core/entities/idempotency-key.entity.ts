// RESPONSIBILITY: Defines durable PostgreSQL idempotency_keys entity for retry-safe mutations (Rule 103).
// FLOW: IdempotencyService checks/locks key + payload hash -> caches final response -> replays with X-Cache: IDEMPOTENCY_HIT.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/** Processing state of a durable idempotency record (Rule 95). */
export enum IdempotencyKeyStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

/**
 * Durable backing table for Rule 103 mutating endpoint idempotency.
 * Unique constraint UQ_idempotency_keys_scope enforces (actor_id, tenant_scope, endpoint, idempotency_key).
 */
@Entity({ name: 'idempotency_keys' })
export class IdempotencyKeyEntity extends BaseImmutableEntity {
  @Column({
    name: 'actor_id',
    type: 'varchar',
    length: 128,
    comment: 'Authenticated actor UUID or "anonymous" for public routes.',
  })
  actorId!: string;

  @Column({
    name: 'tenant_scope',
    type: 'varchar',
    length: 160,
    comment: 'Canonical gym/branch scope key or "MASTER_GLOBAL".',
  })
  tenantScope!: string;

  @Column({
    name: 'endpoint',
    type: 'varchar',
    length: 200,
    comment: 'HTTP method + route template (e.g. POST /api/v1/auth/login).',
  })
  endpoint!: string;

  @Column({
    name: 'idempotency_key',
    type: 'uuid',
    comment: 'Caller-supplied UUIDv4 Idempotency-Key header value.',
  })
  idempotencyKey!: string;

  @Column({
    name: 'request_hash',
    type: 'varchar',
    length: 64,
    comment: 'SHA-256 canonical JSON hash preventing payload reuse.',
  })
  requestHash!: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: IdempotencyKeyStatus,
    enumName: 'idempotency_keys_status_enum',
    default: IdempotencyKeyStatus.IN_PROGRESS,
    comment: 'Execution lifecycle of the idempotent mutation.',
  })
  status!: IdempotencyKeyStatus;

  @Column({
    name: 'response_status_code',
    type: 'integer',
    nullable: true,
    comment: 'HTTP wire status code of completed response.',
  })
  responseStatusCode!: number | null;

  @Column({
    name: 'response_body',
    type: 'jsonb',
    nullable: true,
    comment: 'Complete serialized canonical ApiResponse snapshot.',
  })
  responseBody!: Record<string, unknown> | null;

  @Column({
    name: 'expires_at',
    type: 'timestamptz',
    comment: 'UTC expiry timestamp after which stale keys may be purged.',
  })
  expiresAt!: Date;
}
