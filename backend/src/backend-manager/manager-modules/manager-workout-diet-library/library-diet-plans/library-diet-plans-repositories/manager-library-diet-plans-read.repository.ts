// RESPONSIBILITY: Gym-scoped read repository for TENANT_DB.diet_plans and active assignment guard checks (Rules 7, 39A, 56, 89).
// FLOW: QueryService/OrchestratorService -> ReadRepository -> TenantDataSourceManagerService -> TENANT_DB (diet_plans, assigned_diet_plans).
import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { AssignedDietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/assigned-diet-plan.entity';
import { DietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/diet-plan.entity';

import type { DietPlanListFilter } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';
import type { EntityManager } from 'typeorm';

@Injectable()
export class ManagerLibraryDietPlansReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async findPaginated(
    filter: DietPlanListFilter,
  ): Promise<{ entities: DietPlanEntity[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const qb = ds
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
        '(dp.title ILIKE :q OR dp.goal ILIKE :q OR COALESCE(dp.description, \'\') ILIKE :q OR dp.planJson::text ILIKE :q)',
        { q: `%${filter.search.trim()}%` },
      );
    }

    const total = await qb.getCount();
    const entities = await qb
      .orderBy('dp.createdAt', 'DESC')
      .addOrderBy('dp.id', 'DESC')
      .skip((filter.page - 1) * filter.limit)
      .take(filter.limit)
      .getMany();
    return { entities, total };
  }

  async findById(
    gymId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<DietPlanEntity | null> {
    const runner = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource());
    return runner.getRepository(DietPlanEntity).findOne({
      where: { id, gymId, deletedAt: IsNull() },
    });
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
