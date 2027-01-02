// RESPONSIBILITY: Atomic orchestrator for diet plan create, update & guarded soft-delete mutations (Rules 8, 41, 103, 106).
// FLOW: CommandController -> IdempotencyService -> UnitOfWorkService -> Read/WriteRepo -> Outbox/Audit -> onAfterCommit cache bump.
import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_LIBRARY_DIET_PLANS_EVENTS } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans-events.constants';
import {
  DIET_PLAN_CACHE_CONFIG,
  DIET_PLAN_MESSAGES,
  DIET_PLAN_PATTERNS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans.constants';
import {
  getPgErrorCode,
  normalizeMeals,
  toNullableTrimmedString,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-domain/manager-library-diet-plans.domain';
import {
  DietPlanDuplicateTitleException,
  DietPlanEmptyUpdateException,
  DietPlanInUseException,
  DietPlanInvalidIdException,
  DietPlanInvalidValueException,
  DietPlanMutationFailedException,
  DietPlanNotFoundException,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-exceptions/manager-library-diet-plans.exceptions';
import { toDietPlanWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-mappers/manager-library-diet-plans.mapper';
import { ManagerLibraryDietPlansReadRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/manager-library-diet-plans-read.repository';
import { ManagerLibraryDietPlansWriteRepository } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/manager-library-diet-plans-write.repository';

import type {
  CreateDietPlanDto,
  UpdateDietPlanDto,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-dto/manager-library-diet-plans.dto';
import type { DietPlanEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-repositories/diet-plan.entity';
import type {
  DietPlanDeleteResultWire,
  DietPlanWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

@Injectable()
export class ManagerLibraryDietPlansOrchestratorService {
  private readonly logger = new Logger(ManagerLibraryDietPlansOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: ManagerLibraryDietPlansReadRepository,
    private readonly writeRepo: ManagerLibraryDietPlansWriteRepository,
  ) {}

  private async invalidateCache(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(DIET_PLAN_CACHE_CONFIG.NAMESPACE, gymId, DIET_PLAN_CACHE_CONFIG.LIST_VERSION_KEY);
    await this.redisCache.set(verKey, generateUuidV4(), DIET_PLAN_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private buildUpdatePatch(locked: DietPlanEntity, dto: UpdateDietPlanDto, actorId: string): QueryDeepPartialEntity<DietPlanEntity> {
    const deletionRequested = dto.deletionRequested ?? locked.deletionRequested;
    const deletionReason = dto.deletionRequested === false
      ? null
      : dto.deletionReason !== undefined
        ? toNullableTrimmedString(dto.deletionReason)
        : undefined;
    const existingPlanJson =
      typeof locked.planJson === 'object' && locked.planJson !== null && !Array.isArray(locked.planJson)
        ? locked.planJson
        : {};
    const planJson = dto.meals !== undefined ? { ...existingPlanJson, meals: normalizeMeals(dto.meals) } : undefined;
    return {
      ...(dto.name !== undefined ? { title: dto.name } : {}),
      ...(dto.goal !== undefined ? { goal: dto.goal } : {}),
      ...(dto.calories !== undefined ? { caloriesTarget: dto.calories } : {}),
      ...(dto.protein !== undefined ? { proteinG: dto.protein } : {}),
      ...(dto.carbs !== undefined ? { carbsG: dto.carbs } : {}),
      ...(dto.fats !== undefined ? { fatsG: dto.fats } : {}),
      ...(dto.description !== undefined ? { description: toNullableTrimmedString(dto.description) } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      ...(dto.deletionRequested !== undefined ? { deletionRequested } : {}),
      ...(deletionReason !== undefined ? { deletionReason } : {}),
      ...(planJson !== undefined ? { planJson: planJson as QueryDeepPartialEntity<Record<string, unknown>> } : {}),
      updatedById: actorId,
    };
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof DietPlanInvalidIdException ||
      error instanceof DietPlanInvalidValueException ||
      error instanceof DietPlanEmptyUpdateException ||
      error instanceof DietPlanNotFoundException ||
      error instanceof DietPlanDuplicateTitleException ||
      error instanceof DietPlanInUseException
    ) {
      throw error;
    }
    const code = getPgErrorCode(error);
    if (code === '23505') throw new DietPlanDuplicateTitleException();
    if (code === '23514') throw new DietPlanInvalidValueException();
    this.logger.error(`Diet plan ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new DietPlanMutationFailedException();
  }

  async createDietPlan(
    actor: AuthenticatedActor,
    dto: CreateDietPlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<DietPlanWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const meals = normalizeMeals(dto.meals);
    const deletionRequested = dto.deletionRequested ?? false;

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST /api/v1/manager/library/diet-plans', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const id = await this.writeRepo.insertDietPlan(session.manager, {
              gymId, branchId: null, title: dto.name, goal: dto.goal,
              caloriesTarget: dto.calories ?? null, proteinG: dto.protein ?? null,
              carbsG: dto.carbs ?? null, fatsG: dto.fats ?? null,
              description: toNullableTrimmedString(dto.description),
              isActive: dto.isActive ?? true, deletionRequested,
              deletionReason: deletionRequested ? toNullableTrimmedString(dto.deletionReason) : null,
              planJson: { meals } as QueryDeepPartialEntity<Record<string, unknown>>,
              createdById: actor.userId, updatedById: actor.userId,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_LIBRARY_DIET_PLANS_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { name: dto.name, goal: dto.goal, isActive: dto.isActive ?? true },
              eventPayload: { dietPlanId: id, name: dto.name, goal: dto.goal },
            });
            const created = await this.readRepo.findById(gymId, id, session.manager);
            if (!created) throw new DietPlanMutationFailedException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toDietPlanWire(created);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: DIET_PLAN_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  private hasActualChange(locked: DietPlanEntity, dto: UpdateDietPlanDto): boolean {
    if (dto.name !== undefined && dto.name !== locked.title) return true;
    if (dto.goal !== undefined && dto.goal !== locked.goal) return true;
    if (dto.calories !== undefined && dto.calories !== locked.caloriesTarget) return true;
    if (dto.protein !== undefined && dto.protein !== locked.proteinG) return true;
    if (dto.carbs !== undefined && dto.carbs !== locked.carbsG) return true;
    if (dto.fats !== undefined && dto.fats !== locked.fatsG) return true;
    if (dto.description !== undefined && toNullableTrimmedString(dto.description) !== locked.description) return true;
    if (dto.isActive !== undefined && dto.isActive !== locked.isActive) return true;
    const nextDeletionRequested = dto.deletionRequested ?? locked.deletionRequested;
    if (dto.deletionRequested !== undefined && dto.deletionRequested !== locked.deletionRequested) return true;
    if (dto.deletionRequested === false && locked.deletionReason !== null) return true;
    if (dto.deletionReason !== undefined && nextDeletionRequested !== false && toNullableTrimmedString(dto.deletionReason) !== locked.deletionReason) return true;
    if (dto.meals !== undefined) {
      const curMeals =
        typeof locked.planJson === 'object' && locked.planJson !== null && !Array.isArray(locked.planJson)
          ? (locked.planJson as { meals?: unknown }).meals ?? []
          : [];
      if (JSON.stringify(normalizeMeals(dto.meals)) !== JSON.stringify(curMeals)) return true;
    }
    return false;
  }

  async updateDietPlan(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateDietPlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<DietPlanWire>>> {
    if (!DIET_PLAN_PATTERNS.UUID.test(id)) throw new DietPlanInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH /api/v1/manager/library/diet-plans/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const hasField =
            dto.name !== undefined ||
            dto.goal !== undefined ||
            dto.calories !== undefined ||
            dto.protein !== undefined ||
            dto.carbs !== undefined ||
            dto.fats !== undefined ||
            dto.description !== undefined ||
            dto.meals !== undefined ||
            dto.isActive !== undefined ||
            dto.deletionRequested !== undefined ||
            dto.deletionReason !== undefined;
          if (!hasField) throw new DietPlanEmptyUpdateException();
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, id);
            if (!locked) throw new DietPlanNotFoundException();
            if (!this.hasActualChange(locked, dto)) return toDietPlanWire(locked);
            const affected = await this.writeRepo.updateDietPlanById(session.manager, gymId, id, this.buildUpdatePatch(locked, dto, actor.userId));
            if (affected === 0) throw new DietPlanNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_LIBRARY_DIET_PLANS_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { name: locked.title, goal: locked.goal, isActive: locked.isActive, deletionRequested: locked.deletionRequested },
              newValue: { name: dto.name ?? locked.title, goal: dto.goal ?? locked.goal, isActive: dto.isActive ?? locked.isActive, deletionRequested: dto.deletionRequested ?? locked.deletionRequested },
              eventPayload: { dietPlanId: id, name: dto.name ?? locked.title },
            });
            const updated = await this.readRepo.findById(gymId, id, session.manager);
            if (!updated) throw new DietPlanNotFoundException();
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return toDietPlanWire(updated);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: DIET_PLAN_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  async unassignDietPlan(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ dietPlanId: string; unassignedCount: number }>>> {
    if (!DIET_PLAN_PATTERNS.UUID.test(id)) throw new DietPlanInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `POST /api/v1/manager/library/diet-plans/${id}/unassign`, idempotencyKey, payload: { id } },
      async () => {
        try {
          const unassignedCount = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, id);
            if (!locked) throw new DietPlanNotFoundException();
            const rawResult: unknown = await session.manager.query(
              `UPDATE "assigned_diet_plans"
               SET "deleted_at" = now(), "updated_at" = now()
               WHERE "gym_id" = $1::uuid AND "diet_plan_id" = $2::uuid AND "deleted_at" IS NULL
               RETURNING "id"`,
              [gymId, id],
            );
            const rows = Array.isArray(rawResult) && Array.isArray(rawResult[0]) ? rawResult[0] : Array.isArray(rawResult) ? rawResult : [];
            const count = rows.length;
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_LIBRARY_DIET_PLANS_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { activeAssignments: count }, newValue: { unassignedCount: count },
              eventPayload: { dietPlanId: id, unassignedCount: count },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
            return count;
          });
          return {
            statusCode: HttpStatus.OK,
            body: {
              success: true,
              message: `Unassigned ${unassignedCount} active diet plan assignment(s).`,
              data: { dietPlanId: id, unassignedCount },
              requestId,
            },
          };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'unassign', gymId, requestId);
        }
      },
    );
  }

  async deleteDietPlan(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<DietPlanDeleteResultWire>>> {
    if (!DIET_PLAN_PATTERNS.UUID.test(id)) throw new DietPlanInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: gymId, endpoint: `DELETE /api/v1/manager/library/diet-plans/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, id);
            if (!locked) throw new DietPlanNotFoundException();
            const activeAssignments = await this.readRepo.countActiveAssignments(gymId, id, session.manager);
            if (activeAssignments > 0) throw new DietPlanInUseException();
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, id, actor.userId);
            if (affected === 0) throw new DietPlanNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_LIBRARY_DIET_PLANS_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { name: locked.title }, newValue: { deleted: true },
              eventPayload: { dietPlanId: id, name: locked.title },
            });
            session.onAfterCommit(() => this.invalidateCache(gymId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: DIET_PLAN_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }
}
