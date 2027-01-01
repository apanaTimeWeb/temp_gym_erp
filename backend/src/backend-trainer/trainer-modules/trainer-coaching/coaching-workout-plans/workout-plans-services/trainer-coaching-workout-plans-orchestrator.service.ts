// RESPONSIBILITY: Transactional orchestrator for trainer workout plans CRUD & batch assign with Rule 103 idempotency and outbox events (Rules 8A.1, 22, 30, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> Read/WriteRepo -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_WORKOUT_PLAN_AUDIT_ENTITY,
  TRAINER_WORKOUT_PLAN_ENDPOINTS,
  TRAINER_WORKOUT_PLAN_EVENTS,
  TRAINER_WORKOUT_PLAN_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';
import {
  assertValidWorkoutDateRange,
  deduplicateIds,
  normalizeWorkoutPlanLevel,
  normalizeWorkoutPlanTags,
  toDbGoalColumn,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-domain/trainer-coaching-workout-plans.domain';
import {
  TrainerWorkoutPlanDuplicateTitleException,
  TrainerWorkoutPlanEmptyUpdateException,
  TrainerWorkoutPlanExercisesRequiredException,
  TrainerWorkoutPlanInactiveException,
  TrainerWorkoutPlanInUseException,
  TrainerWorkoutPlanMemberNotAssignedException,
  TrainerWorkoutPlanNotFoundException,
  TrainerWorkoutPlanStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-exceptions/trainer-coaching-workout-plans.exceptions';
import {
  mapWorkoutPlanDomainToWire,
  mapWorkoutPlanRowToDomain,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-mappers/trainer-coaching-workout-plans.mapper';
import { TrainerWorkoutPlanReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-repositories/trainer-coaching-workout-plans-read.repository';
import { TrainerWorkoutPlanWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-repositories/trainer-coaching-workout-plans-write.repository';

import type {
  AssignTrainerWorkoutPlanDto,
  CreateTrainerWorkoutPlanDto,
  TrainerWorkoutPlanExerciseItemDto,
  UpdateTrainerWorkoutPlanDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-dto/trainer-coaching-workout-plans-write.dto';
import type {
  TrainerWorkoutAssignResultWireData,
  TrainerWorkoutPlanCommandOutcome,
  TrainerWorkoutPlanExerciseItem,
  TrainerWorkoutPlanJsonMeta,
  TrainerWorkoutPlanWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

function toExerciseItems(raw?: TrainerWorkoutPlanExerciseItemDto[]): TrainerWorkoutPlanExerciseItem[] {
  if (!raw) return [];
  return raw.map((item, idx) => ({
    ...(item.exerciseId ? { exerciseId: item.exerciseId } : {}),
    name: item.name, sets: item.sets, reps: item.reps, weight: item.weight ?? '', restTime: item.restTime ?? '',
    ...(item.day ? { day: item.day } : {}), sortOrder: item.sortOrder ?? idx,
  }));
}

function buildPlanMeta(
  levelLabel: TrainerWorkoutPlanJsonMeta['levelLabel'],
  f: { focus: string; goal?: string | null; startDate?: string | null; endDate?: string | null; instructions?: string | null; assignedMemberId?: string | null; workoutExercises: TrainerWorkoutPlanExerciseItem[] },
): TrainerWorkoutPlanJsonMeta {
  return {
    ...(levelLabel === 'All Levels' ? { levelLabel } : {}), focus: f.focus,
    ...(f.goal ? { goal: f.goal } : {}), ...(f.startDate ? { startDate: f.startDate } : {}),
    ...(f.endDate ? { endDate: f.endDate } : {}), ...(f.instructions ? { instructions: f.instructions } : {}),
    ...(f.assignedMemberId ? { assignedMemberId: f.assignedMemberId } : {}), workoutExercises: f.workoutExercises,
  };
}

/** Coordinates idempotent TENANT_DB transactions for trainer workout plans. */
@Injectable()
export class TrainerWorkoutPlanOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: TrainerWorkoutPlanReadRepository,
    private readonly writeRepo: TrainerWorkoutPlanWriteRepository,
  ) {}

  /** Creates a gym workout plan template with atomic outbox event + redacted audit entry. */
  async createPlan(
    actor: AuthenticatedActor,
    dto: CreateTrainerWorkoutPlanDto,
    idempotencyKey?: string,
  ): Promise<TrainerWorkoutPlanCommandOutcome<TrainerWorkoutPlanWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_WORKOUT_PLAN_ENDPOINTS.CREATE, idempotencyKey, payload: dto },
      async () => {
        const level = normalizeWorkoutPlanLevel(dto.level);
        assertValidWorkoutDateRange(dto.startDate, dto.endDate);
        const items = toExerciseItems(dto.workoutExercises);
        const exercisesCount = dto.workoutExercises === undefined ? dto.exercises : items.length;
        if (exercisesCount < 1) throw new TrainerWorkoutPlanExercisesRequiredException();
        if (await this.readRepo.doesTitleExist(gymId, dto.name)) throw new TrainerWorkoutPlanDuplicateTitleException();
        const planJson = buildPlanMeta(level.wire, {
          focus: dto.focus, goal: dto.goal, startDate: dto.startDate, endDate: dto.endDate,
          instructions: dto.instructions, assignedMemberId: dto.assignedMemberId, workoutExercises: items,
        });
        const data = await this.unitOfWork.execute(dataSource, async (session) => {
          const row = await this.writeRepo.insertPlan(session.manager, {
            gymId, branchId, actorUserId: actor.userId, title: dto.name, goalColumn: toDbGoalColumn(dto.focus),
            level: level.db, daysCount: dto.days, exercisesCount, duration: dto.duration,
            tags: normalizeWorkoutPlanTags(dto.tags), planJson,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_WORKOUT_PLAN_EVENTS.CREATED, entityType: TRAINER_WORKOUT_PLAN_AUDIT_ENTITY.PLAN,
            entityId: row.id, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { workoutPlanId: row.id, level: level.db, daysCount: dto.days, exercisesCount },
          });
          return mapWorkoutPlanDomainToWire(mapWorkoutPlanRowToDomain(row));
        });
        return { statusCode: HttpStatus.CREATED, body: { success: true as const, message: TRAINER_WORKOUT_PLAN_MESSAGES.CREATED, data, requestId } };
      },
    );
  }

  /** Updates an existing gym workout plan template preserving omitted fields. */
  async updatePlan(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateTrainerWorkoutPlanDto,
    idempotencyKey?: string,
  ): Promise<TrainerWorkoutPlanCommandOutcome<TrainerWorkoutPlanWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_WORKOUT_PLAN_ENDPOINTS.UPDATE(id), idempotencyKey, payload: { id, ...dto } },
      async () => {
        const hasField =
          dto.name !== undefined ||
          dto.level !== undefined ||
          dto.days !== undefined ||
          dto.exercises !== undefined ||
          dto.focus !== undefined ||
          dto.duration !== undefined ||
          dto.tags !== undefined ||
          dto.goal !== undefined ||
          dto.startDate !== undefined ||
          dto.endDate !== undefined ||
          dto.instructions !== undefined ||
          dto.assignedMemberId !== undefined ||
          dto.workoutExercises !== undefined;
        if (!hasField) throw new TrainerWorkoutPlanEmptyUpdateException();
        const existingRow = await this.readRepo.findPlanById(gymId, id);
        if (!existingRow) throw new TrainerWorkoutPlanNotFoundException();
        const cur = mapWorkoutPlanRowToDomain(existingRow);
        const title = dto.name ?? cur.title;
        if (dto.name && (await this.readRepo.doesTitleExist(gymId, title, id))) throw new TrainerWorkoutPlanDuplicateTitleException();
        const level = dto.level ? normalizeWorkoutPlanLevel(dto.level) : { db: cur.levelDb, wire: cur.levelWire };
        const startDate = dto.startDate !== undefined ? dto.startDate || null : cur.startDate;
        const endDate = dto.endDate !== undefined ? dto.endDate || null : cur.endDate;
        assertValidWorkoutDateRange(startDate, endDate);
        const focus = dto.focus ?? cur.focus;
        const items = dto.workoutExercises !== undefined ? toExerciseItems(dto.workoutExercises) : cur.workoutExercises;
        const exercisesCount = dto.workoutExercises !== undefined ? items.length : (dto.exercises ?? cur.exercisesCount);
        const planJson = buildPlanMeta(level.wire, {
          focus, goal: dto.goal !== undefined ? dto.goal : cur.goal, startDate, endDate,
          instructions: dto.instructions !== undefined ? dto.instructions : cur.instructions,
          assignedMemberId: dto.assignedMemberId !== undefined ? dto.assignedMemberId : cur.assignedMemberId,
          workoutExercises: items,
        });
        const data = await this.unitOfWork.execute(dataSource, async (session) => {
          const row = await this.writeRepo.updatePlan(session.manager, {
            gymId, id, actorUserId: actor.userId, title, goalColumn: toDbGoalColumn(focus),
            level: level.db, daysCount: dto.days ?? cur.daysCount, exercisesCount, duration: dto.duration ?? cur.duration,
            tags: dto.tags !== undefined ? normalizeWorkoutPlanTags(dto.tags) : cur.tags, planJson,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_WORKOUT_PLAN_EVENTS.UPDATED, entityType: TRAINER_WORKOUT_PLAN_AUDIT_ENTITY.PLAN,
            entityId: id, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { workoutPlanId: id, level: level.db, exercisesCount },
          });
          return mapWorkoutPlanDomainToWire(mapWorkoutPlanRowToDomain(row));
        });
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_WORKOUT_PLAN_MESSAGES.UPDATED, data, requestId } };
      },
    );
  }

  /** Batch-assigns an active workout plan to verified trainer-assigned members atomically. */
  async assignPlan(
    actor: AuthenticatedActor,
    id: string,
    dto: AssignTrainerWorkoutPlanDto,
    idempotencyKey?: string,
  ): Promise<TrainerWorkoutPlanCommandOutcome<TrainerWorkoutAssignResultWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const uniqueMemberIds = deduplicateIds(dto.memberIds);
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_WORKOUT_PLAN_ENDPOINTS.ASSIGN(id), idempotencyKey, payload: { id, memberIds: uniqueMemberIds } },
      async () => {
        const plan = await this.readRepo.findPlanById(gymId, id);
        if (!plan) throw new TrainerWorkoutPlanNotFoundException();
        if (!plan.is_active) throw new TrainerWorkoutPlanInactiveException();
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerWorkoutPlanStaffMissingException();
        const authorizedIds = await this.readRepo.findAuthorizedMemberIds(gymId, branchId, staff.id, uniqueMemberIds);
        if (authorizedIds.length !== uniqueMemberIds.length) throw new TrainerWorkoutPlanMemberNotAssignedException();
        await this.unitOfWork.execute(dataSource, async (session) => {
          const tzRows = (await session.manager.query(
            `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`,
            [gymId],
          )) as Array<{ business_timezone?: string | null }>;
          const rawTz = tzRows[0]?.business_timezone?.trim();
          const tz = rawTz && isValidIanaTimezone(rawTz) ? rawTz : 'Asia/Kolkata';
          const today = formatDateInTimezone(new Date(), tz);
          await this.writeRepo.upsertMemberAssignments(session.manager, gymId, branchId, id, uniqueMemberIds, today);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_WORKOUT_PLAN_EVENTS.ASSIGNED, entityType: TRAINER_WORKOUT_PLAN_AUDIT_ENTITY.ASSIGNMENT,
            entityId: id, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { workoutPlanId: id, assignedCount: uniqueMemberIds.length },
          });
        });
        return {
          statusCode: HttpStatus.OK,
          body: { success: true as const, message: TRAINER_WORKOUT_PLAN_MESSAGES.ASSIGNED, data: { workoutPlanId: id, assignedMemberIds: uniqueMemberIds }, requestId },
        };
      },
    );
  }

  /** Soft-deletes a workout plan returning data: null matching FE Zod z.null(). */
  async deletePlan(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey?: string,
  ): Promise<TrainerWorkoutPlanCommandOutcome<null>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_WORKOUT_PLAN_ENDPOINTS.DELETE(id), idempotencyKey, payload: { id } },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const usageRows = (await session.manager.query(
            `SELECT COUNT(*)::int AS "cnt" FROM "assigned_workout_plans" WHERE "gym_id" = $1::uuid AND "workout_plan_id" = $2::uuid AND "deleted_at" IS NULL`,
            [gymId, id],
          )) as Array<{ cnt?: number }>;
          if (Number(usageRows[0]?.cnt ?? 0) > 0) throw new TrainerWorkoutPlanInUseException();
          await this.writeRepo.softDeletePlan(session.manager, gymId, actor.userId, id);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_WORKOUT_PLAN_EVENTS.DELETED, entityType: TRAINER_WORKOUT_PLAN_AUDIT_ENTITY.PLAN,
            entityId: id, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { workoutPlanId: id, deleted: true },
          });
        });
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_WORKOUT_PLAN_MESSAGES.DELETED, data: null, requestId } };
      },
    );
  }

  private readScope(): { gymId: string; branchId: string | null; requestId: string } {
    return {
      gymId: this.tenantContext.getGymId(),
      branchId: this.tenantContext.getTenantScope().branchId ?? null,
      requestId: this.tenantContext.getRequestId(),
    };
  }
}
