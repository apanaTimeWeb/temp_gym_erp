// RESPONSIBILITY: Defines immutable audit_logs entity tracking who mutated what and when (Rule 30).
// FLOW: Repository/Orchestrator mutation layer -> sanitized audit record -> append-only audit_logs table.

import { Column, Entity } from 'typeorm';

import { BaseImmutableEntity } from '@/core/entities/base-immutable.entity';

/**
 * Platform-wide immutable audit trail table (Rule 30).
 * Sensitive PII, passwords, tokens, and secrets MUST be scrubbed prior to persisting old_value / new_value.
 */
@Entity({ name: 'audit_logs' })
export class AuditLogEntity extends BaseImmutableEntity {
  @Column({
    name: 'gym_id',
    type: 'uuid',
    nullable: true,
    comment: 'Originating gym UUID (NULL for master/platform events).',
  })
  gymId!: string | null;

  @Column({
    name: 'branch_id',
    type: 'uuid',
    nullable: true,
    comment: 'Originating branch UUID where applicable.',
  })
  branchId!: string | null;

  @Column({
    name: 'actor_id',
    type: 'varchar',
    length: 128,
    comment: 'UUID of acting user or system worker.',
  })
  actorId!: string;

  @Column({
    name: 'actor_role',
    type: 'varchar',
    length: 64,
    comment: 'Role enum snapshot of actor at mutation time.',
  })
  actorRole!: string;

  @Column({
    name: 'action',
    type: 'varchar',
    length: 120,
    comment: 'Standardized mutation action (e.g. AUTH.SESSION.REVOKED).',
  })
  action!: string;

  @Column({
    name: 'entity_type',
    type: 'varchar',
    length: 100,
    comment: 'Target table/aggregate name.',
  })
  entityType!: string;

  @Column({ name: 'entity_id', type: 'varchar', length: 128, comment: 'Target record identifier.' })
  entityId!: string;

  @Column({
    name: 'old_value',
    type: 'jsonb',
    nullable: true,
    comment: 'Redacted pre-mutation snapshot (zero secrets/PII).',
  })
  oldValue!: Record<string, unknown> | null;

  @Column({
    name: 'new_value',
    type: 'jsonb',
    nullable: true,
    comment: 'Redacted post-mutation snapshot (zero secrets/PII).',
  })
  newValue!: Record<string, unknown> | null;

  @Column({
    name: 'correlation_id',
    type: 'uuid',
    nullable: true,
    comment: 'Originating request/job trace UUID (Rule 14).',
  })
  correlationId!: string | null;

  @Column({
    name: 'ip_address',
    type: 'varchar',
    length: 64,
    nullable: true,
    comment: 'Caller IP address snapshot when HTTP-initiated.',
  })
  ipAddress!: string | null;
}
