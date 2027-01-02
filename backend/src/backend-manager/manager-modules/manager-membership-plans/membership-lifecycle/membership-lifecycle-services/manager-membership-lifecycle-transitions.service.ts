// RESPONSIBILITY: Atomic orchestrator for subscription unfreeze, cancel, and branch transfer workflows (Rules 8, 41, 71, 103).
// FLOW: CommandController -> TransitionsService -> IdempotencyService -> UnitOfWork(TX + FOR UPDATE + outbox + audit).

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';

import { MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle-events.constants';
import {
  MEMBERSHIP_AUDIT_ENTITIES,
  MEMBERSHIP_MESSAGES,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';
import {
  addCalendarDays,
  diffCalendarDays,
  isValidMembershipCivilDate,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-domain/manager-membership-lifecycle.domain';
import {
  MembershipBranchNotFoundException,
  MembershipInvalidDateRangeException,
  MembershipMemberBlacklistedException,
  MembershipMemberNotFoundException,
  MembershipMutationFailedException,
  MembershipSameBranchTransferException,
  MembershipSubscriptionNotCancellableException,
  MembershipSubscriptionNotFoundException,
  MembershipSubscriptionNotFrozenException,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-exceptions/manager-membership-lifecycle.exceptions';
import { ManagerMembershipSubscriptionsRepository } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/manager-membership-lifecycle-subscriptions.repository';
import { MemberSubscriptionStatus } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/member-subscription.entity';

import type {
  CancelMembershipDto,
  TransferMembershipBranchDto,
  UnfreezeMembershipDto,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-actions.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Handles unfreeze (with expiry extension), cancel, and cross-branch transfer atomically. */
@Injectable()
export class ManagerMembershipLifecycleTransitionsService {
  private readonly logger = new Logger(ManagerMembershipLifecycleTransitionsService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly subsRepo: ManagerMembershipSubscriptionsRepository,
  ) {}

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof MembershipInvalidDateRangeException ||
      error instanceof MembershipMemberNotFoundException ||
      error instanceof MembershipMemberBlacklistedException ||
      error instanceof MembershipSubscriptionNotFoundException ||
      error instanceof MembershipSubscriptionNotFrozenException ||
      error instanceof MembershipSubscriptionNotCancellableException ||
      error instanceof MembershipBranchNotFoundException ||
      error instanceof MembershipSameBranchTransferException
    ) {
      throw error;
    }
    this.logger.error(`Membership ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new MembershipMutationFailedException();
  }

  /** Atomically unfreezes a FROZEN subscription and extends endDate by elapsed frozen days. */
  async unfreezeMembership(
    actor: AuthenticatedActor,
    dto: UnfreezeMembershipDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ extendedDays: number; newEndDate: string }>>> {
    if (dto.unfreezeDate && !isValidMembershipCivilDate(dto.unfreezeDate)) {
      throw new MembershipInvalidDateRangeException('unfreezeDate must be a valid calendar date (YYYY-MM-DD).');
    }
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/plans/membership-unfreeze', idempotencyKey, payload: dto },
      async () => {
        try {
          const timezone = await this.subsRepo.getTenantTimezone(gymId);
          const effectiveDate = dto.unfreezeDate ?? formatDateInTimezone(new Date(), timezone);
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const member = await this.subsRepo.lockMemberById(session.manager, gymId, branchId, dto.memberId);
            if (!member) throw new MembershipMemberNotFoundException();
            if (member.status === 'BLACKLISTED' || member.isBlacklisted) throw new MembershipMemberBlacklistedException();
            const latest = await this.subsRepo.lockLatestSubscriptionForMember(session.manager, gymId, branchId, dto.memberId);
            if (!latest) throw new MembershipSubscriptionNotFoundException();
            if (latest.status !== MemberSubscriptionStatus.FROZEN) throw new MembershipSubscriptionNotFrozenException();

            const freezeStart = latest.freezeFrom ?? effectiveDate;
            if (effectiveDate < freezeStart) {
              throw new MembershipInvalidDateRangeException('unfreezeDate cannot be earlier than freeze start date.');
            }
            const cappedEnd = latest.freezeUntil && effectiveDate > latest.freezeUntil ? latest.freezeUntil : effectiveDate;
            const extendedDays = diffCalendarDays(freezeStart, cappedEnd);
            const newEndDate = addCalendarDays(latest.endDate, extendedDays);
            const affected = await this.subsRepo.unfreezeSubscriptionById(session.manager, gymId, branchId, latest.id, newEndDate, actor.userId);
            if (affected === 0) throw new MembershipSubscriptionNotFrozenException();
            await this.subsRepo.updateMemberStatus(session.manager, gymId, branchId, dto.memberId, 'ACTIVE');
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.SUBSCRIPTION_UNFROZEN,
              entityType: MEMBERSHIP_AUDIT_ENTITIES.SUBSCRIPTION, gymId, branchId, aggregateId: latest.id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: latest.status, endDate: latest.endDate, freezeFrom: latest.freezeFrom, freezeUntil: latest.freezeUntil },
              newValue: { status: MemberSubscriptionStatus.ACTIVE, endDate: newEndDate, extendedDays },
              eventPayload: { subscriptionId: latest.id, memberId: dto.memberId, extendedDays, newEndDate },
            });
            return { extendedDays, newEndDate };
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MEMBERSHIP_MESSAGES.UNFROZEN, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'unfreeze', gymId, requestId);
        }
      },
    );
  }

  /** Atomically cancels an ACTIVE/FROZEN/PENDING subscription and marks the member INACTIVE. */
  async cancelMembership(
    actor: AuthenticatedActor,
    dto: CancelMembershipDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ subscriptionId: string; status: string }>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/plans/membership-cancel', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const member = await this.subsRepo.lockMemberById(session.manager, gymId, branchId, dto.memberId);
            if (!member) throw new MembershipMemberNotFoundException();
            const latest = await this.subsRepo.lockLatestSubscriptionForMember(session.manager, gymId, branchId, dto.memberId);
            if (!latest) throw new MembershipSubscriptionNotFoundException();
            const allowed = latest.status === MemberSubscriptionStatus.ACTIVE || latest.status === MemberSubscriptionStatus.FROZEN || latest.status === MemberSubscriptionStatus.PENDING;
            if (!allowed) throw new MembershipSubscriptionNotCancellableException();

            const affected = await this.subsRepo.cancelSubscriptionById(session.manager, gymId, branchId, latest.id, actor.userId);
            if (affected === 0) throw new MembershipSubscriptionNotCancellableException();
            await this.subsRepo.updateMemberStatus(session.manager, gymId, branchId, dto.memberId, 'INACTIVE');
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.SUBSCRIPTION_CANCELLED,
              entityType: MEMBERSHIP_AUDIT_ENTITIES.SUBSCRIPTION, gymId, branchId, aggregateId: latest.id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: latest.status, memberStatus: member.status },
              newValue: { status: MemberSubscriptionStatus.CANCELLED, memberStatus: 'INACTIVE', reason: dto.reason },
              eventPayload: { subscriptionId: latest.id, memberId: dto.memberId, reason: dto.reason },
            });
            return { subscriptionId: latest.id, status: MemberSubscriptionStatus.CANCELLED };
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MEMBERSHIP_MESSAGES.CANCELLED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'cancel', gymId, requestId);
        }
      },
    );
  }

  /** Atomically transfers a member and their active/frozen/pending subscriptions to another active gym branch. */
  async transferBranch(
    actor: AuthenticatedActor,
    dto: TransferMembershipBranchDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<{ memberId: string; targetBranchId: string; transferredSubscriptions: number }>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    if (dto.targetBranchId === branchId) throw new MembershipSameBranchTransferException();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/plans/membership-branch-transfer', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const member = await this.subsRepo.lockMemberById(session.manager, gymId, branchId, dto.memberId);
            if (!member) throw new MembershipMemberNotFoundException();
            if (member.status === 'BLACKLISTED' || member.isBlacklisted) throw new MembershipMemberBlacklistedException();
            const targetActive = await this.subsRepo.existsActiveTargetBranch(session.manager, gymId, dto.targetBranchId);
            if (!targetActive) throw new MembershipBranchNotFoundException();

            const transferredSubscriptions = await this.subsRepo.transferMemberBranch(
              session.manager, gymId, branchId, dto.targetBranchId, dto.memberId, actor.userId,
            );
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.SUBSCRIPTION_TRANSFERRED,
              entityType: MEMBERSHIP_AUDIT_ENTITIES.SUBSCRIPTION, gymId, branchId, aggregateId: dto.memberId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { branchId },
              newValue: { branchId: dto.targetBranchId, transferredSubscriptions, reason: dto.reason ?? null },
              eventPayload: { memberId: dto.memberId, sourceBranchId: branchId, targetBranchId: dto.targetBranchId, transferredSubscriptions },
            });
            return { memberId: dto.memberId, targetBranchId: dto.targetBranchId, transferredSubscriptions };
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: MEMBERSHIP_MESSAGES.TRANSFERRED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'branch-transfer', gymId, requestId);
        }
      },
    );
  }
}
