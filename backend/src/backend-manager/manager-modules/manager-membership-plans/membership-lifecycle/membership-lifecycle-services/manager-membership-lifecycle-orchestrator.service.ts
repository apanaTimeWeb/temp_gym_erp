// RESPONSIBILITY: Atomic orchestrator for member subscription activate, renew, and freeze workflows (Rules 8, 41, 71, 103, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + FOR UPDATE + outbox + audit).

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import { MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle-events.constants';
import {
  MEMBERSHIP_AUDIT_ENTITIES,
  MEMBERSHIP_LIMITS,
  MEMBERSHIP_MESSAGES,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';
import {
  addCalendarDays,
  isValidMembershipCivilDate,
  resolveAuthoritativePlanPriceMinor,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-domain/manager-membership-lifecycle.domain';
import {
  MembershipInvalidDateRangeException,
  MembershipMemberBlacklistedException,
  MembershipMemberNotFoundException,
  MembershipMutationFailedException,
  MembershipPlanFreezeDisallowedException,
  MembershipPlanNotFoundException,
  MembershipPlanPriceMissingException,
  MembershipSubscriptionAlreadyActiveException,
  MembershipSubscriptionNotFoundException,
  MembershipSubscriptionNotFreezableException,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-exceptions/manager-membership-lifecycle.exceptions';
import { ManagerMembershipPlansRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-plans.repository';
import { ManagerMembershipSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-subscriptions.repository';
import { MemberSubscriptionStatus } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/member-subscription.entity';

import type {
  ActivateMembershipDto,
  FreezeMembershipDto,
  RenewMembershipDto,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-actions.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing member locks, blacklist protection, freeze policy, and minor-unit dues carry-forward. */
@Injectable()
export class ManagerMembershipLifecycleOrchestratorService {
  private readonly logger = new Logger(ManagerMembershipLifecycleOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly plansRepo: ManagerMembershipPlansRepository,
    private readonly subsRepo: ManagerMembershipSubscriptionsRepository,
  ) {}

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof MembershipInvalidDateRangeException ||
      error instanceof MembershipMemberNotFoundException ||
      error instanceof MembershipMemberBlacklistedException ||
      error instanceof MembershipPlanNotFoundException ||
      error instanceof MembershipPlanPriceMissingException ||
      error instanceof MembershipPlanFreezeDisallowedException ||
      error instanceof MembershipSubscriptionNotFoundException ||
      error instanceof MembershipSubscriptionAlreadyActiveException ||
      error instanceof MembershipSubscriptionNotFreezableException
    ) {
      throw error;
    }
    this.logger.error(`Membership ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new MembershipMutationFailedException();
  }

  /** Atomically activates a member subscription using authoritative plan pricing (blocks blacklisted & duplicate active). */
  async activateMembership(
    actor: AuthenticatedActor,
    dto: ActivateMembershipDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<Record<string, never>>>> {
    if (!isValidMembershipCivilDate(dto.startDate)) {
      throw new MembershipInvalidDateRangeException('startDate must be a valid calendar date (YYYY-MM-DD).');
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/plans/membership-activate', idempotencyKey, payload: dto },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const member = await this.subsRepo.lockMemberById(session.manager, gymId, branchId, dto.memberId);
            if (!member) throw new MembershipMemberNotFoundException();
            if (member.status === 'BLACKLISTED' || member.isBlacklisted) throw new MembershipMemberBlacklistedException();

            const plan = await this.plansRepo.findPlanById(gymId, branchId, dto.planId, session.manager);
            if (!plan || !plan.is_active) throw new MembershipPlanNotFoundException();
            const totalMinor = resolveAuthoritativePlanPriceMinor(plan);
            if (totalMinor <= 0) throw new MembershipPlanPriceMissingException();

            const latest = await this.subsRepo.lockLatestSubscriptionForMember(session.manager, gymId, branchId, dto.memberId);
            if (latest && latest.status === MemberSubscriptionStatus.ACTIVE && latest.endDate >= dto.startDate) {
              throw new MembershipSubscriptionAlreadyActiveException();
            }

            const endDate = addCalendarDays(dto.startDate, plan.duration_days || MEMBERSHIP_LIMITS.DEFAULT_DURATION_DAYS);
            const subId = await this.subsRepo.insertSubscription(session.manager, {
              gymId, branchId, memberId: dto.memberId, planId: plan.id, couponId: null,
              totalMinor, paidMinor: 0, dueMinor: totalMinor, currency: plan.currency,
              startDate: dto.startDate, endDate, freezeFrom: null, freezeUntil: null,
              actorId: actor.userId, status: MemberSubscriptionStatus.ACTIVE,
            });
            await this.subsRepo.updateMemberStatus(session.manager, gymId, branchId, dto.memberId, 'ACTIVE', totalMinor);
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.SUBSCRIPTION_ACTIVATED,
              entityType: MEMBERSHIP_AUDIT_ENTITIES.SUBSCRIPTION, gymId, branchId, aggregateId: subId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { memberStatus: member.status },
              newValue: { status: MemberSubscriptionStatus.ACTIVE, planId: plan.id, totalMinor, endDate },
              eventPayload: { subscriptionId: subId, memberId: dto.memberId, planId: plan.id, totalMinor, currency: plan.currency, endDate },
            });
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MEMBERSHIP_MESSAGES.ACTIVATED, data: {}, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'activate', gymId, requestId);
        }
      },
    );
  }

  /** Atomically renews a member subscription carrying forward any prior unpaid dueMinor (Rule 119). */
  async renewMembership(
    actor: AuthenticatedActor,
    dto: RenewMembershipDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<Record<string, never>>>> {
    if (!isValidMembershipCivilDate(dto.newExpiryDate)) {
      throw new MembershipInvalidDateRangeException('newExpiryDate must be a valid calendar date (YYYY-MM-DD).');
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/plans/membership-renew', idempotencyKey, payload: dto },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const member = await this.subsRepo.lockMemberById(session.manager, gymId, branchId, dto.memberId);
            if (!member) throw new MembershipMemberNotFoundException();
            if (member.status === 'BLACKLISTED' || member.isBlacklisted) throw new MembershipMemberBlacklistedException();

            const plan = await this.plansRepo.findPlanById(gymId, branchId, dto.planId, session.manager);
            if (!plan || !plan.is_active) throw new MembershipPlanNotFoundException();
            const baseMinor = resolveAuthoritativePlanPriceMinor(plan);
            if (baseMinor <= 0) throw new MembershipPlanPriceMissingException();

            const latest = await this.subsRepo.lockLatestSubscriptionForMember(session.manager, gymId, branchId, dto.memberId);
            const startDate = latest ? latest.endDate : dto.newExpiryDate;
            if (dto.newExpiryDate < startDate) {
              throw new MembershipInvalidDateRangeException('newExpiryDate must be on or after the current expiry date.');
            }
            const priorDueMinor = latest ? Math.max(0, Math.trunc(Number(latest.dueMinor))) : 0;
            const totalMinor = baseMinor + priorDueMinor;

            if (latest && (latest.status === MemberSubscriptionStatus.ACTIVE || latest.status === MemberSubscriptionStatus.FROZEN || priorDueMinor > 0)) {
              await this.subsRepo.supersedeSubscriptionOnRenew(session.manager, gymId, branchId, latest.id, dto.memberId, totalMinor);
            }
            const subId = await this.subsRepo.insertSubscription(session.manager, {
              gymId, branchId, memberId: dto.memberId, planId: plan.id, couponId: null,
              totalMinor, paidMinor: 0, dueMinor: totalMinor, currency: plan.currency,
              startDate, endDate: dto.newExpiryDate, freezeFrom: null, freezeUntil: null,
              actorId: actor.userId, status: MemberSubscriptionStatus.ACTIVE,
            });
            if (!latest) {
              await this.subsRepo.updateMemberStatus(session.manager, gymId, branchId, dto.memberId, 'ACTIVE', baseMinor);
            } else if (latest.status !== MemberSubscriptionStatus.ACTIVE && latest.status !== MemberSubscriptionStatus.FROZEN && priorDueMinor === 0) {
              await this.subsRepo.updateMemberStatus(session.manager, gymId, branchId, dto.memberId, 'ACTIVE', baseMinor);
            }
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.SUBSCRIPTION_RENEWED,
              entityType: MEMBERSHIP_AUDIT_ENTITIES.SUBSCRIPTION, gymId, branchId, aggregateId: subId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: latest ? { previousEndDate: latest.endDate, priorDueMinor } : null,
              newValue: { status: MemberSubscriptionStatus.ACTIVE, endDate: dto.newExpiryDate, totalMinor },
              eventPayload: { subscriptionId: subId, memberId: dto.memberId, planId: plan.id, priorDueMinor, totalMinor, currency: plan.currency },
            });
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MEMBERSHIP_MESSAGES.RENEWED, data: {}, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'renew', gymId, requestId);
        }
      },
    );
  }

  /** Atomically freezes an ACTIVE subscription after verifying plan freeze policy and date bounds. */
  async freezeMembership(
    actor: AuthenticatedActor,
    dto: FreezeMembershipDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<Record<string, never>>>> {
    if (!isValidMembershipCivilDate(dto.freezeFrom) || !isValidMembershipCivilDate(dto.freezeUntil)) {
      throw new MembershipInvalidDateRangeException('Freeze dates must be valid calendar dates (YYYY-MM-DD).');
    }
    if (dto.freezeUntil < dto.freezeFrom) {
      throw new MembershipInvalidDateRangeException('freezeUntil must be on or after freezeFrom.');
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/plans/membership-freeze', idempotencyKey, payload: dto },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const member = await this.subsRepo.lockMemberById(session.manager, gymId, branchId, dto.memberId);
            if (!member) throw new MembershipMemberNotFoundException();
            if (member.status === 'BLACKLISTED' || member.isBlacklisted) throw new MembershipMemberBlacklistedException();

            const latest = await this.subsRepo.lockLatestSubscriptionForMember(session.manager, gymId, branchId, dto.memberId);
            if (!latest) throw new MembershipSubscriptionNotFoundException();
            if (latest.status !== MemberSubscriptionStatus.ACTIVE) throw new MembershipSubscriptionNotFreezableException();

            const plan = await this.plansRepo.findPlanById(gymId, branchId, latest.planId, session.manager);
            if (plan && !plan.freeze_allowed) throw new MembershipPlanFreezeDisallowedException();

            const affected = await this.subsRepo.freezeSubscriptionById(
              session.manager, gymId, branchId, latest.id, dto.freezeFrom, dto.freezeUntil, actor.userId,
            );
            if (affected === 0) throw new MembershipSubscriptionNotFreezableException();
            await this.subsRepo.updateMemberStatus(session.manager, gymId, branchId, dto.memberId, 'FROZEN');
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.SUBSCRIPTION_FROZEN,
              entityType: MEMBERSHIP_AUDIT_ENTITIES.SUBSCRIPTION, gymId, branchId, aggregateId: latest.id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: latest.status },
              newValue: { status: MemberSubscriptionStatus.FROZEN, freezeFrom: dto.freezeFrom, freezeUntil: dto.freezeUntil },
              eventPayload: { subscriptionId: latest.id, memberId: dto.memberId, freezeFrom: dto.freezeFrom, freezeUntil: dto.freezeUntil },
            });
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MEMBERSHIP_MESSAGES.FROZEN, data: {}, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'freeze', gymId, requestId);
        }
      },
    );
  }
}
