// RESPONSIBILITY: Behavioral unit tests for membership-lifecycle plans & subscription flows (Rules 39, 41, 101, 109, 119).
// FLOW: Jest -> createMembershipLifecycleHarness() -> asserts tenant scope, blacklist/overlap/freeze guards, and due carry-forward.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';

import {
  MembershipInvalidDateRangeException,
  MembershipMemberBlacklistedException,
  MembershipPlanDuplicateException,
  MembershipPlanFreezeDisallowedException,
  MembershipPlanInUseException,
  MembershipQueryFailedException,
  MembershipSubscriptionAlreadyActiveException,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-exceptions/manager-membership-lifecycle.exceptions';
import { MemberSubscriptionStatus } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/member-subscription.entity';
import { createMembershipLifecycleHarness } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-tests/harness/membership-lifecycle.harness';
import {
  buildSeededPlanRow,
  buildSeededSubscription,
  HARNESS_ACTOR_ID,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_MEMBER_ID,
  HARNESS_PLAN_ID,
  HARNESS_SUB_ID,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-tests/harness/membership-lifecycle.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: HARNESS_ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '55555555-5555-4555-8555-555555555555';

describe('ManagerMembershipLifecycle', () => {
  it('lists paginated plans returning { plans, total } with minor units and tax percent', async () => {
    const h = await createMembershipLifecycleHarness();
    h.plansRepo.findPaginatedPlans.mockResolvedValue({ rows: [buildSeededPlanRow()], total: 1 });
    const res = await h.queryService.findAllPlans({ page: 1, limit: 10, format: 'json' });
    expect(h.plansRepo.findPaginatedPlans).toHaveBeenCalledWith(
      expect.objectContaining({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID }),
    );
    expect(res.data.total).toBe(1);
    expect(res.data.plans[0]?.price1Month).toBe(300000);
    expect(res.data.plans[0]?.taxRate).toBe(18);
  });

  it('surfaces real DB failure instead of returning empty plan lists', async () => {
    const h = await createMembershipLifecycleHarness();
    h.plansRepo.findPaginatedPlans.mockRejectedValue(new Error('PG timeout'));
    await expect(h.queryService.findAllPlans({ page: 1, limit: 10, format: 'json' })).rejects.toThrow(
      MembershipQueryFailedException,
    );
  });

  it('blocks deleting plans referenced by active/frozen subscriptions with 409', async () => {
    const h = await createMembershipLifecycleHarness();
    h.plansRepo.findPlanById.mockResolvedValue(buildSeededPlanRow());
    h.subsRepo.countActiveSubscriptionsForPlan.mockResolvedValue(2);
    await expect(h.plansService.deletePlan(ACTOR, HARNESS_PLAN_ID, IDEM_KEY)).rejects.toThrow(
      MembershipPlanInUseException,
    );
  });

  it('blocks activating blacklisted members and overlapping active subscriptions', async () => {
    const h = await createMembershipLifecycleHarness();
    h.subsRepo.lockMemberById.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, status: 'BLACKLISTED' });
    await expect(
      h.orchestrator.activateMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, planId: HARNESS_PLAN_ID, startDate: '2026-12-26' }, IDEM_KEY),
    ).rejects.toThrow(MembershipMemberBlacklistedException);

    h.subsRepo.lockMemberById.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, status: 'ACTIVE', isBlacklisted: true });
    await expect(
      h.orchestrator.activateMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, planId: HARNESS_PLAN_ID, startDate: '2026-12-26' }, IDEM_KEY),
    ).rejects.toThrow(MembershipMemberBlacklistedException);

    h.subsRepo.lockMemberById.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, status: 'ACTIVE' });
    h.plansRepo.findPlanById.mockResolvedValueOnce(buildSeededPlanRow());
    h.subsRepo.lockLatestSubscriptionForMember.mockResolvedValueOnce(buildSeededSubscription({ endDate: '2027-01-15' }));
    await expect(
      h.orchestrator.activateMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, planId: HARNESS_PLAN_ID, startDate: '2026-12-26' }, IDEM_KEY),
    ).rejects.toThrow(MembershipSubscriptionAlreadyActiveException);
  });

  it('renews subscription with GST and carries forward prior dueMinor (300000*1.18 + 100000 = 454000)', async () => {
    const h = await createMembershipLifecycleHarness();
    const todayCivil = formatDateInTimezone(new Date(), 'Asia/Kolkata');
    h.subsRepo.lockMemberById.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, status: 'ACTIVE' });
    h.plansRepo.findPlanById.mockResolvedValueOnce(buildSeededPlanRow({ price_1_month_minor: 300000 }));
    h.subsRepo.lockLatestSubscriptionForMember.mockResolvedValueOnce(
      buildSeededSubscription({ endDate: '2026-12-31', dueMinor: 100000 }),
    );
    h.subsRepo.insertSubscription.mockResolvedValueOnce(HARNESS_SUB_ID);

    const res = await h.orchestrator.renewMembership(
      ACTOR,
      { memberId: HARNESS_MEMBER_ID, planId: HARNESS_PLAN_ID, newExpiryDate: '2027-01-31' },
      IDEM_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.OK);
    expect(h.subsRepo.supersedeSubscriptionOnRenew).toHaveBeenCalledWith(
      expect.anything(),
      HARNESS_GYM_ID,
      HARNESS_BRANCH_ID,
      HARNESS_SUB_ID,
      HARNESS_MEMBER_ID,
      454000,
    );
    expect(h.subsRepo.insertSubscription).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ totalMinor: 454000, dueMinor: 454000, startDate: todayCivil, endDate: '2027-01-31' }),
    );
    expect(h.subsRepo.recordEventAndAudit).toHaveBeenCalled();
  });

  it('enforces freeze date bounds and plan freezeAllowed policy', async () => {
    const h = await createMembershipLifecycleHarness();
    await expect(
      h.orchestrator.freezeMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, freezeFrom: '2027-01-10', freezeUntil: '2027-01-01' }, IDEM_KEY),
    ).rejects.toThrow(MembershipInvalidDateRangeException);

    h.subsRepo.lockMemberById.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, status: 'ACTIVE' });
    h.subsRepo.lockLatestSubscriptionForMember.mockResolvedValueOnce(buildSeededSubscription({ status: MemberSubscriptionStatus.ACTIVE }));
    h.plansRepo.findPlanById.mockResolvedValueOnce(buildSeededPlanRow({ freeze_allowed: false }));
    await expect(
      h.orchestrator.freezeMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, freezeFrom: '2026-12-27', freezeUntil: '2027-01-05' }, IDEM_KEY),
    ).rejects.toThrow(MembershipPlanFreezeDisallowedException);
  });

  it('submits pending plan change request without requiring subscriptionId', async () => {
    const h = await createMembershipLifecycleHarness();
    h.plansRepo.findPlanById.mockResolvedValueOnce(buildSeededPlanRow());
    h.subsRepo.insertChangeRequest.mockResolvedValueOnce('99999999-9999-4999-8999-999999999999');
    const res = await h.plansService.createChangeRequest(ACTOR, { planId: HARNESS_PLAN_ID, note: 'Corporate discount' }, IDEM_KEY);
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(res.body.data).toEqual({ requestId: '99999999-9999-4999-8999-999999999999', status: 'PENDING' });
  });

  it('rejects impossible civil dates on activate/renew/freeze and maps PG 23505 to 409', async () => {
    const h = await createMembershipLifecycleHarness();
    await expect(
      h.orchestrator.activateMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, planId: HARNESS_PLAN_ID, startDate: '2026-02-31' }, IDEM_KEY),
    ).rejects.toThrow(MembershipInvalidDateRangeException);
    await expect(
      h.orchestrator.renewMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, planId: HARNESS_PLAN_ID, newExpiryDate: '2026-04-31' }, IDEM_KEY),
    ).rejects.toThrow(MembershipInvalidDateRangeException);
    await expect(
      h.orchestrator.freezeMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, freezeFrom: '2026-02-30', freezeUntil: '2026-03-05' }, IDEM_KEY),
    ).rejects.toThrow(MembershipInvalidDateRangeException);

    h.plansRepo.insertPlan.mockRejectedValueOnce({ driverError: { code: '23505' } });
    await expect(
      h.plansService.createPlan(
        ACTOR,
        {
          name: 'Dup Plan', tier: 'GOLD' as never, price1Month: 100000, price3Month: 270000,
          price6Month: 500000, price12Month: 900000, isActive: true,
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(MembershipPlanDuplicateException);
  });

  it('blocks renewal expiry tampering beyond plan duration and uses tenant timezone', async () => {
    const h = await createMembershipLifecycleHarness();
    h.subsRepo.getTenantTimezone.mockResolvedValue('UTC');
    h.subsRepo.lockMemberById.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, status: 'ACTIVE' });
    h.plansRepo.findPlanById.mockResolvedValueOnce(buildSeededPlanRow({ duration_days: 30, price_1_month_minor: 300000 }));
    h.subsRepo.lockLatestSubscriptionForMember.mockResolvedValueOnce(
      buildSeededSubscription({ endDate: '2026-12-31', dueMinor: 0 }),
    );
    await expect(
      h.orchestrator.renewMembership(
        ACTOR,
        { memberId: HARNESS_MEMBER_ID, planId: HARNESS_PLAN_ID, newExpiryDate: '2099-12-31' },
        IDEM_KEY,
      ),
    ).rejects.toThrow(MembershipInvalidDateRangeException);
    expect(h.subsRepo.getTenantTimezone).toHaveBeenCalledWith(HARNESS_GYM_ID);
  });

  it('blocks unfreezing blacklisted members and backdated unfreeze dates', async () => {
    const h = await createMembershipLifecycleHarness();
    h.subsRepo.lockMemberById.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, status: 'BLACKLISTED' });
    await expect(
      h.transitions.unfreezeMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, unfreezeDate: '2027-01-10' }, IDEM_KEY),
    ).rejects.toThrow(MembershipMemberBlacklistedException);

    h.subsRepo.lockMemberById.mockResolvedValueOnce({ id: HARNESS_MEMBER_ID, status: 'FROZEN', isBlacklisted: false });
    h.subsRepo.lockLatestSubscriptionForMember.mockResolvedValueOnce(
      buildSeededSubscription({
        status: MemberSubscriptionStatus.FROZEN,
        freezeFrom: '2027-01-10',
        freezeUntil: '2027-01-20',
      }),
    );
    await expect(
      h.transitions.unfreezeMembership(ACTOR, { memberId: HARNESS_MEMBER_ID, unfreezeDate: '2027-01-05' }, IDEM_KEY),
    ).rejects.toThrow(MembershipInvalidDateRangeException);
  });
});
