// RESPONSIBILITY: Gym-scoped read repository for TENANT_DB.exercises (Rules 7, 39A, 56, 63, 89).
import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { escapeExerciseLikePattern } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-domain/manager-exercise-library.domain';
import { ExerciseEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';

import type { ExerciseListFilter } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';
import type { EntityManager, QueryRunner } from 'typeorm';

@Injectable()
export class ManagerExerciseLibraryReadRepository {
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
    filter: ExerciseListFilter,
  ): Promise<{ entities: ExerciseEntity[]; total: number }> {
    return this.withRunner(async (runner) => {
      const qb = runner.manager
        .getRepository(ExerciseEntity)
        .createQueryBuilder('e')
        .where('e.gymId = :gymId', { gymId: filter.gymId })
        .andWhere('e.deletedAt IS NULL');

      if (filter.level) {
        qb.andWhere('e.difficulty = :level', { level: filter.level });
      }
      if (filter.search && filter.search.trim().length > 0) {
        qb.andWhere(
          "(e.name ILIKE :q ESCAPE '\\' OR e.muscleGroup ILIKE :q ESCAPE '\\' OR e.muscleGroups::text ILIKE :q ESCAPE '\\' OR COALESCE(e.equipment, '') ILIKE :q ESCAPE '\\')",
          { q: `%${escapeExerciseLikePattern(filter.search.trim())}%` },
        );
      }

      const total = await qb.getCount();
      if (total === 0) return { entities: [], total: 0 };
      const entities = await qb
        .orderBy('e.createdAt', 'DESC')
        .addOrderBy('e.id', 'DESC')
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
  ): Promise<ExerciseEntity | null> {
    if (manager) {
      return manager.getRepository(ExerciseEntity).findOne({ where: { id, gymId } });
    }
    return this.withRunner((runner) =>
      runner.manager.getRepository(ExerciseEntity).findOne({ where: { id, gymId } }),
    );
  }
}
