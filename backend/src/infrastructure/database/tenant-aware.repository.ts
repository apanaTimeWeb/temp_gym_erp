// RESPONSIBILITY: Abstract base repository auto-enforcing dual-layer tenant isolation & soft-delete filtering (Rules 0G, 29, 56, 99).
// FLOW: Sub-module Repository extends TenantAwareRepository -> scoped QueryBuilder -> TENANT_DB.

import { IsNull } from 'typeorm';

import type { BaseBranchEntity } from '@/core/entities/base-branch.entity';
import type { BaseTenantEntity } from '@/core/entities/base-tenant.entity';
import type { TenantScopeType } from '@/core/types/tenant-context.types';
import type { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import type { FindOptionsWhere, Repository, SelectQueryBuilder } from 'typeorm';

/**
 * Dual-layer tenant-safe abstract repository (Layer 2 alongside DB-per-tenant Layer 1 — Rule 0G & Rule 39).
 * Automatically injects gymId (+ branchId when BRANCH_SCOPED) and deletedAt IS NULL.
 * Keeps generic persistence save() protected so services MUST invoke named mutation methods (Rule 99).
 */
export abstract class TenantAwareRepository<TEntity extends BaseTenantEntity | BaseBranchEntity> {
  /** Declared scope enforced on every query produced by this repository (Rule 0G). */
  protected abstract readonly scopeType: Extract<TenantScopeType, 'GYM_SCOPED' | 'BRANCH_SCOPED'>;

  constructor(
    protected readonly repo: Repository<TEntity>,
    protected readonly tenantContext: TenantContextService,
  ) {}

  /**
   * Builds the mandatory tenant + soft-delete where predicate from verified AsyncLocalStorage context.
   *
   * @param extra - Optional entity-specific filter criteria merged without overriding tenant columns.
   */
  protected buildScopedWhere(extra: FindOptionsWhere<TEntity> = {}): FindOptionsWhere<TEntity> {
    const gymId = this.tenantContext.getGymId();
    const baseScope: Record<string, unknown> = {
      ...extra,
      gymId,
      deletedAt: IsNull(),
    };

    if (this.scopeType === 'BRANCH_SCOPED') {
      baseScope.branchId = this.tenantContext.getBranchId();
    }
    return baseScope as FindOptionsWhere<TEntity>;
  }

  /**
   * Creates a QueryBuilder pre-bound with mandatory tenant scope and soft-delete exclusion.
   *
   * @param alias - SQL table alias (e.g. "member").
   */
  protected createScopedQueryBuilder(alias: string): SelectQueryBuilder<TEntity> {
    const gymId = this.tenantContext.getGymId();
    const qb = this.repo
      .createQueryBuilder(alias)
      .where(`${alias}.gymId = :tenantGymId`, { tenantGymId: gymId })
      .andWhere(`${alias}.deletedAt IS NULL`);

    if (this.scopeType === 'BRANCH_SCOPED') {
      const branchId = this.tenantContext.getBranchId();
      qb.andWhere(`${alias}.branchId = :tenantBranchId`, { tenantBranchId: branchId });
    }
    return qb;
  }

  /**
   * Protected primitive save preventing services from calling repo.save() directly (Rule 99).
   */
  protected async persistEntity(entity: TEntity): Promise<TEntity> {
    return this.repo.save(entity);
  }
}
