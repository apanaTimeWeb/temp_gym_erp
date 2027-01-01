// RESPONSIBILITY: Atomic orchestrator for PT assignment creation and session completion (Rules 8, 41, 103, 106, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> afterCommit cache bump.

import { ConflictException, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_PT_ASSIGNMENTS_EVENTS } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments-events.constants';
import {
  PT_ASSIGNMENT_CACHE_CONFIG,
  PT_ASSIGNMENT_MESSAGES,
  PT_ASSIGNMENT_PATTERNS,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';
import {
  assertCanCompletePtSession,
  computePackageEndDate,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-domain/manager-pt-assignments.domain';
import {
  PtAssignmentNotActiveException,
  PtAssignmentNotFoundException,
  PtInvalidIdException,
  PtMemberBlacklistedException,
  PtMemberNotFoundException,
  PtMutationFailedException,
  PtNoSessionsRemainingException,
  PtPackageNotFoundException,
  PtTrainerInactiveException,
  PtTrainerNotFoundException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-exceptions/manager-pt-assignments.exceptions';
import { toPtAssignmentWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-mappers/manager-pt-assignments.mapper';
import { ManagerPtAssignmentsReadRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-read.repository';
import { ManagerPtAssignmentsWriteRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/manager-pt-assignments-write.repository';
import {
  PtAssignmentStatus,
  PtPaymentStatus,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';

import type { CreatePtAssignmentDto } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-dto/manager-pt-assignments.dto';
import type { PtAssignmentWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, authoritative package pricing & atomic session decrement. */
@Injectable()
export class ManagerPtAssignmentsOrchestratorService {
  private readonly logger = new Logger(ManagerPtAssignmentsOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerPtAssignmentsReadRepository,
    private readonly writeRepo: ManagerPtAssignmentsWriteRepository,
  ) {}

  private async invalidateListCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const verKey = this.redisCache.buildKey(
      PT_ASSIGNMENT_CACHE_CONFIG.NAMESPACE,
      scope,
      PT_ASSIGNMENT_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), PT_ASSIGNMENT_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (error instanceof HttpException) {
      throw error;
    }
    this.logger.error(`PT ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new PtMutationFailedException();
  }

  /** Assigns a PT package to a member & trainer using authoritative package price/sessions/validity. */
  async createAssignment(
    actor: AuthenticatedActor,
    dto: CreatePtAssignmentDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<PtAssignmentWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/pt/assignments', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const [member, trainer, pkg] = await Promise.all([
              this.readRepo.findMemberInBranch(session.manager, gymId, branchId, dto.memberId),
              this.readRepo.findTrainerInBranch(session.manager, gymId, branchId, dto.trainerId),
              this.readRepo.findPackageById(session.manager, gymId, branchId, dto.packageId),
            ]);
            if (!member) throw new PtMemberNotFoundException();
            if (member.status === 'BLACKLISTED' || member.isBlacklisted) throw new PtMemberBlacklistedException();
            if (member.status !== 'ACTIVE') {
              throw new ConflictException({
                message: 'PT packages can only be assigned to active members.',
                error: 'CONFLICT',
                errorCode: 'PT.MEMBER.NOT_ACTIVE',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            if (!trainer) throw new PtTrainerNotFoundException();
            if (trainer.status !== 'ACTIVE') throw new PtTrainerInactiveException();
            if (!pkg) throw new PtPackageNotFoundException();

            const endDate = computePackageEndDate(dto.startDate, pkg.validityDays);
            const id = await this.writeRepo.insertAssignment(session.manager, {
              gymId, branchId, memberId: member.id, trainerStaffId: trainer.id, packageId: pkg.id,
              totalSessions: pkg.sessionCount, completedSessions: 0, remainingSessions: pkg.sessionCount,
              startDate: dto.startDate, endDate, nextSessionDate: null,
              paymentStatus: PtPaymentStatus.PENDING, amountPaidMinor: 0,
              priceMinor: pkg.priceMinor, currency: pkg.currency,
              status: PtAssignmentStatus.ACTIVE, createdById: actor.userId, updatedById: actor.userId,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_PT_ASSIGNMENTS_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { memberId: member.id, trainerId: trainer.id, packageId: pkg.id, priceMinor: pkg.priceMinor, currency: pkg.currency },
              eventPayload: { assignmentId: id, memberId: member.id, trainerId: trainer.id, packageId: pkg.id, totalSessions: pkg.sessionCount, endDate },
            });
            const created = await this.readRepo.findAssignmentById(gymId, branchId, id, session.manager);
            if (!created) throw new PtMutationFailedException();
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
            return toPtAssignmentWire(created);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: PT_ASSIGNMENT_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Atomically completes 1 PT session using pessimistic row lock + conditional UPDATE. */
  async completeSession(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<PtAssignmentWire>>> {
    if (!PT_ASSIGNMENT_PATTERNS.UUID.test(id)) throw new PtInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/pt/assignments/${id}/complete-session`, idempotencyKey, payload: { id } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new PtAssignmentNotFoundException();
            const memberBlocked = await this.readRepo.isMemberBlacklistedInBranch(session.manager, gymId, branchId, locked.memberId);
            if (memberBlocked) throw new PtMemberBlacklistedException();
            assertCanCompletePtSession(locked.status, locked.remainingSessions);
            const tz = await this.readRepo.findBusinessTimezone(session.manager, gymId);
            const today = formatDateInTimezone(new Date(), tz);
            const endDateStr = locked.endDate ? String(locked.endDate).slice(0, 10) : '';
            if (endDateStr && endDateStr < today) {
              throw new ConflictException({
                message: 'Cannot complete a session for an expired PT assignment.',
                error: 'CONFLICT',
                errorCode: 'PT.ASSIGNMENT.EXPIRED',
                statusCode: HttpStatus.CONFLICT,
              });
            }
            const affected = await this.writeRepo.completeOneSessionConditionally(session.manager, gymId, branchId, id, actor.userId);
            if (affected === 0) throw new PtNoSessionsRemainingException();
            const nextRemaining = locked.remainingSessions - 1;
            const nextStatus = nextRemaining === 0 ? PtAssignmentStatus.COMPLETED : locked.status;
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_PT_ASSIGNMENTS_EVENTS.SESSION_COMPLETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { completedSessions: locked.completedSessions, remainingSessions: locked.remainingSessions, status: locked.status },
              newValue: { completedSessions: locked.completedSessions + 1, remainingSessions: nextRemaining, status: nextStatus },
              eventPayload: { assignmentId: id, remainingSessions: nextRemaining, status: nextStatus },
            });
            const updated = await this.readRepo.findAssignmentById(gymId, branchId, id, session.manager);
            if (!updated) throw new PtAssignmentNotFoundException();
            session.onAfterCommit(() => this.invalidateListCache(gymId, branchId));
            return toPtAssignmentWire(updated);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: PT_ASSIGNMENT_MESSAGES.SESSION_COMPLETED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'completeSession', gymId, requestId);
        }
      },
    );
  }
}
