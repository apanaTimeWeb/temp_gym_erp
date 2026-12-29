// RESPONSIBILITY: Gym-scoped read repository for TENANT_DB.workout_plans and active assignment guard checks (Rules 7, 39A, 56, 63, 89).
// FLOW: QueryService/OrchestratorService -> ReadRepository -> single bounded QueryRunner -> TENANT_DB (workout_plans, assigned_workout_plans).
import { Injectable } from '@nestjs/common';

import { IsNull } from 'typeorm';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { escapeWorkoutPlanLikePattern } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-domain/manager-workout-plan-management.domain';
import { AssignedWorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/assigned-workout-plan.entity';
import { WorkoutPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';

import type { WorkoutPlanListFilter } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';
import type { EntityManager, QueryRunner } from 'typeorm';

@Injectable()
export class ManagerWorkoutPlanManagementReadRepository {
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
    filter: WorkoutPlanListFilter,
  ): Promise<{ entities: WorkoutPlanEntity[]; total: number }> {
    return this.withRunner(async (runner) => {
      const qb = runner.manager
        .getRepository(WorkoutPlanEntity)
        .createQueryBuilder('wp')
        .where('wp.gymId = :gymId', { gymId: filter.gymId })
        .andWhere('wp.deletedAt IS NULL');

      if (filter.level) {
        qb.andWhere('wp.level = :level', { level: filter.level });
      }
      if (filter.search && filter.search.trim().length > 0) {
        qb.andWhere(
          "(wp.title ILIKE :q ESCAPE '\\' OR COALESCE(wp.goal, '') ILIKE :q ESCAPE '\\' OR wp.duration ILIKE :q ESCAPE '\\' OR wp.tags::text ILIKE :q ESCAPE '\\')",
          { q: `%${escapeWorkoutPlanLikePattern(filter.search.trim())}%` },
        );
      }

      const total = await qb.getCount();
      if (total === 0) return { entities: [], total: 0 };
      const entities = await qb
        .orderBy('wp.createdAt', 'DESC')
        .addOrderBy('wp.id', 'DESC')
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
  ): Promise<WorkoutPlanEntity | null> {
    if (manager) {
      return manager.getRepository(WorkoutPlanEntity).findOne({ where: { id, gymId, deletedAt: IsNull() } });
    }
    return this.withRunner((runner) =>
      runner.manager.getRepository(WorkoutPlanEntity).findOne({ where: { id, gymId, deletedAt: IsNull() } }),
    );
  }

  async countActiveAssignments(
    gymId: string,
    workoutPlanId: string,
    manager: EntityManager,
  ): Promise<number> {
    return manager.getRepository(AssignedWorkoutPlanEntity).count({
      where: { gymId, workoutPlanId, deletedAt: IsNull() },
    });
  }
}
