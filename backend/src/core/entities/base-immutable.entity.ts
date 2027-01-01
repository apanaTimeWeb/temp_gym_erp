// RESPONSIBILITY: Defines BaseImmutableEntity without deletedAt for append-only tables (Rules 29, 58, 118, 119).
// FLOW: events_log / ledger_entries extend BaseImmutableEntity -> permanently append-only, zero soft-delete column.

import { CreateDateColumn, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Abstract base entity strictly for immutable append-only records (events_log, ledger_entries).
 * Intentionally omits updatedAt and deletedAt so records can never be soft-deleted or overwritten (Rules 29 & 58).
 */
export abstract class BaseImmutableEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: 'Immutable UTC insertion timestamp serialized as ISO-8601 (Rule 71).',
  })
  createdAt!: Date;
}
