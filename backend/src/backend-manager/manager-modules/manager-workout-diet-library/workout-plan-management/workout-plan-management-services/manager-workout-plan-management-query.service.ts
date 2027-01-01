// RESPONSIBILITY: Read-only query service for gym workout plans list and detail lookups (Rules 12, 39).
// FLOW: QueryController -> ManagerWorkoutPlanManagementQueryService -> ReadRepository -> toWorkoutWire -> PaginationMeta.
import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  WORKOUT_PLAN_LIMITS,
  WORKOUT_PLAN_PATTERNS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management.constants';
import {
  WorkoutPlanInvalidIdException,
  WorkoutPlanNotFoundException,
  WorkoutPlanQueryFailedException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-exceptions/manager-workout-plan-management.exceptions';
import { toWorkoutWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-mappers/manager-workout-plan-management.mapper';
import { ManagerWorkoutPlanManagementReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/manager-workout-plan-management-read.repository';

import type { ManagerWorkoutPlanListQueryDto } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-dto/manager-workout-plan-management.dto';
import type {
  WorkoutPlanListServiceResult,
  WorkoutWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';

@Injectable()
export class ManagerWorkoutPlanManagementQueryService {
  private readonly logger = new Logger(ManagerWorkoutPlanManagementQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerWorkoutPlanManagementReadRepository,
  ) {}

  async findAllWorkoutPlans(query: ManagerWorkoutPlanListQueryDto): Promise<WorkoutPlanListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? WORKOUT_PLAN_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? WORKOUT_PLAN_LIMITS.DEFAULT_LIMIT;
    try {
      const { entities, total } = await this.readRepo.findPaginated({
        gymId, page, limit, search: query.search, level: query.level,
      });
      return {
        data: { workouts: entities.map(toWorkoutWire), total },
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(`Workout plan list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new WorkoutPlanQueryFailedException();
    }
  }

  async findWorkoutPlanByIdOrThrow(id: string): Promise<WorkoutWire> {
    if (!WORKOUT_PLAN_PATTERNS.UUID.test(id)) throw new WorkoutPlanInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const entity = await this.readRepo.findById(gymId, id);
      if (!entity) throw new WorkoutPlanNotFoundException();
      return toWorkoutWire(entity);
    } catch (error) {
      if (error instanceof WorkoutPlanNotFoundException) throw error;
      this.logger.error(`Workout plan detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new WorkoutPlanQueryFailedException();
    }
  }
}
