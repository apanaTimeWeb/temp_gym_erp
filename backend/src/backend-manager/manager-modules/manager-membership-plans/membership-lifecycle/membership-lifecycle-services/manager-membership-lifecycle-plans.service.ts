// RESPONSIBILITY: Handles plan CRUD mutations and manager plan change requests atomically (Rules 8, 39A, 41, 103, 106, 109).
// FLOW: CommandController -> PlansService -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache bump.

import { randomBytes } from 'node:crypto';

import { BadRequestException, ConflictException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle-events.constants';
import {
  MEMBERSHIP_AUDIT_ENTITIES,
  MEMBERSHIP_CACHE_CONFIG,
  MEMBERSHIP_LIMITS,
  MEMBERSHIP_MESSAGES,
  MEMBERSHIP_PATTERNS,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';
import {
  addCalendarDays,
  isPgUniqueViolation,
  resolveAuthoritativePlanPriceMinor,
  taxPercentToBps,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-domain/manager-membership-lifecycle.domain';
import {
  MembershipInvalidIdException,
  MembershipMutationFailedException,
  MembershipPlanDuplicateException,
  MembershipPlanInUseException,
  MembershipPlanNotFoundException,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-exceptions/manager-membership-lifecycle.exceptions';
import { toPlanWire } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-mappers/manager-membership-lifecycle.mapper';
import { ManagerMembershipPlansRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-plans.repository';
import { ManagerMembershipSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-subscriptions.repository';
import { MembershipChangeRequestStatus } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/membership-change-request.entity';

import type { CreateMembershipChangeRequestDto } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-actions.dto';
import type {
  CreateManagerPlanDto,
  UpdateManagerPlanDto,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-plan.dto';
import type {
  ChangeRequestResultWire,
  PlanDeleteResultWire,
  PlanWire,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating service for plans CRUD (same-DB authorized writes) and owned membership_change_requests. */
@Injectable()
export class ManagerMembershipLifecyclePlansService {
  private readonly logger = new Logger(ManagerMembershipLifecyclePlansService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly plansRepo: ManagerMembershipPlansRepository,
    private readonly subsRepo: ManagerMembershipSubscriptionsRepository,
  ) {}

  private assertUuid(id: string): void {
    if (!MEMBERSHIP_PATTERNS.UUID.test(id)) throw new MembershipInvalidIdException();
  }

  private async invalidatePlansCache(gymId: string, branchId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(
      MEMBERSHIP_CACHE_CONFIG.NAMESPACE,
      `${gymId}:${branchId}`,
      MEMBERSHIP_CACHE_CONFIG.VERSION_KEY,
    );
    await this.redisCache.set(verKey, generateUuidV4(), MEMBERSHIP_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof BadRequestException ||
      error instanceof MembershipInvalidIdException ||
      error instanceof MembershipPlanNotFoundException ||
      error instanceof MembershipPlanDuplicateException ||
      error instanceof MembershipPlanInUseException
    ) {
      throw error;
    }
    if (isPgUniqueViolation(error)) {
      throw new MembershipPlanDuplicateException();
    }
    this.logger.error(`Plan ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new MembershipMutationFailedException();
  }

  /** Creates a new branch-scoped membership plan with integer minor units. */
  async createPlan(
    actor: AuthenticatedActor,
    dto: CreateManagerPlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<PlanWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/plans', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const code = `PLN-${randomBytes(4).toString('hex').toUpperCase()}`;
            const row = await this.plansRepo.insertPlan(session.manager, {
              gymId, branchId, code, name: dto.name, tier: dto.tier,
              durationDays: MEMBERSHIP_LIMITS.DEFAULT_DURATION_DAYS,
              priceMinor: dto.price1Month, p1: dto.price1Month, p3: dto.price3Month,
              p6: dto.price6Month, p12: dto.price12Month, pCustom: dto.priceCustom ?? null,
              joiningFeeMinor: dto.joiningFee ?? 0, taxRateBps: taxPercentToBps(dto.taxRate),
              ptSessions: dto.ptSessionsIncluded ?? 0, freezeAllowed: dto.freezeAllowed ?? false,
              features: dto.features ?? [], isActive: dto.isActive,
              currency: dto.currency ?? MEMBERSHIP_LIMITS.DEFAULT_CURRENCY,
            });
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.PLAN_CREATED, entityType: MEMBERSHIP_AUDIT_ENTITIES.PLAN,
              gymId, branchId, aggregateId: row.id, actorId: actor.userId, actorRole: actor.role,
              correlationId: requestId, oldValue: null,
              newValue: { tier: row.tier, price1MonthMinor: row.price_1_month_minor, isActive: row.is_active },
              eventPayload: { planId: row.id, tier: row.tier, currency: row.currency },
            });
            session.onAfterCommit(() => this.invalidatePlansCache(gymId, branchId));
            return toPlanWire(row);
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: MEMBERSHIP_MESSAGES.PLAN_CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Partially updates an existing membership plan scoped to caller gym/branch. */
  async updatePlan(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateManagerPlanDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<PlanWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/plans/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const existing = await this.plansRepo.findPlanById(gymId, branchId, id, session.manager);
            if (!existing) throw new MembershipPlanNotFoundException();
            const hasAnyField = Object.values(dto).some((v) => v !== undefined);
            if (!hasAnyField) {
              throw new BadRequestException({
                message: 'At least one plan field must be provided for update.',
                error: 'BAD_REQUEST',
                errorCode: 'MEMBERSHIP.PLAN.EMPTY_UPDATE',
                statusCode: HttpStatus.BAD_REQUEST,
              });
            }
            const sets: string[] = [];
            const vals: unknown[] = [];
            const push = (expr: string, val: unknown): void => { vals.push(val); sets.push(expr.replace('?', `$${vals.length + 3}`)); };
            if (dto.name !== undefined && dto.name !== existing.name) push('"name" = ?', dto.name);
            if (dto.tier !== undefined && dto.tier !== existing.tier) push('"tier" = ?::"mem_plans_tier_enum"', dto.tier);
            if (dto.price1Month !== undefined && dto.price1Month !== Number(existing.price_1_month_minor)) { push('"price_1_month_minor" = ?::int', dto.price1Month); push('"price_minor" = ?::int', dto.price1Month); }
            if (dto.price3Month !== undefined && dto.price3Month !== Number(existing.price_3_month_minor)) push('"price_3_month_minor" = ?::int', dto.price3Month);
            if (dto.price6Month !== undefined && dto.price6Month !== Number(existing.price_6_month_minor)) push('"price_6_month_minor" = ?::int', dto.price6Month);
            if (dto.price12Month !== undefined && dto.price12Month !== Number(existing.price_12_month_minor)) push('"price_12_month_minor" = ?::int', dto.price12Month);
            if (dto.priceCustom !== undefined && dto.priceCustom !== Number(existing.price_custom_minor ?? 0)) push('"price_custom_minor" = ?::int', dto.priceCustom);
            if (dto.joiningFee !== undefined && dto.joiningFee !== Number(existing.joining_fee_minor ?? 0)) push('"joining_fee_minor" = ?::int', dto.joiningFee);
            if (dto.taxRate !== undefined && taxPercentToBps(dto.taxRate) !== Number(existing.tax_rate_bps ?? 0)) push('"tax_rate_bps" = ?::int', taxPercentToBps(dto.taxRate));
            if (dto.ptSessionsIncluded !== undefined && dto.ptSessionsIncluded !== Number(existing.pt_sessions_included ?? 0)) push('"pt_sessions_included" = ?::int', dto.ptSessionsIncluded);
            if (dto.freezeAllowed !== undefined && dto.freezeAllowed !== Boolean(existing.freeze_allowed)) push('"freeze_allowed" = ?::boolean', dto.freezeAllowed);
            if (dto.features !== undefined && JSON.stringify(dto.features) !== JSON.stringify(existing.features ?? [])) push('"features" = ?::jsonb', JSON.stringify(dto.features));
            if (dto.isActive !== undefined && dto.isActive !== Boolean(existing.is_active)) push('"is_active" = ?::boolean', dto.isActive);
            if (sets.length === 0) return toPlanWire(existing);

            const updated = await this.plansRepo.updatePlanById(session.manager, gymId, branchId, id, sets, vals);
            if (!updated) throw new MembershipPlanNotFoundException();
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.PLAN_UPDATED, entityType: MEMBERSHIP_AUDIT_ENTITIES.PLAN,
              gymId, branchId, aggregateId: id, actorId: actor.userId, actorRole: actor.role,
              correlationId: requestId, oldValue: { isActive: existing.is_active, tier: existing.tier },
              newValue: { isActive: updated.is_active, tier: updated.tier },
              eventPayload: { planId: id, tier: updated.tier, isActive: updated.is_active },
            });
            session.onAfterCommit(() => this.invalidatePlansCache(gymId, branchId));
            return toPlanWire(updated);
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MEMBERSHIP_MESSAGES.PLAN_UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes a membership plan after verifying zero active/frozen subscriptions reference it. */
  async deletePlan(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<PlanDeleteResultWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/plans/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const existing = await this.plansRepo.findPlanById(gymId, branchId, id, session.manager);
            if (!existing) throw new MembershipPlanNotFoundException();
            const inUse = await this.subsRepo.countActiveSubscriptionsForPlan(session.manager, gymId, id);
            if (inUse > 0) throw new MembershipPlanInUseException();
            const affected = await this.plansRepo.softDeletePlanById(session.manager, gymId, branchId, id);
            if (affected === 0) throw new MembershipPlanNotFoundException();
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.PLAN_DELETED, entityType: MEMBERSHIP_AUDIT_ENTITIES.PLAN,
              gymId, branchId, aggregateId: id, actorId: actor.userId, actorRole: actor.role,
              correlationId: requestId, oldValue: { isActive: existing.is_active }, newValue: { deleted: true },
              eventPayload: { planId: id },
            });
            session.onAfterCommit(() => this.invalidatePlansCache(gymId, branchId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MEMBERSHIP_MESSAGES.PLAN_DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }

  /** Creates a pending membership change request awaiting admin approval. */
  async createChangeRequest(
    actor: AuthenticatedActor,
    dto: CreateMembershipChangeRequestDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<ChangeRequestResultWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/plans/change-requests', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const plan = await this.plansRepo.findPlanById(gymId, branchId, dto.planId, session.manager);
            if (!plan) throw new MembershipPlanNotFoundException();
            const id = await this.subsRepo.insertChangeRequest(session.manager, {
              gymId, branchId, subscriptionId: dto.subscriptionId ?? null, requestedPlanId: plan.id,
              requestType: 'PLAN_CHANGE', reason: dto.note, requestedById: actor.userId,
              status: MembershipChangeRequestStatus.PENDING, decidedAt: null,
            });
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.CHANGE_REQUEST_CREATED,
              entityType: MEMBERSHIP_AUDIT_ENTITIES.CHANGE_REQUEST, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { planId: plan.id, status: MembershipChangeRequestStatus.PENDING },
              eventPayload: { changeRequestId: id, planId: plan.id },
            });
            return { requestId: id, status: 'PENDING' as const };
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: MEMBERSHIP_MESSAGES.CHANGE_REQUEST_CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'change-request', gymId, requestId);
        }
      },
    );
  }

  /** Approves or rejects a PENDING membership change request atomically and applies APPROVED subscription changes (IMP-0048). */
  async decideChangeRequest(
    actor: AuthenticatedActor,
    id: string,
    rawStatus: string | undefined,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ requestId: string; status: string; applied: boolean }>>> {
    this.assertUuid(id);
    const nextStatus = (rawStatus ?? '').trim().toUpperCase();
    if (nextStatus !== 'APPROVED' && nextStatus !== 'REJECTED') {
      throw new BadRequestException({
        message: 'Change request status must be APPROVED or REJECTED.',
        error: 'BAD_REQUEST',
        errorCode: 'MEMBERSHIP.CHANGE_REQUEST.INVALID_STATUS',
        statusCode: HttpStatus.BAD_REQUEST,
      });
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`,
        endpoint: `PATCH /api/v1/manager/plans/change-requests/${id}`, idempotencyKey,
        payload: { id, status: nextStatus },
      },
      async () => {
        const data = await this.unitOfWork.execute(ds, async (session) => {
          const locked = (await session.manager.query(
            `SELECT "id", "status", "subscription_id", "requested_plan_id", "request_type"
             FROM "membership_change_requests"
             WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
             FOR UPDATE`,
            [id, gymId, branchId],
          )) as Array<{ id: string; status: string; subscription_id: string | null; requested_plan_id: string | null; request_type: string }>;
          const row = locked[0];
          if (!row) throw new MembershipPlanNotFoundException();
          if (String(row.status) !== 'PENDING') {
            throw new ConflictException({
              message: `Change request is already ${String(row.status)}.`,
              error: 'CONFLICT',
              errorCode: 'MEMBERSHIP.CHANGE_REQUEST.ALREADY_DECIDED',
              statusCode: HttpStatus.CONFLICT,
            });
          }
          let applied = false;
          if (nextStatus === 'APPROVED' && row.subscription_id) {
            applied = await this.applyApprovedChangeRequest(session.manager, gymId, branchId, actor.userId, row);
          }
          await session.manager.query(
            `UPDATE "membership_change_requests"
             SET "status" = $4::"mem_chg_req_status_enum", "decided_at" = now(), "updated_at" = now()
             WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid`,
            [id, gymId, branchId, nextStatus],
          );
          await this.subsRepo.recordEventAndAudit(session.manager, {
            eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.CHANGE_REQUEST_DECIDED,
            entityType: MEMBERSHIP_AUDIT_ENTITIES.CHANGE_REQUEST, gymId, branchId, aggregateId: id,
            actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
            oldValue: { status: 'PENDING' }, newValue: { status: nextStatus, applied },
            eventPayload: { changeRequestId: id, subscriptionId: row.subscription_id, planId: row.requested_plan_id, status: nextStatus, applied },
          });
          return { requestId: id, status: nextStatus, applied };
        });
        return { statusCode: HttpStatus.OK, body: { success: true, message: `Change request ${nextStatus.toLowerCase()}.`, data, requestId } };
      },
    );
  }

  private async applyApprovedChangeRequest(
    manager: Parameters<ManagerMembershipSubscriptionsRepository['freezeSubscriptionById']>[0],
    gymId: string,
    branchId: string,
    actorId: string,
    req: { subscription_id: string | null; requested_plan_id: string | null; request_type: string },
  ): Promise<boolean> {
    if (!req.subscription_id) return false;
    const subRows = (await manager.query(
      `SELECT "id", "member_id", "start_date"::text AS "start_date", "paid_minor", "status"::text AS "status"
       FROM "member_subscriptions"
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [req.subscription_id, gymId, branchId],
    )) as Array<{ id: string; member_id: string; start_date: string; paid_minor: number; status: string }>;
    const sub = subRows[0];
    if (!sub) return false;
    const reqType = String(req.request_type || 'PLAN_CHANGE').toUpperCase();
    if (reqType === 'PLAN_CHANGE' && req.requested_plan_id) {
      const plan = await this.plansRepo.findPlanById(gymId, branchId, req.requested_plan_id, manager);
      if (!plan) throw new MembershipPlanNotFoundException();
      const newTotalMinor = resolveAuthoritativePlanPriceMinor(plan);
      const newDueMinor = Math.max(0, newTotalMinor - Math.max(0, Math.trunc(Number(sub.paid_minor ?? 0))));
      const newEndDate = addCalendarDays(sub.start_date, plan.duration_days || MEMBERSHIP_LIMITS.DEFAULT_DURATION_DAYS);
      await manager.query(
        `UPDATE "member_subscriptions"
         SET "plan_id" = $4::uuid, "total_minor" = $5::int, "due_minor" = $6::int, "end_date" = $7::date, "actor_id" = $8::uuid, "updated_at" = now()
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL`,
        [sub.id, gymId, branchId, plan.id, newTotalMinor, newDueMinor, newEndDate, actorId],
      );
      return true;
    }
    if (reqType === 'FREEZE' && sub.status === 'ACTIVE') {
      const today = new Date().toISOString().slice(0, 10);
      await this.subsRepo.freezeSubscriptionById(manager, gymId, branchId, sub.id, today, addCalendarDays(today, 30), actorId);
      await this.subsRepo.updateMemberStatus(manager, gymId, branchId, sub.member_id, 'FROZEN');
      return true;
    }
    if (reqType === 'CANCEL' && (sub.status === 'ACTIVE' || sub.status === 'FROZEN' || sub.status === 'PENDING')) {
      await this.subsRepo.cancelSubscriptionById(manager, gymId, branchId, sub.id, actorId);
      await this.subsRepo.updateMemberStatus(manager, gymId, branchId, sub.member_id, 'INACTIVE');
      return true;
    }
    return false;
  }
}
