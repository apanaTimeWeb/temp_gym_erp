// RESPONSIBILITY: Gym-scoped read repository for TENANT_DB.exercises (Rules 7, 39A, 56, 89).
import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { ExerciseEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';

import type { ExerciseListFilter } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';
import type { EntityManager } from 'typeorm';

@Injectable()
export class ManagerExerciseLibraryReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async findPaginated(
    filter: ExerciseListFilter,
  ): Promise<{ entities: ExerciseEntity[]; total: number }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const qb = ds
      .getRepository(ExerciseEntity)
      .createQueryBuilder('e')
      .where('e.gymId = :gymId', { gymId: filter.gymId })
      .andWhere('e.deletedAt IS NULL');

    if (filter.level) {
      qb.andWhere('e.difficulty = :level', { level: filter.level });
    }
    if (filter.search && filter.search.trim().length > 0) {
      qb.andWhere(
        '(e.name ILIKE :q OR e.muscleGroup ILIKE :q OR e.muscleGroups::text ILIKE :q OR COALESCE(e.equipment, \'\') ILIKE :q)',
        { q: `%${filter.search.trim()}%` },
      );
    }

    const total = await qb.getCount();
    const entities = await qb
      .orderBy('e.createdAt', 'DESC')
      .addOrderBy('e.id', 'DESC')
      .skip((filter.page - 1) * filter.limit)
      .take(filter.limit)
      .getMany();
    return { entities, total };
  }

  async findById(
    gymId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<ExerciseEntity | null> {
    const runner = manager ?? (await this.tenantDbManager.getCurrentTenantDataSource());
    return runner.getRepository(ExerciseEntity).findOne({ where: { id, gymId } });
  }
}
