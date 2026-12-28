// RESPONSIBILITY: Read-only query service returning recurring weekly availability + non-cancelled leaves (Rules 12, 56, 62).
// FLOW: QueryController -> QueryService -> ReadRepository -> Mapper -> ResponseInterceptor.

import { Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';

import { TRAINER_AVAILABILITY_MESSAGES } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';
import { TrainerAvailabilityStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-exceptions/trainer-operations-weekly-availability.exceptions';
import {
  mapAvailabilityRowsToWire,
  mapLeaveSummaryRowToWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-mappers/trainer-operations-weekly-availability.mapper';
import { TrainerAvailabilityReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-repositories/trainer-operations-weekly-availability-read.repository';

import type {
  AvailabilitySimpleResult,
  TrainerScheduleWireData,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Read-only query service powering GET /api/v1/trainer/schedule. */
@Injectable()
export class TrainerAvailabilityQueryService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerAvailabilityReadRepository,
  ) {}

  /** Fetches trainer's 7-day recurring availability merged with defaults plus read-only leaves. */
  async getSchedule(
    actor: AuthenticatedActor,
  ): Promise<AvailabilitySimpleResult<TrainerScheduleWireData>> {
    const gymId = this.tenantContext.getGymId();
    const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
    if (!staff) throw new TrainerAvailabilityStaffMissingException();
    const [availRows, leaveRows] = await Promise.all([
      this.readRepo.findAvailabilityForStaff(gymId, staff.id),
      this.readRepo.findLeavesForStaff(gymId, staff.id),
    ]);
    return {
      message: TRAINER_AVAILABILITY_MESSAGES.SCHEDULE_LOADED,
      data: {
        availability: mapAvailabilityRowsToWire(availRows),
        leaves: leaveRows.map(mapLeaveSummaryRowToWire),
      },
    };
  }
}
