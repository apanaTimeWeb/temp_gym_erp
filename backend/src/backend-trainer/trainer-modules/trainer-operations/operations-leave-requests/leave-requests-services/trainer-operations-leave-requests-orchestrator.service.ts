// RESPONSIBILITY: Transactional orchestrator submitting & withdrawing trainer leave requests with Rule 103 idempotency (Rules 8A.1, 22, 24, 29, 30, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> WriteRepo -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_LEAVE_ENDPOINTS,
  TRAINER_LEAVE_EVENTS,
  TRAINER_LEAVE_MESSAGES,
  TRAINER_LEAVE_MIN_REASON_LEN,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';
import {
  sanitizeLeaveReason,
  validateAndComputeLeaveRange,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-domain/trainer-operations-leave-requests.domain';
import {
  TrainerLeaveCannotWithdrawException,
  TrainerLeaveForbiddenException,
  TrainerLeaveInvalidDateRangeException,
  TrainerLeaveNotFoundException,
  TrainerLeaveOverlapException,
  TrainerLeaveStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-exceptions/trainer-operations-leave-requests.exceptions';
import { mapTrainerLeaveRowToWire } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-mappers/trainer-operations-leave-requests.mapper';
import { TrainerLeaveReadRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-read.repository';
import { TrainerLeaveWriteRepository } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-repositories/trainer-operations-leave-requests-write.repository';

import type { CreateTrainerLeaveRequestDto } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-dto/trainer-operations-leave-requests-write.dto';
import type {
  TrainerLeaveCommandEnvelope,
  TrainerLeaveCommandOutcome,
  TrainerLeaveRequestWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Coordinates idempotent TENANT_DB writes for trainer leave request creation & withdrawal. */
@Injectable()
export class TrainerLeaveOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: TrainerLeaveReadRepository,
    private readonly writeRepo: TrainerLeaveWriteRepository,
  ) {}

  /** Submits a new PENDING leave request after validating civil dates, sanitized reason, and date overlap. */
  async createLeaveRequest(
    actor: AuthenticatedActor,
    dto: CreateTrainerLeaveRequestDto,
    idempotencyKey?: string,
  ): Promise<TrainerLeaveCommandOutcome<TrainerLeaveRequestWire>> {
    const gymId = this.tenantContext.getGymId();
    const branchIdFromJwt = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<TrainerLeaveCommandEnvelope<TrainerLeaveRequestWire>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_LEAVE_ENDPOINTS.CREATE, idempotencyKey, payload: dto },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerLeaveStaffMissingException();
        const { startDate, endDate, totalDays } = validateAndComputeLeaveRange(dto.startDate, dto.endDate);
        const branchId = branchIdFromJwt ?? staff.primary_branch_id;
        const tz = await this.readRepo.findTenantTimezone(gymId, branchId);
        const today = formatDateInTimezone(new Date(), tz);
        if (startDate < today && !String(dto.leaveType ?? '').toUpperCase().includes('SICK')) {
          throw new TrainerLeaveInvalidDateRangeException('Leave startDate cannot be in the past except for Sick Leave.');
        }
        const sanitizedReason = sanitizeLeaveReason(dto.reason);
        if (sanitizedReason.length < TRAINER_LEAVE_MIN_REASON_LEN) {
          throw new TrainerLeaveInvalidDateRangeException('Reason must contain at least 5 visible characters.');
        }
        const wire = await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.lockTrainerStaffRow(session.manager, gymId, staff.id);
          const overlaps = await this.readRepo.hasOverlappingLeave(gymId, staff.id, startDate, endDate, session.manager);
          if (overlaps) throw new TrainerLeaveOverlapException();
          const inserted = await this.writeRepo.insertLeave(session.manager, {
            gymId,
            branchId,
            staffId: staff.id,
            startDate,
            endDate,
            reason: sanitizedReason,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_LEAVE_EVENTS.CREATED,
            leaveId: inserted.id,
            gymId,
            branchId,
            actorId: actor.userId,
            correlationId: requestId,
            payload: { leaveId: inserted.id, staffId: staff.id, startDate, endDate, totalDays, leaveType: dto.leaveType },
          });
          return mapTrainerLeaveRowToWire(inserted, {
            leaveType: dto.leaveType,
            attachmentUrl: dto.attachmentUrl || undefined,
          });
        });
        return {
          statusCode: HttpStatus.CREATED,
          body: { success: true, message: TRAINER_LEAVE_MESSAGES.CREATED, data: wire, requestId },
        };
      },
    );
  }

  /** Soft-withdraws a PENDING leave request owned by authenticated trainer (404/403/409 disambiguated). */
  async withdrawLeaveRequest(
    actor: AuthenticatedActor,
    leaveId: string,
    idempotencyKey?: string,
  ): Promise<TrainerLeaveCommandOutcome<null>> {
    const gymId = this.tenantContext.getGymId();
    const branchIdFromJwt = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<TrainerLeaveCommandEnvelope<null>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `${TRAINER_LEAVE_ENDPOINTS.WITHDRAW}:${leaveId}`, idempotencyKey, payload: { leaveId } },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerLeaveStaffMissingException();
        const existing = await this.readRepo.findLeaveByIdForGym(gymId, leaveId);
        if (!existing) throw new TrainerLeaveNotFoundException();
        if (existing.staff_id !== staff.id) throw new TrainerLeaveForbiddenException();
        if (existing.status !== 'PENDING') throw new TrainerLeaveCannotWithdrawException();
        const branchId = branchIdFromJwt ?? staff.primary_branch_id;
        await this.unitOfWork.execute(dataSource, async (session) => {
          const updated = await this.writeRepo.softWithdrawPendingLeave(session.manager, gymId, staff.id, leaveId);
          if (!updated) throw new TrainerLeaveCannotWithdrawException();
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_LEAVE_EVENTS.WITHDRAWN,
            leaveId,
            gymId,
            branchId,
            actorId: actor.userId,
            correlationId: requestId,
            payload: { leaveId, staffId: staff.id, status: 'CANCELLED' },
          });
        });
        return {
          statusCode: HttpStatus.OK,
          body: { success: true, message: TRAINER_LEAVE_MESSAGES.WITHDRAWN, data: null, requestId },
        };
      },
    );
  }
}
