// RESPONSIBILITY: Defines BaseMasterEntity for soft-deletable MASTER_DB tables (Rules 29, 58, 60, 71).
// FLOW: MASTER_DB TypeORM entities extend BaseMasterEntity -> consistent UUID PK & UTC timestamps.

import {
  CreateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Standard abstract base entity for soft-deletable MASTER_DB entities (Rule 58).
 * AI Notes: Never redeclare id/createdAt/updatedAt/deletedAt inconsistently across entities.
 * Immutable tables (events_log, ledger_entries) MUST extend BaseImmutableEntity instead.
 */
export abstract class BaseMasterEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    comment: 'UTC creation timestamp serialized as ISO-8601 (Rule 71).',
  })
  createdAt!: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    comment: 'UTC last-update timestamp maintained by ORM/repository layer.',
  })
  updatedAt!: Date;

  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'timestamptz',
    nullable: true,
    comment: 'Soft-delete UTC timestamp; NULL indicates active record (Rule 29).',
  })
  deletedAt!: Date | null;
}
