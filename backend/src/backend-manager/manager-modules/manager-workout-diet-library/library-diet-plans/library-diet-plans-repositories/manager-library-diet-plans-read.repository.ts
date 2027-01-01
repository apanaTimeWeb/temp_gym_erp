// RESPONSIBILITY: Gym-scoped read repository for TENANT_DB.diet_plans and active assignment guard checks (Rules 7, 39A, 56, 63, 89).
// FLOW: QueryService/OrchestratorService -> ReadRepository -> single bounded QueryRunner -> TENANT_DB (diet_plans, assigned_diet_plans).
import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { escapeDietLikePattern } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-domain/manager-library-diet-plans.domain';
import { AssignedDietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/assigned-diet-plan.entity';
import { DietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/diet-plan.entity';

import type { DietPlanListFilter } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';
import type { EntityManager, QueryRunner } from 'typeorm';

@Injectable()
export class ManagerLibraryDietPlansReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (runner: QueryRunner) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work(runner);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async findPaginated(
    filter: DietPlanListFilter,
  ): Promise<{ entities: DietPlanEntity[]; total: number }> {
    return this.withRunner(async (runner) => {
      const qb = runner.manager
        .getRepository(DietPlanEntity)
        .createQueryBuilder('dp')
        .where('dp.gymId = :gymId', { gymId: filter.gymId })
        .andWhere('dp.deletedAt IS NULL');

      if (filter.goal) {
        qb.andWhere('LOWER(dp.goal) = LOWER(:goal)', { goal: filter.goal });
      }
      if (filter.deletionRequested !== undefined) {
        qb.andWhere('dp.deletionRequested = :delReq', { delReq: filter.deletionRequested });
      }
      if (filter.search && filter.search.trim().length > 0) {
        qb.andWhere(
          "(dp.title ILIKE :q ESCAPE '\\' OR dp.goal ILIKE :q ESCAPE '\\' OR COALESCE(dp.description, '') ILIKE :q ESCAPE '\\' OR dp.planJson::text ILIKE :q ESCAPE '\\')",
          { q: `%${escapeDietLikePattern(filter.search.trim())}%` },
        );
      }

      const total = await qb.getCount();
      if (total === 0) return { entities: [], total: 0 };
      const entities = await qb
        .orderBy('dp.createdAt', 'DESC')
        .addOrderBy('dp.id', 'DESC')
        .skip((filter.page - 1) * filter.limit)
        .take(filter.limit)
        .getMany();
      return { entities, total };
    });
  }

  async findById(
    gymId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<DietPlanEntity | null> {
    if (manager) {
      return manager.getRepository(DietPlanEntity).findOne({ where: { id, gymId, deletedAt: IsNull() } });
    }
    return this.withRunner((runner) =>
      runner.manager.getRepository(DietPlanEntity).findOne({ where: { id, gymId, deletedAt: IsNull() } }),
    );
  }

  async countActiveAssignments(
    gymId: string,
    dietPlanId: string,
    manager: EntityManager,
  ): Promise<number> {
    return manager.getRepository(AssignedDietPlanEntity).count({
      where: { gymId, dietPlanId, deletedAt: IsNull() },
    });
  }
}
