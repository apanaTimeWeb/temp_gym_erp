// RESPONSIBILITY: Transactional orchestrator replacing trainer 7-day weekly availability with Rule 103 idempotency and outbox (Rules 8A.1, 22, 30, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> WriteRepo -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_AVAILABILITY_ENDPOINTS,
  TRAINER_AVAILABILITY_EVENTS,
  TRAINER_AVAILABILITY_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';
import { validateAndNormalizeWeeklySlots } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-domain/trainer-operations-weekly-availability.domain';
import { TrainerAvailabilityStaffMissingException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-exceptions/trainer-operations-weekly-availability.exceptions';
import { TrainerAvailabilityReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-repositories/trainer-operations-weekly-availability-read.repository';
import { TrainerAvailabilityWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-repositories/trainer-operations-weekly-availability-write.repository';

import type { WeeklyAvailabilitySlotDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-dto/trainer-operations-weekly-availability-write.dto';
import type {
  AvailabilityCommandEnvelope,
  AvailabilityCommandOutcome,
  WeeklyAvailabilitySlotWireData,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Coordinates idempotent TENANT_DB replacement of recurring weekly availability slots. */
@Injectable()
export class TrainerAvailabilityOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: TrainerAvailabilityReadRepository,
    private readonly writeRepo: TrainerAvailabilityWriteRepository,
  ) {}

  /** Validates and atomically replaces all 7 weekday availability slots for authenticated trainer. */
  async updateAvailability(
    actor: AuthenticatedActor,
    dtoList: WeeklyAvailabilitySlotDto[],
    idempotencyKey?: string,
  ): Promise<AvailabilityCommandOutcome<WeeklyAvailabilitySlotWireData[]>> {
    const gymId = this.tenantContext.getGymId();
    const branchIdFromJwt = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<AvailabilityCommandEnvelope<WeeklyAvailabilitySlotWireData[]>>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: TRAINER_AVAILABILITY_ENDPOINTS.UPDATE,
        idempotencyKey,
        payload: dtoList,
      },
      async () => {
        const slots = validateAndNormalizeWeeklySlots(dtoList);
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerAvailabilityStaffMissingException();
        const branchId = branchIdFromJwt ?? staff.primary_branch_id;
        if (!branchId) throw new TrainerAvailabilityStaffMissingException();
        const availableDaysCount = slots.filter((slot) => slot.isAvailable).length;
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.replaceWeeklySlots(session.manager, gymId, branchId, staff.id, slots);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_AVAILABILITY_EVENTS.UPDATED,
            staffId: staff.id,
            gymId,
            branchId,
            actorId: actor.userId,
            correlationId: requestId,
            payload: { staffId: staff.id, availableDaysCount, totalSlots: slots.length },
          });
        });
        const responseData: WeeklyAvailabilitySlotWireData[] = dtoList.map((item) => ({
          day: item.day,
          isAvailable: item.isAvailable,
          startTime: item.startTime,
          endTime: item.endTime,
        }));
        return {
          statusCode: HttpStatus.OK,
          body: {
            success: true,
            message: TRAINER_AVAILABILITY_MESSAGES.UPDATED,
            data: responseData,
            requestId,
          },
        };
      },
    );
  }
}
