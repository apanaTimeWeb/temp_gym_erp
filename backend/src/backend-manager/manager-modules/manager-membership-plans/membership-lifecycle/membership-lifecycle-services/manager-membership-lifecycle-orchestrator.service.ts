// RESPONSIBILITY: Atomic orchestrator for member subscription activate, renew, and freeze workflows (Rules 8, 41, 71, 103, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + FOR UPDATE + outbox + audit).

import { BadRequestException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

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
  computeMembershipChargeMinor,
  isValidMembershipCivilDate,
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
import type { EntityManager } from 'typeorm';

interface LockedCouponRow {
  id: string;
  code: string;
  discount_type: 'FLAT' | 'PERCENT';
  discount_value_minor: number | string;
  discount_percent: number | string;
  min_order_amount_minor: number | string;
  max_discount_minor: number | string;
  currency: string;
  assigned_branch_ids: unknown;
  valid_from_date: string;
  valid_until_date: string;
  max_uses: number | string | null;
  used_count: number | string;
  status: string;
}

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

  private async redeemCouponForMembership(
    manager: EntityManager,
    input: { gymId: string; branchId: string; memberId: string; code: string; subtotalMinor: number; currency: string; timezone: string },
  ): Promise<{ couponId: string; code: string; discountMinor: number }> {
    const code = input.code.trim().toUpperCase();
    const row = extractReturningRows<LockedCouponRow>(
      await manager.query(
        `SELECT "id", "code", "discount_type", "discount_value_minor", "discount_percent",
                "min_order_amount_minor", "max_discount_minor", "currency", "assigned_branch_ids",
                "valid_from_date"::text, "valid_until_date"::text, "max_uses", "used_count", "status"
         FROM "coupons"
         WHERE "gym_id" = $1::uuid AND UPPER("code") = $2 AND "deleted_at" IS NULL
         LIMIT 1 FOR UPDATE`,
        [input.gymId, code],
      ),
    )[0];
    if (!row || row.status !== 'ACTIVE') {
      throw new BadRequestException({ message: 'Coupon code is invalid or inactive.', error: 'VALIDATION_ERROR', errorCode: 'MEMBERSHIP.COUPON.INVALID', statusCode: HttpStatus.BAD_REQUEST });
    }
    const assigned = Array.isArray(row.assigned_branch_ids) ? row.assigned_branch_ids : ['all'];
    if (!assigned.includes('all') && !assigned.includes(input.branchId)) {
      throw new BadRequestException({ message: 'Coupon is not valid for this branch.', error: 'VALIDATION_ERROR', errorCode: 'MEMBERSHIP.COUPON.BRANCH_NOT_ALLOWED', statusCode: HttpStatus.BAD_REQUEST });
    }
    const today = formatDateInTimezone(new Date(), input.timezone);
    if (today < row.valid_from_date || today > row.valid_until_date) {
      throw new BadRequestException({ message: 'Coupon is outside its valid date range.', error: 'VALIDATION_ERROR', errorCode: 'MEMBERSHIP.COUPON.EXPIRED', statusCode: HttpStatus.BAD_REQUEST });
    }
    if (row.max_uses !== null && Number(row.used_count) >= Number(row.max_uses)) {
      throw new BadRequestException({ message: 'Coupon usage limit has been reached.', error: 'VALIDATION_ERROR', errorCode: 'MEMBERSHIP.COUPON.LIMIT_REACHED', statusCode: HttpStatus.BAD_REQUEST });
    }
    if (input.subtotalMinor < Number(row.min_order_amount_minor ?? 0)) {
      throw new BadRequestException({ message: 'Plan amount does not meet minimum requirement for this coupon.', error: 'VALIDATION_ERROR', errorCode: 'MEMBERSHIP.COUPON.MIN_AMOUNT_NOT_MET', statusCode: HttpStatus.BAD_REQUEST });
    }
    let discountMinor = row.discount_type === 'PERCENT'
      ? Math.round((input.subtotalMinor * Number(row.discount_percent ?? 0)) / 100)
      : Number(row.discount_value_minor ?? 0);
    if (row.discount_type === 'PERCENT' && Number(row.max_discount_minor ?? 0) > 0) {
      discountMinor = Math.min(discountMinor, Number(row.max_discount_minor));
    }
    discountMinor = Math.max(0, Math.min(discountMinor, input.subtotalMinor));
    await manager.query(
      `UPDATE "coupons" SET "used_count" = "used_count" + 1, "updated_at" = now() WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
      [row.id, input.gymId],
    );
    await manager.query(
      `INSERT INTO "coupon_redemptions" ("gym_id", "branch_id", "coupon_id", "member_id", "payment_id", "discount_minor", "currency")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, NULL, $5::integer, $6)`,
      [input.gymId, input.branchId, row.id, input.memberId, discountMinor, input.currency],
    );
    return { couponId: row.id, code: row.code, discountMinor };
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof BadRequestException ||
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
            const charge = computeMembershipChargeMinor(plan, true);
            if (charge.baseMinor <= 0) throw new MembershipPlanPriceMissingException();
            const preDiscountSubtotal = charge.baseMinor + charge.joiningFeeMinor;
            const coupon = dto.couponCode
              ? await this.redeemCouponForMembership(session.manager, {
                  gymId, branchId, memberId: dto.memberId, code: dto.couponCode,
                  subtotalMinor: preDiscountSubtotal, currency: plan.currency,
                  timezone: await this.subsRepo.getTenantTimezone(gymId),
                })
              : null;
            const discountMinor = coupon?.discountMinor ?? 0;
            const taxableMinor = Math.max(0, preDiscountSubtotal - discountMinor);
            const gstMinor = Math.round((taxableMinor * charge.taxRateBps) / 10_000);
            const totalMinor = taxableMinor + gstMinor;

            const latest = await this.subsRepo.lockLatestSubscriptionForMember(session.manager, gymId, branchId, dto.memberId);
            if (latest && latest.status === MemberSubscriptionStatus.ACTIVE && latest.endDate >= dto.startDate) {
              throw new MembershipSubscriptionAlreadyActiveException();
            }

            const endDate = addCalendarDays(dto.startDate, plan.duration_days || MEMBERSHIP_LIMITS.DEFAULT_DURATION_DAYS);
            const subId = await this.subsRepo.insertSubscription(session.manager, {
              gymId, branchId, memberId: dto.memberId, planId: plan.id, couponId: coupon?.couponId ?? null,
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
              newValue: {
                status: MemberSubscriptionStatus.ACTIVE, planId: plan.id,
                baseMinor: charge.baseMinor, joiningFeeMinor: charge.joiningFeeMinor,
                couponCode: coupon?.code ?? null, discountMinor,
                gstMinor, taxRateBps: charge.taxRateBps, totalMinor, endDate,
              },
              eventPayload: {
                subscriptionId: subId, memberId: dto.memberId, planId: plan.id,
                baseMinor: charge.baseMinor, joiningFeeMinor: charge.joiningFeeMinor,
                couponCode: coupon?.code ?? null, discountMinor,
                gstMinor, taxRateBps: charge.taxRateBps, totalMinor,
                currency: plan.currency, endDate,
              },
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
            const charge = computeMembershipChargeMinor(plan, false);
            if (charge.baseMinor <= 0) throw new MembershipPlanPriceMissingException();
            const timezone = await this.subsRepo.getTenantTimezone(gymId);
            const coupon = dto.couponCode
              ? await this.redeemCouponForMembership(session.manager, {
                  gymId, branchId, memberId: dto.memberId, code: dto.couponCode,
                  subtotalMinor: charge.baseMinor, currency: plan.currency, timezone,
                })
              : null;
            const discountMinor = coupon?.discountMinor ?? 0;
            const taxableMinor = Math.max(0, charge.baseMinor - discountMinor);
            const gstMinor = Math.round((taxableMinor * charge.taxRateBps) / 10_000);
            const renewalMinor = taxableMinor + gstMinor;

            const latest = await this.subsRepo.lockLatestSubscriptionForMember(session.manager, gymId, branchId, dto.memberId);
            const todayCivil = formatDateInTimezone(new Date(), timezone);
            // Preserve remaining paid days on early renewal; start today if expired or first renewal.
            const startDate = latest && latest.endDate >= todayCivil ? latest.endDate : todayCivil;
            const maxDurationDays = Math.max(1, Math.trunc(Number(plan.duration_days || MEMBERSHIP_LIMITS.DEFAULT_DURATION_DAYS)));
            // Allow +1 day for 31-day calendar month rollovers while blocking arbitrary multi-year expiry tampering.
            const maxExpiryDate = addCalendarDays(startDate, maxDurationDays + 1);
            if (dto.newExpiryDate < startDate) {
              throw new MembershipInvalidDateRangeException('newExpiryDate must be on or after the renewal start date.');
            }
            if (dto.newExpiryDate > maxExpiryDate) {
              throw new MembershipInvalidDateRangeException(`newExpiryDate cannot exceed plan duration (${maxExpiryDate}).`);
            }
            const priorDueMinor = latest ? Math.max(0, Math.trunc(Number(latest.dueMinor))) : 0;
            const totalMinor = renewalMinor + priorDueMinor;

            if (latest && (latest.status === MemberSubscriptionStatus.ACTIVE || latest.status === MemberSubscriptionStatus.FROZEN || priorDueMinor > 0)) {
              await this.subsRepo.supersedeSubscriptionOnRenew(session.manager, gymId, branchId, latest.id, dto.memberId, totalMinor);
            }
            const subId = await this.subsRepo.insertSubscription(session.manager, {
              gymId, branchId, memberId: dto.memberId, planId: plan.id, couponId: coupon?.couponId ?? null,
              totalMinor, paidMinor: 0, dueMinor: totalMinor, currency: plan.currency,
              startDate, endDate: dto.newExpiryDate, freezeFrom: null, freezeUntil: null,
              actorId: actor.userId, status: MemberSubscriptionStatus.ACTIVE,
            });
            if (!latest) {
              await this.subsRepo.updateMemberStatus(session.manager, gymId, branchId, dto.memberId, 'ACTIVE', renewalMinor);
            } else if (latest.status !== MemberSubscriptionStatus.ACTIVE && latest.status !== MemberSubscriptionStatus.FROZEN && priorDueMinor === 0) {
              await this.subsRepo.updateMemberStatus(session.manager, gymId, branchId, dto.memberId, 'ACTIVE', renewalMinor);
            }
            await this.subsRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS.SUBSCRIPTION_RENEWED,
              entityType: MEMBERSHIP_AUDIT_ENTITIES.SUBSCRIPTION, gymId, branchId, aggregateId: subId,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: latest ? { previousEndDate: latest.endDate, priorDueMinor } : null,
              newValue: {
                status: MemberSubscriptionStatus.ACTIVE, startDate, endDate: dto.newExpiryDate,
                baseMinor: charge.baseMinor, couponCode: coupon?.code ?? null, discountMinor,
                gstMinor, taxRateBps: charge.taxRateBps,
                priorDueMinor, totalMinor,
              },
              eventPayload: {
                subscriptionId: subId, memberId: dto.memberId, planId: plan.id, startDate,
                baseMinor: charge.baseMinor, couponCode: coupon?.code ?? null, discountMinor,
                gstMinor, taxRateBps: charge.taxRateBps,
                priorDueMinor, totalMinor, currency: plan.currency,
              },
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
