// RESPONSIBILITY: Read-only query service for assigned workout plans list with PaginationMeta (Rules 12, 39).
// FLOW: QueryController -> ManagerAssignedWorkoutPlansQueryService -> ReadRepository -> toAssignedWorkoutPlanWire -> PaginationMeta.
import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { ASSIGNED_WORKOUT_PLANS_LIMITS } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-constants/manager-assigned-workout-plans.constants';
import { AssignedWorkoutPlansQueryFailedException } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-exceptions/manager-assigned-workout-plans.exceptions';
import { toAssignedWorkoutPlanWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-mappers/manager-assigned-workout-plans.mapper';
import { ManagerAssignedWorkoutPlansReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-repositories/manager-assigned-workout-plans-read.repository';

import type { ManagerAssignedWorkoutPlansListQueryDto } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-dto/manager-assigned-workout-plans.dto';
import type { AssignedWorkoutPlanListServiceResult } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-types/manager-assigned-workout-plans.types';

@Injectable()
export class ManagerAssignedWorkoutPlansQueryService {
  private readonly logger = new Logger(ManagerAssignedWorkoutPlansQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerAssignedWorkoutPlansReadRepository,
  ) {}

  async findAllAssignments(
    query: ManagerAssignedWorkoutPlansListQueryDto,
  ): Promise<AssignedWorkoutPlanListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? ASSIGNED_WORKOUT_PLANS_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? ASSIGNED_WORKOUT_PLANS_LIMITS.DEFAULT_LIMIT;
    try {
      const { rows, total } = await this.readRepo.findPaginated({
        gymId,
        page,
        limit,
        search: query.search,
        activeOnly: query.activeOnly,
      });
      return {
        data: rows.map(toAssignedWorkoutPlanWire),
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(
        `Assigned workout plans list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new AssignedWorkoutPlansQueryFailedException();
    }
  }
}
