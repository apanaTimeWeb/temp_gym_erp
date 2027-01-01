// RESPONSIBILITY: Atomic orchestrator for trainer shift create, update & delete with overlap protection (Rules 8, 41, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + staff lock + overlap check + outbox) -> afterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_TRAINER_SCHEDULE_EVENTS } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule-events.constants';
import {
  SHIFT_CACHE_CONFIG,
  SHIFT_MESSAGES,
  SHIFT_PATTERNS,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';
import {
  assertValidShiftWindow,
  assertValidSubstitute,
  dayWireToDow,
  statusWireToDb,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-domain/manager-trainer-schedule.domain';
import {
  ShiftEmptyUpdateException,
  ShiftInvalidIdException,
  ShiftInvalidTimeRangeException,
  ShiftMutationFailedException,
  ShiftNotFoundException,
  ShiftOverlapException,
  ShiftSelfSubstituteException,
  ShiftSubstituteNotFoundException,
  ShiftTrainerNotFoundException,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-exceptions/manager-trainer-schedule.exceptions';
import { toTrainerShiftWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-mappers/manager-trainer-schedule.mapper';
import { ManagerTrainerScheduleReadRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/manager-trainer-schedule-read.repository';
import { ManagerTrainerScheduleWriteRepository } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/manager-trainer-schedule-write.repository';
import { TrainerShiftStatus } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-repositories/trainer-shift.entity';

import type {
  CreateTrainerShiftDto,
  UpdateTrainerShiftDto,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-dto/manager-trainer-schedule.dto';
import type {
  ShiftDeleteResultWire,
  TrainerShiftWire,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing shift overlap checks, substitute validation & Rule 103 idempotency. */
@Injectable()
export class ManagerTrainerScheduleOrchestratorService {
  private readonly logger = new Logger(ManagerTrainerScheduleOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerTrainerScheduleReadRepository,
    private readonly writeRepo: ManagerTrainerScheduleWriteRepository,
  ) {}

  private async invalidateCache(gymId: string, branchId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(
      SHIFT_CACHE_CONFIG.NAMESPACE,
      `${gymId}:${branchId}`,
      SHIFT_CACHE_CONFIG.LIST_VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), SHIFT_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof ShiftEmptyUpdateException ||
      error instanceof ShiftInvalidIdException ||
      error instanceof ShiftInvalidTimeRangeException ||
      error instanceof ShiftSelfSubstituteException ||
      error instanceof ShiftNotFoundException ||
      error instanceof ShiftTrainerNotFoundException ||
      error instanceof ShiftSubstituteNotFoundException ||
      error instanceof ShiftOverlapException
    ) {
      throw error;
    }
    this.logger.error(`Shift ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new ShiftMutationFailedException();
  }

  /** Creates a new shift rejecting overlapping ACTIVE shift windows inside the same TX. */
  async createShift(
    actor: AuthenticatedActor,
    dto: CreateTrainerShiftDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<TrainerShiftWire>>> {
    assertValidShiftWindow(dto.startTime, dto.endTime);
    assertValidSubstitute(dto.trainerId, dto.substituteTrainerId);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const dayOfWeek = dayWireToDow(dto.day);
    const status = statusWireToDb(dto.status);

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/schedule/shifts', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const trainerOk = await this.readRepo.doesTrainerExistInBranch(session.manager, gymId, branchId, dto.trainerId);
            if (!trainerOk) throw new ShiftTrainerNotFoundException();
            await this.writeRepo.lockTrainerStaffRow(session.manager, gymId, dto.trainerId);

            if (dto.substituteTrainerId) {
              const subOk = await this.readRepo.doesTrainerExistInBranch(session.manager, gymId, branchId, dto.substituteTrainerId);
              if (!subOk) throw new ShiftSubstituteNotFoundException();
            }
            if (status === TrainerShiftStatus.ACTIVE) {
              const overlap = await this.readRepo.hasOverlappingActiveShift(session.manager, {
                gymId, branchId, staffId: dto.trainerId, dayOfWeek, startTime: dto.startTime, endTime: dto.endTime,
              });
              if (overlap) throw new ShiftOverlapException();
            }

            const id = await this.writeRepo.insertShift(session.manager, {
              gymId, branchId, staffId: dto.trainerId, dayOfWeek, startTime: dto.startTime, endTime: dto.endTime,
              status, notes: dto.notes ?? null, location: dto.location ?? null,
              substituteStaffId: dto.substituteTrainerId ?? null,
              createdById: actor.userId, updatedById: actor.userId,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_TRAINER_SCHEDULE_EVENTS.SHIFT_CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { staffId: dto.trainerId, dayOfWeek, startTime: dto.startTime, endTime: dto.endTime, status },
              eventPayload: { shiftId: id, staffId: dto.trainerId, dayOfWeek, startTime: dto.startTime, endTime: dto.endTime, status },
            });
            const created = await this.readRepo.findShiftById(gymId, branchId, id, session.manager);
            if (!created) throw new ShiftMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId, branchId));
            return toTrainerShiftWire(created);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: SHIFT_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Partially updates a shift while re-checking overlap & substitute invariants under row lock. */
  async updateShift(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateTrainerShiftDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<TrainerShiftWire>>> {
    if (!SHIFT_PATTERNS.UUID.test(id)) throw new ShiftInvalidIdException();
    const hasField =
      dto.trainerId !== undefined ||
      dto.day !== undefined ||
      dto.startTime !== undefined ||
      dto.endTime !== undefined ||
      dto.status !== undefined ||
      dto.notes !== undefined ||
      dto.location !== undefined ||
      dto.substituteTrainerId !== undefined;
    if (!hasField) throw new ShiftEmptyUpdateException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/schedule/shifts/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new ShiftNotFoundException();
            const nextStaffId = dto.trainerId ?? locked.staffId;
            const nextDow = dto.day ? dayWireToDow(dto.day) : locked.dayOfWeek;
            const nextStart = dto.startTime ?? locked.startTime;
            const nextEnd = dto.endTime ?? locked.endTime;
            const nextStatus = dto.status ? statusWireToDb(dto.status) : locked.status;
            const nextSub = dto.substituteTrainerId !== undefined ? dto.substituteTrainerId : locked.substituteStaffId;

            assertValidShiftWindow(nextStart, nextEnd);
            assertValidSubstitute(nextStaffId, nextSub);
            await this.writeRepo.lockTrainerStaffRow(session.manager, gymId, nextStaffId);
            if (dto.trainerId && dto.trainerId !== locked.staffId) {
              const trainerOk = await this.readRepo.doesTrainerExistInBranch(session.manager, gymId, branchId, dto.trainerId);
              if (!trainerOk) throw new ShiftTrainerNotFoundException();
            }
            if (dto.substituteTrainerId) {
              const subOk = await this.readRepo.doesTrainerExistInBranch(session.manager, gymId, branchId, dto.substituteTrainerId);
              if (!subOk) throw new ShiftSubstituteNotFoundException();
            }
            if (nextStatus === TrainerShiftStatus.ACTIVE) {
              const overlap = await this.readRepo.hasOverlappingActiveShift(session.manager, {
                gymId, branchId, staffId: nextStaffId, dayOfWeek: nextDow, startTime: nextStart, endTime: nextEnd, excludeId: id,
              });
              if (overlap) throw new ShiftOverlapException();
            }

            const nextNotes = dto.notes !== undefined ? dto.notes : locked.notes;
            const nextLocation = dto.location !== undefined ? dto.location : locked.location;
            const nextSubVal = nextSub ?? null;

            const noChange =
              nextStaffId === locked.staffId &&
              nextDow === Number(locked.dayOfWeek) &&
              String(nextStart).slice(0, 5) === String(locked.startTime).slice(0, 5) &&
              String(nextEnd).slice(0, 5) === String(locked.endTime).slice(0, 5) &&
              nextStatus === locked.status &&
              (nextNotes ?? null) === (locked.notes ?? null) &&
              (nextLocation ?? null) === (locked.location ?? null) &&
              nextSubVal === (locked.substituteStaffId ?? null);
            if (noChange) {
              const existing = await this.readRepo.findShiftById(gymId, branchId, id, session.manager);
              if (!existing) throw new ShiftNotFoundException();
              return toTrainerShiftWire(existing);
            }

            const affected = await this.writeRepo.updateShiftById(session.manager, gymId, branchId, id, {
              staffId: nextStaffId, dayOfWeek: nextDow, startTime: nextStart, endTime: nextEnd,
              status: nextStatus, notes: nextNotes,
              location: nextLocation,
              substituteStaffId: nextSubVal, updatedById: actor.userId,
            });
            if (affected === 0) throw new ShiftNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_TRAINER_SCHEDULE_EVENTS.SHIFT_UPDATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { dayOfWeek: locked.dayOfWeek, startTime: locked.startTime, endTime: locked.endTime, status: locked.status },
              newValue: { dayOfWeek: nextDow, startTime: nextStart, endTime: nextEnd, status: nextStatus },
              eventPayload: { shiftId: id, staffId: nextStaffId, dayOfWeek: nextDow, status: nextStatus },
            });
            const updated = await this.readRepo.findShiftById(gymId, branchId, id, session.manager);
            if (!updated) throw new ShiftNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId, branchId));
            return toTrainerShiftWire(updated);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: SHIFT_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a trainer shift strictly scoped to caller branch. */
  async deleteShift(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<ShiftDeleteResultWire>>> {
    if (!SHIFT_PATTERNS.UUID.test(id)) throw new ShiftInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/schedule/shifts/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new ShiftNotFoundException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id, actor.userId);
            if (affected === 0) throw new ShiftNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_TRAINER_SCHEDULE_EVENTS.SHIFT_DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { staffId: locked.staffId, dayOfWeek: locked.dayOfWeek, startTime: locked.startTime, endTime: locked.endTime },
              newValue: { deleted: true },
              eventPayload: { shiftId: id, staffId: locked.staffId },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId, branchId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: SHIFT_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
