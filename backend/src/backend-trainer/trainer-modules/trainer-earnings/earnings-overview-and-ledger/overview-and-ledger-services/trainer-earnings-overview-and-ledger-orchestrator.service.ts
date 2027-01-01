// RESPONSIBILITY: Transactional orchestrator submitting PENDING salary advance requests with Rule 103 idempotency & integer minor units (Rules 8A.1, 22, 30, 103, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> WriteRepo -> ApiSuccess(data: null).

import { HttpStatus, Injectable } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_EARNINGS_ENDPOINTS,
  TRAINER_EARNINGS_EVENTS,
  TRAINER_EARNINGS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';
import {
  assertAdvanceAmountMinor,
  assertCivilDate,
  normalizeCurrency,
  sanitizeAdvanceReason,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-domain/trainer-earnings-overview-and-ledger.domain';
import {
  TrainerEarningsInvalidReasonException,
  TrainerEarningsPendingAdvanceExistsException,
  TrainerEarningsStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-exceptions/trainer-earnings-overview-and-ledger.exceptions';
import { TrainerEarningsReadRepository } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-repositories/trainer-earnings-overview-and-ledger-read.repository';
import { TrainerEarningsWriteRepository } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-repositories/trainer-earnings-overview-and-ledger-write.repository';

import type { RequestTrainerAdvanceDto } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-dto/trainer-earnings-overview-and-ledger-write.dto';
import type {
  TrainerEarningsCommandEnvelope,
  TrainerEarningsCommandOutcome,
} from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Coordinates idempotent TENANT_DB submission of PENDING trainer salary advance requests. */
@Injectable()
export class TrainerEarningsOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: TrainerEarningsReadRepository,
    private readonly writeRepo: TrainerEarningsWriteRepository,
  ) {}

  /** Submits a minor-unit salary advance request returning data=null matching FE contract. */
  async requestAdvance(
    actor: AuthenticatedActor,
    dto: RequestTrainerAdvanceDto,
    idempotencyKey?: string,
  ): Promise<TrainerEarningsCommandOutcome<null>> {
    const gymId = this.tenantContext.getGymId();
    const branchIdFromJwt = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce<TrainerEarningsCommandEnvelope<null>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_EARNINGS_ENDPOINTS.ADVANCE_REQUEST, idempotencyKey, payload: dto },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerEarningsStaffMissingException();
        const amountMinor = assertAdvanceAmountMinor(dto.amount);
        const needByDate = assertCivilDate(dto.needByDate);
        const reason = sanitizeAdvanceReason(dto.reason);
        if (!reason) throw new TrainerEarningsInvalidReasonException();
        const branchId = branchIdFromJwt ?? staff.primary_branch_id;
        const currency = normalizeCurrency(staff.currency);
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.lockTrainerStaffRow(session.manager, gymId, staff.id);
          const hasPending = await this.readRepo.hasPendingAdvanceRequest(gymId, staff.id, session.manager);
          if (hasPending) throw new TrainerEarningsPendingAdvanceExistsException();
          const advanceId = await this.writeRepo.insertPendingAdvance(session.manager, {
            gymId,
            branchId,
            staffId: staff.id,
            amountMinor,
            currency,
            reason,
            notes: `Need by: ${needByDate}`,
            recordedByUserId: actor.userId,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_EARNINGS_EVENTS.ADVANCE_REQUESTED,
            advanceId,
            gymId,
            branchId,
            actorId: actor.userId,
            correlationId: requestId,
            payload: { advanceId, staffId: staff.id, amountMinor, currency, needByDate, status: 'PENDING' },
          });
        });
        return {
          statusCode: HttpStatus.CREATED,
          body: { success: true, message: TRAINER_EARNINGS_MESSAGES.ADVANCE_REQUESTED, data: null, requestId },
        };
      },
    );
  }
}
