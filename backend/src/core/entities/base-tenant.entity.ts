// RESPONSIBILITY: Defines BaseTenantEntity adding dual-layer multi-tenancy columns for TENANT_DB entities (Rules 0G, 39, 58).
// FLOW: TENANT_DB entities extend BaseTenantEntity -> TenantAwareRepository auto-filters gymId/branchId/deletedAt.

import { Column } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity';

/**
 * Standard abstract base entity for tenant-owned soft-deletable entities inside TENANT_DB (Rule 58).
 * Pair with TenantAwareRepository to enforce dual-layer multi-tenancy (Rule 0G + Rule 39).
 */
export abstract class BaseTenantEntity extends BaseMasterEntity {
  @Column({
    name: 'gym_id',
    type: 'uuid',
    comment: 'Primary tenant gym identifier derived strictly from verified JWT (Rule 0G).',
  })
  gymId!: string;

  @Column({
    name: 'branch_id',
    type: 'uuid',
    nullable: true,
    comment: 'Optional sub-tenant branch UUID required for BRANCH_SCOPED entities (Rule 0G).',
  })
  branchId!: string | null;
}
