// RESPONSIBILITY: Orchestrates idempotent exercise create, update, and soft-delete atomically with outbox + redacted audit (Rules 8A.1, 8B, 29, 30, 46, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService(TENANT_DB) -> UnitOfWork(TENANT_DB) -> WriteRepo -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_EXERCISE_BOUNDS,
  TRAINER_EXERCISE_ENDPOINTS,
  TRAINER_EXERCISE_EVENTS,
  TRAINER_EXERCISE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';
import { normalizeDifficultyToDb } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-domain/trainer-coaching-exercise-management.domain';
import {
  TrainerExerciseDuplicateNameException,
  TrainerExerciseEmptyUpdateException,
  TrainerExerciseInvalidContentException,
  TrainerExerciseInvalidDifficultyException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-exceptions/trainer-coaching-exercise-management.exceptions';
import { TrainerExerciseMapper } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-mappers/trainer-coaching-exercise-management.mapper';
import { TrainerExerciseReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-repositories/trainer-coaching-exercise-management-read.repository';
import { TrainerExerciseWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-repositories/trainer-coaching-exercise-management-write.repository';

import type {
  CreateTrainerExerciseDto,
  UpdateTrainerExerciseDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-dto/trainer-coaching-exercise-management-write.dto';
import type { ExercisePatchInput } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-repositories/trainer-coaching-exercise-management-write.repository';
import type {
  TrainerExerciseCommandResult,
  TrainerExerciseWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Orchestrator owning single-DB TENANT_DB exercise library mutations. */
@Injectable()
export class TrainerExerciseOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: TrainerExerciseReadRepository,
    private readonly writeRepo: TrainerExerciseWriteRepository,
  ) {}

  /** Creates a gym-scoped exercise after uniqueness & difficulty normalization. */
  async createExercise(
    actor: AuthenticatedActor,
    dto: CreateTrainerExerciseDto,
    idempotencyKey: string | undefined,
  ): Promise<TrainerExerciseCommandResult<TrainerExerciseWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_EXERCISE_ENDPOINTS.CREATE, idempotencyKey, payload: dto },
      async () => {
        const difficulty = normalizeDifficultyToDb(dto.difficulty);
        if (!difficulty) throw new TrainerExerciseInvalidDifficultyException();
        const name = sanitizePlainText(dto.name);
        const muscle = sanitizePlainText(dto.muscle);
        if (name.length < TRAINER_EXERCISE_BOUNDS.NAME_MIN || muscle.length < TRAINER_EXERCISE_BOUNDS.MUSCLE_MIN) {
          throw new TrainerExerciseInvalidContentException();
        }
        if (await this.readRepo.existsByName(gymId, name)) throw new TrainerExerciseDuplicateNameException();
        const cleanedGroups = dto.muscleGroup?.length ? dto.muscleGroup.map(sanitizePlainText).filter(Boolean) : [];
        const muscleGroups = cleanedGroups.length > 0 ? cleanedGroups : [muscle];

        const row = await this.unitOfWork.execute(dataSource, async (session) => {
          const created = await this.writeRepo.createExercise(session.manager, {
            gymId, branchId, actorId: actor.userId, name, muscleGroup: muscle, muscleGroups,
            category: dto.category ? sanitizePlainText(dto.category) : muscle,
            equipment: dto.equipment ? sanitizePlainText(dto.equipment) : null,
            difficulty, instructions: dto.instructions ? sanitizePlainText(dto.instructions) : null,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_EXERCISE_EVENTS.CREATED, gymId, branchId, actorId: actor.userId,
            exerciseId: created.id, correlationId: requestId, payload: { exerciseId: created.id, name: created.name },
          });
          return created;
        });

        const data = TrainerExerciseMapper.toWire(TrainerExerciseMapper.toDomain(row));
        return { statusCode: HttpStatus.CREATED, body: { success: true as const, message: TRAINER_EXERCISE_MESSAGES.CREATED, data, requestId } };
      },
    );
  }

  /** Updates an existing active exercise inside gym_id scope. */
  async updateExercise(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateTrainerExerciseDto,
    idempotencyKey: string | undefined,
  ): Promise<TrainerExerciseCommandResult<TrainerExerciseWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_EXERCISE_ENDPOINTS.UPDATE(id), idempotencyKey, payload: dto },
      async () => {
        const patch = await this.buildUpdatePatch(gymId, id, dto);
        if (Object.keys(patch).length === 0) throw new TrainerExerciseEmptyUpdateException();
        const existing = await this.readRepo.findById(gymId, id);
        if (existing) {
          const existingGroups = Array.isArray(existing.muscle_groups) ? existing.muscle_groups : [];
          const noChange =
            (patch.name === undefined || patch.name === existing.name) &&
            (patch.muscleGroup === undefined || patch.muscleGroup === existing.muscle_group) &&
            (patch.muscleGroups === undefined || JSON.stringify(patch.muscleGroups) === JSON.stringify(existingGroups)) &&
            (patch.category === undefined || patch.category === (existing.category ?? null)) &&
            (patch.equipment === undefined || patch.equipment === (existing.equipment ?? null)) &&
            (patch.difficulty === undefined || patch.difficulty === existing.difficulty) &&
            (patch.instructions === undefined || patch.instructions === (existing.instructions ?? null));
          if (noChange) {
            const data = TrainerExerciseMapper.toWire(TrainerExerciseMapper.toDomain(existing));
            return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_EXERCISE_MESSAGES.UPDATED, data, requestId } };
          }
        }
        const row = await this.unitOfWork.execute(dataSource, async (session) => {
          const updated = await this.writeRepo.updateExercise(session.manager, gymId, actor.userId, id, patch);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_EXERCISE_EVENTS.UPDATED, gymId, branchId, actorId: actor.userId,
            exerciseId: id, correlationId: requestId, payload: { exerciseId: id, fieldsChanged: Object.keys(patch) },
          });
          return updated;
        });
        const data = TrainerExerciseMapper.toWire(TrainerExerciseMapper.toDomain(row));
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_EXERCISE_MESSAGES.UPDATED, data, requestId } };
      },
    );
  }

  /** Soft-deletes an active exercise and returns data: null matching FE Zod schema. */
  async deleteExercise(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<TrainerExerciseCommandResult<null>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getTenantScope().branchId ?? null;
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_EXERCISE_ENDPOINTS.DELETE(id), idempotencyKey, payload: { deleted: true, id } },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          await this.writeRepo.softDeleteExercise(session.manager, gymId, actor.userId, id);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_EXERCISE_EVENTS.DELETED, gymId, branchId, actorId: actor.userId,
            exerciseId: id, correlationId: requestId, payload: { exerciseId: id, deleted: true },
          });
        });
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_EXERCISE_MESSAGES.DELETED, data: null, requestId } };
      },
    );
  }

  private async buildUpdatePatch(gymId: string, id: string, dto: UpdateTrainerExerciseDto): Promise<ExercisePatchInput> {
    const difficulty = dto.difficulty !== undefined ? normalizeDifficultyToDb(dto.difficulty) : undefined;
    if (dto.difficulty !== undefined && !difficulty) throw new TrainerExerciseInvalidDifficultyException();
    const name = dto.name !== undefined ? sanitizePlainText(dto.name) : undefined;
    if (name !== undefined && name.length < TRAINER_EXERCISE_BOUNDS.NAME_MIN) throw new TrainerExerciseInvalidContentException();
    if (name && (await this.readRepo.existsByName(gymId, name, id))) throw new TrainerExerciseDuplicateNameException();
    const muscle = dto.muscle !== undefined ? sanitizePlainText(dto.muscle) : undefined;
    if (muscle !== undefined && muscle.length < TRAINER_EXERCISE_BOUNDS.MUSCLE_MIN) throw new TrainerExerciseInvalidContentException();
    const cleanedGroups = dto.muscleGroup?.length ? dto.muscleGroup.map(sanitizePlainText).filter(Boolean) : undefined;
    if (muscle === undefined && cleanedGroups !== undefined && cleanedGroups.length === 0) {
      throw new TrainerExerciseInvalidContentException();
    }
    return {
      ...(name !== undefined ? { name } : {}),
      ...(muscle !== undefined
        ? { muscleGroup: muscle, muscleGroups: cleanedGroups && cleanedGroups.length > 0 ? cleanedGroups : [muscle] }
        : cleanedGroups && cleanedGroups.length > 0
          ? { muscleGroups: cleanedGroups }
          : {}),
      ...(dto.category !== undefined ? { category: sanitizePlainText(dto.category) } : {}),
      ...(dto.equipment !== undefined ? { equipment: sanitizePlainText(dto.equipment) } : {}),
      ...(difficulty !== undefined && difficulty !== null ? { difficulty } : {}),
      ...(dto.instructions !== undefined ? { instructions: sanitizePlainText(dto.instructions) } : {}),
    };
  }
}
