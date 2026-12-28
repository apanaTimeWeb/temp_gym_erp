// RESPONSIBILITY: Read-only query service for gym exercise library list and detail lookups (Rules 12, 39).
import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  EXERCISE_LIMITS,
  EXERCISE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-constants/manager-exercise-library.constants';
import {
  ExerciseInvalidIdException,
  ExerciseNotFoundException,
  ExerciseQueryFailedException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-exceptions/manager-exercise-library.exceptions';
import { toExerciseWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-mappers/manager-exercise-library.mapper';
import { ManagerExerciseLibraryReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/manager-exercise-library-read.repository';

import type { ManagerExerciseListQueryDto } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-dto/manager-exercise-library.dto';
import type {
  ExerciseListServiceResult,
  ExerciseWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';

@Injectable()
export class ManagerExerciseLibraryQueryService {
  private readonly logger = new Logger(ManagerExerciseLibraryQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerExerciseLibraryReadRepository,
  ) {}

  async findAllExercises(query: ManagerExerciseListQueryDto): Promise<ExerciseListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? EXERCISE_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? EXERCISE_LIMITS.DEFAULT_LIMIT;
    try {
      const { entities, total } = await this.readRepo.findPaginated({
        gymId, page, limit, search: query.search, level: query.level,
      });
      return {
        data: { exercises: entities.map(toExerciseWire), total },
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(`Exercise list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ExerciseQueryFailedException();
    }
  }

  async findExerciseByIdOrThrow(id: string): Promise<ExerciseWire> {
    if (!EXERCISE_PATTERNS.UUID.test(id)) throw new ExerciseInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const entity = await this.readRepo.findById(gymId, id);
      if (!entity) throw new ExerciseNotFoundException();
      return toExerciseWire(entity);
    } catch (error) {
      if (error instanceof ExerciseNotFoundException) throw error;
      this.logger.error(`Exercise detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new ExerciseQueryFailedException();
    }
  }
}
