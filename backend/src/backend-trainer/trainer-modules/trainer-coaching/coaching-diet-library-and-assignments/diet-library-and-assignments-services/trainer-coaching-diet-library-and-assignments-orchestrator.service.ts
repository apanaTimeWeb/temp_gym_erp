// RESPONSIBILITY: Transactional orchestrator for diet plan CRUD, deletion requests, and member assignment with Rule 103 idempotency (Rules 8A.1, 22, 30, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService.executeOnce -> UnitOfWork(TENANT_DB) -> Read/WriteRepo -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { formatDateInTimezone, isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  TRAINER_DIET_AUDIT_ENTITY,
  TRAINER_DIET_ENDPOINTS,
  TRAINER_DIET_EVENTS,
  TRAINER_DIET_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';
import { normalizeDietMeals } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-domain/trainer-coaching-diet-library-and-assignments.domain';
import {
  TrainerDietDuplicateTitleException,
  TrainerDietEmptyUpdateException,
  TrainerDietInactiveException,
  TrainerDietMemberNotAssignedException,
  TrainerDietNotFoundException,
  TrainerDietStaffMissingException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-exceptions/trainer-coaching-diet-library-and-assignments.exceptions';
import {
  mapDietPlanDomainToWire,
  mapDietPlanRowToDomain,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-mappers/trainer-coaching-diet-library-and-assignments.mapper';
import { TrainerDietReadRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-repositories/trainer-coaching-diet-library-and-assignments-read.repository';
import { TrainerDietWriteRepository } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-repositories/trainer-coaching-diet-library-and-assignments-write.repository';

import type {
  AssignTrainerMemberDietDto,
  CreateTrainerDietPlanDto,
  RequestTrainerDietDeletionDto,
  UpdateTrainerDietPlanDto,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-dto/trainer-coaching-diet-library-and-assignments-write.dto';
import type {
  TrainerDietAssignedMemberWireData,
  TrainerDietCommandOutcome,
  TrainerDietPlanWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

/** Coordinates idempotent TENANT_DB transactions for trainer diet library. */
@Injectable()
export class TrainerDietOrchestratorService {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: TrainerDietReadRepository,
    private readonly writeRepo: TrainerDietWriteRepository,
  ) {}

  /** Creates a gym diet plan template recording staff creator name and atomic outbox event. */
  async createDietPlan(actor: AuthenticatedActor, dto: CreateTrainerDietPlanDto, idempotencyKey?: string): Promise<TrainerDietCommandOutcome<TrainerDietPlanWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_DIET_ENDPOINTS.CREATE, idempotencyKey, payload: dto },
      async () => {
        if (await this.readRepo.doesTitleExist(gymId, dto.name)) throw new TrainerDietDuplicateTitleException();
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        const meals = normalizeDietMeals(dto.meals ?? []);
        const data = await this.unitOfWork.execute(dataSource, async (session) => {
          const row = await this.writeRepo.insertDietPlan(session.manager, {
            gymId, branchId, actorUserId: actor.userId, actorName: staff?.full_name ?? null,
            title: dto.name, goal: dto.goal, caloriesTarget: dto.calories ?? null,
            proteinG: dto.protein ?? null, carbsG: dto.carbs ?? null, fatsG: dto.fats ?? null,
            description: dto.description ?? null, meals,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_DIET_EVENTS.CREATED, entityType: TRAINER_DIET_AUDIT_ENTITY.PLAN,
            entityId: row.id, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { dietPlanId: row.id, goal: dto.goal, mealCount: meals.length },
          });
          return mapDietPlanDomainToWire(mapDietPlanRowToDomain(row));
        });
        return { statusCode: HttpStatus.CREATED, body: { success: true as const, message: TRAINER_DIET_MESSAGES.CREATED, data, requestId } };
      },
    );
  }

  /** Updates an existing diet plan template preserving omitted fields. */
  async updateDietPlan(actor: AuthenticatedActor, id: string, dto: UpdateTrainerDietPlanDto, idempotencyKey?: string): Promise<TrainerDietCommandOutcome<TrainerDietPlanWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_DIET_ENDPOINTS.UPDATE(id), idempotencyKey, payload: { id, ...dto } },
      async () => {
        const hasField =
          dto.name !== undefined ||
          dto.goal !== undefined ||
          dto.calories !== undefined ||
          dto.protein !== undefined ||
          dto.carbs !== undefined ||
          dto.fats !== undefined ||
          dto.description !== undefined ||
          dto.meals !== undefined;
        if (!hasField) throw new TrainerDietEmptyUpdateException();
        const existingRow = await this.readRepo.findDietPlanById(gymId, id);
        if (!existingRow) throw new TrainerDietNotFoundException();
        const cur = mapDietPlanRowToDomain(existingRow);
        const title = dto.name ?? cur.name;
        if (dto.name && (await this.readRepo.doesTitleExist(gymId, title, id))) throw new TrainerDietDuplicateTitleException();
        const meals = dto.meals !== undefined ? normalizeDietMeals(dto.meals) : cur.meals;
        const data = await this.unitOfWork.execute(dataSource, async (session) => {
          const row = await this.writeRepo.updateDietPlan(session.manager, {
            gymId, id, actorUserId: actor.userId, title, goal: dto.goal ?? cur.goal,
            caloriesTarget: dto.calories !== undefined ? dto.calories : cur.calories,
            proteinG: dto.protein !== undefined ? dto.protein : cur.protein,
            carbsG: dto.carbs !== undefined ? dto.carbs : cur.carbs,
            fatsG: dto.fats !== undefined ? dto.fats : cur.fats,
            description: dto.description !== undefined ? dto.description : cur.description,
            meals,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_DIET_EVENTS.UPDATED, entityType: TRAINER_DIET_AUDIT_ENTITY.PLAN,
            entityId: id, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { dietPlanId: id, goal: row.goal, mealCount: meals.length },
          });
          return mapDietPlanDomainToWire(mapDietPlanRowToDomain(row));
        });
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_DIET_MESSAGES.UPDATED, data, requestId } };
      },
    );
  }

  /** Submits a manager-approval deletion request (omits raw reason text from audit/outbox). */
  async requestDeletion(actor: AuthenticatedActor, id: string, dto: RequestTrainerDietDeletionDto, idempotencyKey?: string): Promise<TrainerDietCommandOutcome<TrainerDietPlanWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_DIET_ENDPOINTS.REQUEST_DELETION(id), idempotencyKey, payload: { id, reason: dto.reason } },
      async () => {
        const data = await this.unitOfWork.execute(dataSource, async (session) => {
          const row = await this.writeRepo.flagDeletionRequested(session.manager, gymId, actor.userId, id, dto.reason);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_DIET_EVENTS.DELETION_REQUESTED, entityType: TRAINER_DIET_AUDIT_ENTITY.PLAN,
            entityId: id, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { dietPlanId: id, deletionRequested: true, hasReason: dto.reason.trim().length > 0 },
          });
          return mapDietPlanDomainToWire(mapDietPlanRowToDomain(row));
        });
        return { statusCode: HttpStatus.OK, body: { success: true as const, message: TRAINER_DIET_MESSAGES.DELETION_REQUESTED, data, requestId } };
      },
    );
  }

  /** Assigns an active diet plan to a verified trainer-assigned member atomically. */
  async assignDietToMember(actor: AuthenticatedActor, memberId: string, dto: AssignTrainerMemberDietDto, idempotencyKey?: string): Promise<TrainerDietCommandOutcome<TrainerDietAssignedMemberWireData>> {
    const { gymId, branchId, requestId } = this.readScope();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    return this.idempotency.executeOnce(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: TRAINER_DIET_ENDPOINTS.ASSIGN_MEMBER(memberId), idempotencyKey, payload: { memberId, dietPlanId: dto.dietPlanId } },
      async () => {
        const staff = await this.readRepo.findTrainerStaffByUserId(gymId, actor.userId);
        if (!staff) throw new TrainerDietStaffMissingException();
        const member = await this.readRepo.findAuthorizedMember(gymId, branchId, staff.id, memberId);
        if (!member) throw new TrainerDietMemberNotAssignedException();
        const plan = await this.readRepo.findDietPlanById(gymId, dto.dietPlanId);
        if (!plan) throw new TrainerDietNotFoundException();
        if (!plan.is_active) throw new TrainerDietInactiveException();
        await this.unitOfWork.execute(dataSource, async (session) => {
          const tzRows = (await session.manager.query(
            `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`,
            [gymId],
          )) as Array<{ business_timezone?: string | null }>;
          const rawTz = tzRows[0]?.business_timezone?.trim();
          const tz = rawTz && isValidIanaTimezone(rawTz) ? rawTz : 'Asia/Kolkata';
          const today = formatDateInTimezone(new Date(), tz);
          await this.writeRepo.assignDietToMember(session.manager, gymId, branchId, memberId, dto.dietPlanId, today);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: TRAINER_DIET_EVENTS.ASSIGNED, entityType: TRAINER_DIET_AUDIT_ENTITY.ASSIGNMENT,
            entityId: memberId, gymId, branchId, actorId: actor.userId, correlationId: requestId,
            payload: { memberId, dietPlanId: dto.dietPlanId },
          });
        });
        return {
          statusCode: HttpStatus.OK,
          body: { success: true as const, message: TRAINER_DIET_MESSAGES.ASSIGNED, data: { id: member.id, name: member.full_name, assignedDietPlanId: dto.dietPlanId }, requestId },
        };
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
