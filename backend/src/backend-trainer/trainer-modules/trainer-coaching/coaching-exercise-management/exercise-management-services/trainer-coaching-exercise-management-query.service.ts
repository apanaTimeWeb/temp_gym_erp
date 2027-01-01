// RESPONSIBILITY: Coordinates paginated exercise library queries with JWT tenant scoping and canonical PaginationMeta (Rules 0G, 17, 46, 94).
// FLOW: QueryController -> QueryService -> ReadRepository(TENANT_DB) -> Mapper -> PaginatedResult.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TRAINER_EXERCISE_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';
import { TrainerExerciseMapper } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-mappers/trainer-coaching-exercise-management.mapper';
import { TrainerExerciseReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-repositories/trainer-coaching-exercise-management-read.repository';

import type { TrainerExerciseListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-dto/trainer-coaching-exercise-management-query.dto';
import type { TrainerExercisePaginatedResult } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';

/** Read-only query service for trainer exercise library. */
@Injectable()
export class TrainerExerciseQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerExerciseReadRepository,
  ) {}

  /** Queries gym-scoped exercises with canonical PaginationMeta. */
  async listExercises(query: TrainerExerciseListQueryDto): Promise<TrainerExercisePaginatedResult> {
    const gymId = this.tenantContext.getGymId();
    const search = query.search ? sanitizePlainText(query.search) : '';
    const { rows, total } = await this.readRepo.findExercises({
      gymId,
      search,
      category: query.category,
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortDirection: query.sortDirection,
    });
    const exercises = rows.map((row) =>
      TrainerExerciseMapper.toWire(TrainerExerciseMapper.toDomain(row)),
    );
    return {
      message: TRAINER_EXERCISE_MESSAGES.LIST_LOADED,
      data: {
        exercises,
        total,
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortDirection: query.sortDirection,
      },
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }
}
