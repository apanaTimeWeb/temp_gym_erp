// RESPONSIBILITY: Atomic orchestrator for exercise create, update & soft-delete mutations (Rules 8, 41, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache invalidation.
import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_EXERCISE_LIBRARY_EVENTS } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-constants/manager-exercise-library-events.constants';
import {
  EXERCISE_CACHE_CONFIG,
  EXERCISE_MESSAGES,
  EXERCISE_PATTERNS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-constants/manager-exercise-library.constants';
import {
  isPgUniqueViolation,
  normalizeMuscleGroups,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-domain/manager-exercise-library.domain';
import {
  ExerciseDuplicateNameException,
  ExerciseEmptyUpdateException,
  ExerciseInvalidIdException,
  ExerciseMutationFailedException,
  ExerciseNotFoundException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-exceptions/manager-exercise-library.exceptions';
import { toExerciseWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-mappers/manager-exercise-library.mapper';
import { ExerciseDifficulty } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';
import { ManagerExerciseLibraryReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/manager-exercise-library-read.repository';
import { ManagerExerciseLibraryWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/manager-exercise-library-write.repository';

import type {
  CreateExerciseDto,
  UpdateExerciseDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-dto/manager-exercise-library.dto';
import type {
  ExerciseDeleteResultWire,
  ExerciseWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

@Injectable()
export class ManagerExerciseLibraryOrchestratorService {
  private readonly logger = new Logger(ManagerExerciseLibraryOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerExerciseLibraryReadRepository,
    private readonly writeRepo: ManagerExerciseLibraryWriteRepository,
  ) {}

  private async invalidateCache(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(EXERCISE_CACHE_CONFIG.NAMESPACE, gymId, EXERCISE_CACHE_CONFIG.LIST_VERSION_KEY);
    await this.redisCache.set(verKey, generateUuidV4(), EXERCISE_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (error instanceof ExerciseEmptyUpdateException || error instanceof ExerciseInvalidIdException || error instanceof ExerciseNotFoundException || error instanceof ExerciseDuplicateNameException) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new ExerciseDuplicateNameException();
    this.logger.error(`Exercise ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new ExerciseMutationFailedException();
  }

  async createExercise(
    actor: AuthenticatedActor,
    dto: CreateExerciseDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<ExerciseWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const groups = normalizeMuscleGroups(dto.muscleGroup);

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/manager/workouts/exercises', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const id = await this.writeRepo.insertExercise(session.manager, {
              gymId, branchId: null, name: dto.name,
              muscleGroup: groups[0] ?? 'General', muscleGroups: groups,
              equipment: dto.equipment ?? 'Bodyweight',
              difficulty: dto.difficulty ?? ExerciseDifficulty.BEGINNER,
              category: dto.category ?? null, instructions: dto.instructions ?? null,
              createdById: actor.userId, updatedById: actor.userId,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_EXERCISE_LIBRARY_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { name: dto.name, difficulty: dto.difficulty ?? ExerciseDifficulty.BEGINNER },
              eventPayload: { exerciseId: id, name: dto.name },
            });
            const created = await this.readRepo.findById(gymId, id, session.manager);
            if (!created) throw new ExerciseMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toExerciseWire(created);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: EXERCISE_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  async updateExercise(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateExerciseDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<ExerciseWire>>> {
    if (!EXERCISE_PATTERNS.UUID.test(id)) throw new ExerciseInvalidIdException();
    const hasField =
      dto.name !== undefined ||
      dto.muscleGroup !== undefined ||
      dto.equipment !== undefined ||
      dto.difficulty !== undefined ||
      dto.category !== undefined ||
      dto.instructions !== undefined;
    if (!hasField) throw new ExerciseEmptyUpdateException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/manager/workouts/exercises/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, id);
            if (!locked) throw new ExerciseNotFoundException();
            const groups = dto.muscleGroup !== undefined ? normalizeMuscleGroups(dto.muscleGroup) : undefined;
            const sameGroups =
              groups === undefined ||
              JSON.stringify(groups) === JSON.stringify(Array.isArray(locked.muscleGroups) ? locked.muscleGroups : []);
            const noChange =
              (dto.name === undefined || dto.name === locked.name) &&
              sameGroups &&
              (dto.equipment === undefined || dto.equipment === (locked.equipment ?? null)) &&
              (dto.difficulty === undefined || dto.difficulty === locked.difficulty) &&
              (dto.category === undefined || dto.category === (locked.category ?? null)) &&
              (dto.instructions === undefined || dto.instructions === (locked.instructions ?? null));
            if (noChange) {
              const existing = await this.readRepo.findById(gymId, id, session.manager);
              if (!existing) throw new ExerciseNotFoundException();
              return toExerciseWire(existing);
            }
            const affected = await this.writeRepo.updateExerciseById(session.manager, gymId, id, {
              ...(dto.name !== undefined ? { name: dto.name } : {}),
              ...(groups !== undefined ? { muscleGroups: groups, muscleGroup: groups[0] ?? locked.muscleGroup } : {}),
              ...(dto.equipment !== undefined ? { equipment: dto.equipment } : {}),
              ...(dto.difficulty !== undefined ? { difficulty: dto.difficulty } : {}),
              ...(dto.category !== undefined ? { category: dto.category } : {}),
              ...(dto.instructions !== undefined ? { instructions: dto.instructions } : {}),
              updatedById: actor.userId,
            });
            if (affected === 0) throw new ExerciseNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_EXERCISE_LIBRARY_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { name: locked.name, difficulty: locked.difficulty },
              newValue: { name: dto.name ?? locked.name, difficulty: dto.difficulty ?? locked.difficulty },
              eventPayload: { exerciseId: id, name: dto.name ?? locked.name },
            });
            const updated = await this.readRepo.findById(gymId, id, session.manager);
            if (!updated) throw new ExerciseNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toExerciseWire(updated);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: EXERCISE_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  async deleteExercise(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<ExerciseDeleteResultWire>>> {
    if (!EXERCISE_PATTERNS.UUID.test(id)) throw new ExerciseInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `DELETE /api/v1/manager/workouts/exercises/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, id);
            if (!locked) throw new ExerciseNotFoundException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, id, actor.userId);
            if (affected === 0) throw new ExerciseNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_EXERCISE_LIBRARY_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { name: locked.name }, newValue: { deleted: true },
              eventPayload: { exerciseId: id, name: locked.name },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: EXERCISE_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
