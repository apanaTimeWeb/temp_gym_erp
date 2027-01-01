// RESPONSIBILITY: Atomic orchestrator for workout plan create, update & guarded soft-delete mutations (Rules 8, 41, 103, 106).
// FLOW: CommandController -> IdempotencyService -> UnitOfWorkService -> Read/WriteRepo -> Outbox/Audit -> onAfterCommit cache bump.
import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_WORKOUT_PLAN_MANAGEMENT_EVENTS } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management-events.constants';
import {
  WORKOUT_PLAN_CACHE_CONFIG,
  WORKOUT_PLAN_MESSAGES,
  WORKOUT_PLAN_PATTERNS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management.constants';
import {
  isPgUniqueViolation,
  normalizeTags,
  resolveDaysStorage,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-domain/manager-workout-plan-management.domain';
import {
  WorkoutPlanDuplicateTitleException,
  WorkoutPlanEmptyUpdateException,
  WorkoutPlanInUseException,
  WorkoutPlanInvalidIdException,
  WorkoutPlanMutationFailedException,
  WorkoutPlanNotFoundException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-exceptions/manager-workout-plan-management.exceptions';
import { toWorkoutWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-mappers/manager-workout-plan-management.mapper';
import { ManagerWorkoutPlanManagementReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/manager-workout-plan-management-read.repository';
import { ManagerWorkoutPlanManagementWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/manager-workout-plan-management-write.repository';

import type {
  CreateWorkoutPlanDto,
  UpdateWorkoutPlanDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-dto/manager-workout-plan-management.dto';
import type {
  WorkoutDeleteResultWire,
  WorkoutWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

@Injectable()
export class ManagerWorkoutPlanManagementOrchestratorService {
  private readonly logger = new Logger(ManagerWorkoutPlanManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerWorkoutPlanManagementReadRepository,
    private readonly writeRepo: ManagerWorkoutPlanManagementWriteRepository,
  ) {}

  private async invalidateCache(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(WORKOUT_PLAN_CACHE_CONFIG.NAMESPACE, gymId, WORKOUT_PLAN_CACHE_CONFIG.LIST_VERSION_KEY);
    await this.redisCache.set(verKey, generateUuidV4(), WORKOUT_PLAN_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof WorkoutPlanEmptyUpdateException ||
      error instanceof WorkoutPlanInvalidIdException ||
      error instanceof WorkoutPlanNotFoundException ||
      error instanceof WorkoutPlanDuplicateTitleException ||
      error instanceof WorkoutPlanInUseException
    ) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new WorkoutPlanDuplicateTitleException();
    this.logger.error(`Workout plan ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new WorkoutPlanMutationFailedException();
  }

  async createWorkoutPlan(
    actor: AuthenticatedActor,
    dto: CreateWorkoutPlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<WorkoutWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const { daysCount, planJson } = resolveDaysStorage(dto.days);
    const tags = normalizeTags(dto.tags);

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/manager/workouts', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const id = await this.writeRepo.insertPlan(session.manager, {
              gymId, branchId: null, title: dto.name, goal: dto.focus, level: dto.level,
              daysCount, exercisesCount: dto.exercises, duration: dto.duration, tags,
              isActive: dto.isActive ?? true, planJson: planJson as QueryDeepPartialEntity<Record<string, unknown>>,
              createdById: actor.userId, updatedById: actor.userId,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_WORKOUT_PLAN_MANAGEMENT_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { name: dto.name, level: dto.level, daysCount },
              eventPayload: { workoutPlanId: id, name: dto.name },
            });
            const created = await this.readRepo.findById(gymId, id, session.manager);
            if (!created) throw new WorkoutPlanMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toWorkoutWire(created);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: WORKOUT_PLAN_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  async updateWorkoutPlan(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateWorkoutPlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<WorkoutWire>>> {
    if (!WORKOUT_PLAN_PATTERNS.UUID.test(id)) throw new WorkoutPlanInvalidIdException();
    const hasField =
      dto.name !== undefined ||
      dto.focus !== undefined ||
      dto.level !== undefined ||
      dto.days !== undefined ||
      dto.exercises !== undefined ||
      dto.duration !== undefined ||
      dto.tags !== undefined ||
      dto.isActive !== undefined;
    if (!hasField) throw new WorkoutPlanEmptyUpdateException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/manager/workouts/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, id);
            if (!locked) throw new WorkoutPlanNotFoundException();
            const daysPatch = dto.days !== undefined ? resolveDaysStorage(dto.days) : undefined;
            const nextTags = dto.tags !== undefined ? normalizeTags(dto.tags) : undefined;
            const noChange =
              (dto.name === undefined || dto.name === locked.title) &&
              (dto.focus === undefined || dto.focus === (locked.goal ?? null)) &&
              (dto.level === undefined || dto.level === locked.level) &&
              (daysPatch === undefined || (daysPatch.daysCount === Number(locked.daysCount) && JSON.stringify(daysPatch.planJson) === JSON.stringify(locked.planJson ?? {}))) &&
              (dto.exercises === undefined || dto.exercises === Number(locked.exercisesCount)) &&
              (dto.duration === undefined || dto.duration === (locked.duration ?? null)) &&
              (nextTags === undefined || JSON.stringify(nextTags) === JSON.stringify(Array.isArray(locked.tags) ? locked.tags : [])) &&
              (dto.isActive === undefined || dto.isActive === locked.isActive);
            if (noChange) {
              const existing = await this.readRepo.findById(gymId, id, session.manager);
              if (!existing) throw new WorkoutPlanNotFoundException();
              return toWorkoutWire(existing);
            }
            const affected = await this.writeRepo.updatePlanById(session.manager, gymId, id, {
              ...(dto.name !== undefined ? { title: dto.name } : {}),
              ...(dto.focus !== undefined ? { goal: dto.focus } : {}),
              ...(dto.level !== undefined ? { level: dto.level } : {}),
              ...(daysPatch !== undefined
                ? { daysCount: daysPatch.daysCount, planJson: daysPatch.planJson as QueryDeepPartialEntity<Record<string, unknown>> }
                : {}),
              ...(dto.exercises !== undefined ? { exercisesCount: dto.exercises } : {}),
              ...(dto.duration !== undefined ? { duration: dto.duration } : {}),
              ...(nextTags !== undefined ? { tags: nextTags } : {}),
              ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
              updatedById: actor.userId,
            });
            if (affected === 0) throw new WorkoutPlanNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_WORKOUT_PLAN_MANAGEMENT_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { name: locked.title, level: locked.level, isActive: locked.isActive },
              newValue: { name: dto.name ?? locked.title, level: dto.level ?? locked.level, isActive: dto.isActive ?? locked.isActive },
              eventPayload: { workoutPlanId: id, name: dto.name ?? locked.title },
            });
            const updated = await this.readRepo.findById(gymId, id, session.manager);
            if (!updated) throw new WorkoutPlanNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toWorkoutWire(updated);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: WORKOUT_PLAN_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  async deleteWorkoutPlan(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<WorkoutDeleteResultWire>>> {
    if (!WORKOUT_PLAN_PATTERNS.UUID.test(id)) throw new WorkoutPlanInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `DELETE /api/v1/manager/workouts/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, id);
            if (!locked) throw new WorkoutPlanNotFoundException();
            const activeAssignments = await this.readRepo.countActiveAssignments(gymId, id, session.manager);
            if (activeAssignments > 0) throw new WorkoutPlanInUseException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, id, actor.userId);
            if (affected === 0) throw new WorkoutPlanNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_WORKOUT_PLAN_MANAGEMENT_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { name: locked.title }, newValue: { deleted: true },
              eventPayload: { workoutPlanId: id, name: locked.title },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: WORKOUT_PLAN_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
