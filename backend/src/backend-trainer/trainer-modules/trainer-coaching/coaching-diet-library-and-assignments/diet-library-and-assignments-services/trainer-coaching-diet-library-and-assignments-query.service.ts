// RESPONSIBILITY: Read-only query service orchestrating diet plans list and trainer-assigned members lookup (Rules 12, 56, 62).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> ResponseInterceptor.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TRAINER_DIET_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';
import { TrainerDietStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-exceptions/trainer-coaching-diet-library-and-assignments.exceptions';
import {
  mapDietAssignedMemberToWire,
  mapDietPlanDomainToWire,
  mapDietPlanRowToDomain,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-mappers/trainer-coaching-diet-library-and-assignments.mapper';
import { TrainerDietReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-repositories/trainer-coaching-diet-library-and-assignments-read.repository';

import type { TrainerDietListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-dto/trainer-coaching-diet-library-and-assignments-query.dto';
import type {
  TrainerDietAssignedMemberWireData,
  TrainerDietPaginatedResult,
  TrainerDietSimpleResult,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service for trainer diet library and assigned members. */
@Injectable()
export class TrainerDietQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerDietReadRepository,
  ) {}

  /** Queries paginated gym-scoped diet plans with canonical PaginationMeta. */
  async listDietPlans(query: TrainerDietListQueryDto): Promise<TrainerDietPaginatedResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const { rows, total } = await this.readRepo.findDietPlans({
      gymId,
      branchId,
      search: (query.search ?? '').trim(),
      goal: (query.goal ?? 'All').trim(),
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortDirection: query.sortDirection,
    });
    const dietPlans = rows.map((row) => mapDietPlanDomainToWire(mapDietPlanRowToDomain(row)));
    return {
      message: TRAINER_DIET_MESSAGES.LIST_LOADED,
      data: { dietPlans, total },
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  /** Lists active trainer-assigned members with their active assignedDietPlanId. */
  async listAssignedMembers(
    actor: AuthenticatedActor,
  ): Promise<TrainerDietSimpleResult<TrainerDietAssignedMemberWireData[]>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerDietStaffMissingException();
    const rows = await this.readRepo.findAssignedMembers(gymId, branchId, staff.id);
    return {
      message: TRAINER_DIET_MESSAGES.ASSIGNED_MEMBERS_LOADED,
      data: rows.map(mapDietAssignedMemberToWire),
    };
  }
}
