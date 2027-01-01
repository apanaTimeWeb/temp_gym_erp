// RESPONSIBILITY: Read-only query service for gym diet plans list and detail lookups (Rules 12, 39).
// FLOW: QueryController -> ManagerLibraryDietPlansQueryService -> ReadRepository -> toDietPlanWire -> PaginationMeta.
import { Injectable, Logger } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import {
  DIET_PLAN_LIMITS,
  DIET_PLAN_PATTERNS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans.constants';
import {
  DietPlanInvalidIdException,
  DietPlanNotFoundException,
  DietPlanQueryFailedException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-exceptions/manager-library-diet-plans.exceptions';
import { toDietPlanWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-mappers/manager-library-diet-plans.mapper';
import { ManagerLibraryDietPlansReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/manager-library-diet-plans-read.repository';

import type { ManagerDietPlanListQueryDto } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-dto/manager-library-diet-plans.dto';
import type {
  DietPlanListServiceResult,
  DietPlanWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';

@Injectable()
export class ManagerLibraryDietPlansQueryService {
  private readonly logger = new Logger(ManagerLibraryDietPlansQueryService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: ManagerLibraryDietPlansReadRepository,
  ) {}

  async findAllDietPlans(query: ManagerDietPlanListQueryDto): Promise<DietPlanListServiceResult> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const page = query.page ?? DIET_PLAN_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? DIET_PLAN_LIMITS.DEFAULT_LIMIT;
    try {
      const { entities, total } = await this.readRepo.findPaginated({
        gymId,
        page,
        limit,
        search: query.search,
        goal: query.goal,
        deletionRequested: query.deletionRequested,
      });
      return {
        data: { dietPlans: entities.map(toDietPlanWire), total },
        meta: buildPaginationMeta(total, page, limit),
      };
    } catch (error) {
      this.logger.error(`Diet plan list failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new DietPlanQueryFailedException();
    }
  }

  async findDietPlanByIdOrThrow(id: string): Promise<DietPlanWire> {
    if (!DIET_PLAN_PATTERNS.UUID.test(id)) throw new DietPlanInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    try {
      const entity = await this.readRepo.findById(gymId, id);
      if (!entity) throw new DietPlanNotFoundException();
      return toDietPlanWire(entity);
    } catch (error) {
      if (error instanceof DietPlanNotFoundException) throw error;
      this.logger.error(`Diet plan detail failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
      throw new DietPlanQueryFailedException();
    }
  }
}
