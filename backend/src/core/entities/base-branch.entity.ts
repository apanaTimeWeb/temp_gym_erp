// RESPONSIBILITY: Defines BaseBranchEntity with NOT NULL branch_id for strictly BRANCH_SCOPED TENANT_DB tables (Rules 0G, 39, 58).
// FLOW: 33 BRANCH_SCOPED entities extend BaseBranchEntity -> compile-time & DB guarantee that branch_id is never null.

import { Column } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/**
 * Abstract base entity for strictly BRANCH_SCOPED soft-deletable entities inside TENANT_DB (Rule 58).
 * Guarantees TypeORM metadata and TypeScript types match PostgreSQL `"branch_id" uuid NOT NULL` DDL 1:1.
 */
export abstract class BaseBranchEntity extends BaseMasterEntity {
  @Column({
    name: 'gym_id',
    type: 'uuid',
    comment: 'Primary tenant gym identifier derived strictly from verified JWT (Rule 0G).',
  })
  gymId!: string;

  @Column({
    name: 'branch_id',
    type: 'uuid',
    comment: 'Mandatory sub-tenant branch UUID for BRANCH_SCOPED entities (Rule 0G).',
  })
  branchId!: string;
}
