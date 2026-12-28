// RESPONSIBILITY: Gym-scoped read repository for TENANT_DB.workout_plans and active assignment guard checks (Rules 7, 39A, 56, 89).
// FLOW: QueryService/OrchestratorService -> ReadRepository -> TenantDataSourceManagerService -> TENANT_DB (workout_plans, assigned_workout_plans).
import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { AssignedWorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/assigned-workout-plan.entity';
import { WorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';

import type { WorkoutPlanListFilter } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';
import type { EntityManager } from 'typeorm';

@Injectable()
export class ManagerWorkoutPlanManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async findPaginated(
    filter: WorkoutPlanListFilter,
  ): Promise<{ entities: WorkoutPlanEntity[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const qb = ds
      .getRepository(WorkoutPlanEntity)
      .createQueryBuilder('wp')
      .where('wp.gymId = :gymId', { gymId: filter.gymId })
      .andWhere('wp.deletedAt IS NULL');

    if (filter.level) {
      qb.andWhere('wp.level = :level', { level: filter.level });
    }
    if (filter.search && filter.search.trim().length > 0) {
      qb.andWhere(
        '(wp.title ILIKE :q OR COALESCE(wp.goal, \'\') ILIKE :q OR wp.duration ILIKE :q OR wp.tags::text ILIKE :q)',
        { q: `%${filter.search.trim()}%` },
      );
    }

    const total = await qb.getCount();
    const entities = await qb
      .orderBy('wp.createdAt', 'DESC')
      .addOrderBy('wp.id', 'DESC')
      .skip((filter.page - 1) * filter.limit)
      .take(filter.limit)
      .getMany();
    return { entities, total };
  }

  async findById(
    gymId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<WorkoutPlanEntity | null> {
    const runner = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource());
    return runner.getRepository(WorkoutPlanEntity).findOne({ where: { id, gymId } });
  }

  async countActiveAssignments(
    gymId: string,
    workoutPlanId: string,
    manager: EntityManager,
  ): Promise<number> {
    return manager.getRepository(AssignedWorkoutPlanEntity).count({
      where: { gymId, workoutPlanId },
    });
  }
}
