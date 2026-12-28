// RESPONSIBILITY: Read-only query service orchestrating paginated workout plan reads and assigned member dropdown options (Rules 12, 56, 62).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> ResponseInterceptor.

import { Injectable } from '@nestjs/common';

import { buildPaginationMeta } from '@/core/utils/pagination.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TRAINER_WORKOUT_PLAN_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';
import { TrainerWorkoutPlanStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-exceptions/trainer-coaching-workout-plans.exceptions';
import {
  mapAssignedMemberRowToWire,
  mapWorkoutPlanDomainToWire,
  mapWorkoutPlanRowToDomain,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-mappers/trainer-coaching-workout-plans.mapper';
import { TrainerWorkoutPlanReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-repositories/trainer-coaching-workout-plans-read.repository';

import type { TrainerWorkoutPlanListQueryDto } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-dto/trainer-coaching-workout-plans-query.dto';
import type {
  TrainerWorkoutAssignedMemberWireData,
  TrainerWorkoutPlanPaginatedResult,
  TrainerWorkoutPlanSimpleResult,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read service for trainer workout plans and trainer-assigned member selector. */
@Injectable()
export class TrainerWorkoutPlanQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerWorkoutPlanReadRepository,
  ) {}

  /** Lists paginated workout plans scoped to the authenticated trainer's gym and optional branch. */
  async listPlans(query: TrainerWorkoutPlanListQueryDto): Promise<TrainerWorkoutPlanPaginatedResult> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const { rows, total } = await this.readRepo.findPlans({
      gymId,
      branchId,
      search: (query.search ?? '').trim(),
      category: (query.category ?? 'All').trim(),
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortDirection: query.sortDirection,
    });
    const workouts = rows.map((row) => mapWorkoutPlanDomainToWire(mapWorkoutPlanRowToDomain(row)));
    return {
      message: TRAINER_WORKOUT_PLAN_MESSAGES.LIST_LOADED,
      data: { workouts, total, page: query.page, limit: query.limit, sortBy: query.sortBy, sortDirection: query.sortDirection },
      meta: buildPaginationMeta(total, query.page, query.limit),
    };
  }

  /** Lists active members assigned to the authenticated trainer for the Assign modal. */
  async listAssignedMembers(
    actor: AuthenticatedActor,
  ): Promise<TrainerWorkoutPlanSimpleResult<TrainerWorkoutAssignedMemberWireData[]>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerWorkoutPlanStaffMissingException();
    const rows = await this.readRepo.findAssignedMembers(gymId, branchId, staff.id);
    return {
      message: TRAINER_WORKOUT_PLAN_MESSAGES.ASSIGNED_MEMBERS_LOADED,
      data: rows.map(mapAssignedMemberRowToWire),
    };
  }
}
