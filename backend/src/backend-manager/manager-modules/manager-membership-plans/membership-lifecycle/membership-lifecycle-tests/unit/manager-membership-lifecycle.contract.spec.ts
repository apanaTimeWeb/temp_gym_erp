// RESPONSIBILITY: Contract verification for 8-state mocks, event names, anti-100x money fidelity, tax BPS, and RAG masking (Rules 50, 101, 109, 117).
// FLOW: Jest -> pure contract assertions over mappers, domain helpers, and mock fixtures.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { EVENT_NAME_PATTERN } from '@/core/event-registry.constants';

import { MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle-events.constants';
import {
  addCalendarDays,
  escapeIlikePattern,
  isRenewalCandidate,
  isValidMembershipCivilDate,
  taxPercentToBps,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-domain/manager-membership-lifecycle.domain';
import { ManagerPlansListQueryDto } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-dto/manager-membership-lifecycle-query.dto';
import {
  mapMembershipOverviewToRag,
  mapPlansListToRag,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-mappers/manager-membership-lifecycle-rag.mapper';
import { toPlanWire } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-mappers/manager-membership-lifecycle.mapper';
import { MEMBERSHIP_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-tests/fixtures/manager-membership-lifecycle-mock-scenarios';
import { buildSeededPlanRow } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-tests/harness/membership-lifecycle.seed';

describe('ManagerMembershipLifecycle Contracts', () => {
  it('exposes all 8 standard mock scenario keys', () => {
    expect(Object.keys(MEMBERSHIP_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('uses strict 3-part SCREAMING_SNAKE_CASE event names (Rule 50)', () => {
    for (const evt of Object.values(MANAGER_MEMBERSHIP_LIFECYCLE_EVENTS)) {
      expect(EVENT_NAME_PATTERN.test(evt)).toBe(true);
    }
  });

  it('preserves anti-100x minor-unit integers and converts tax % <-> BPS cleanly (Rule 109)', () => {
    const wire = toPlanWire(buildSeededPlanRow({ price_1_month_minor: 300000, tax_rate_bps: 1800 }));
    expect(wire.price1Month).toBe(300000);
    expect(wire.taxRate).toBe(18);
    expect(taxPercentToBps(18)).toBe(1800);
    expect(taxPercentToBps(12.5)).toBe(1250);
  });

  it('computes calendar dates and renewal candidate windows without timezone drift (Rule 71)', () => {
    expect(addCalendarDays('2026-12-26', 30)).toBe('2027-01-25');
    const now = new Date('2026-12-26T10:00:00.000Z');
    expect(isRenewalCandidate('2027-01-10', 'Asia/Kolkata', now, 30)).toBe(true);
    expect(isRenewalCandidate('2027-03-10', 'Asia/Kolkata', now, 30)).toBe(false);
  });

  it('masks member phone numbers in RAG Markdown projections (Rule 117)', () => {
    const overviewMd = mapMembershipOverviewToRag({
      memberOptions: [],
      renewalCandidates: [
        {
          id: '44444444-4444-4444-8444-444444444444',
          name: 'Rahul Sharma',
          phone: '+919876543210',
          status: 'ACTIVE',
          planName: 'Gold Monthly',
          planId: '33333333-3333-4333-8333-333333333333',
          expiryDate: '2027-01-10',
        },
      ],
    });
    expect(overviewMd).not.toContain('+919876543210');
    expect(overviewMd).toContain('+9****3210');
    expect(mapPlansListToRag({ plans: [toPlanWire(buildSeededPlanRow())], total: 1 })).toContain('300000 INR (minor)');
  });

  it('normalizes ?tier=ALL, escapes ILIKE wildcards, and rejects impossible civil dates', async () => {
    const query = plainToInstance(ManagerPlansListQueryDto, { tier: 'ALL', status: 'ALL' });
    expect(await validate(query)).toHaveLength(0);
    expect(query.tier).toBeUndefined();

    expect(escapeIlikePattern('50%_off\\deal')).toBe('50\\%\\_off\\\\deal');
    expect(isValidMembershipCivilDate('2026-12-31')).toBe(true);
    expect(isValidMembershipCivilDate('2026-02-31')).toBe(false);
  });
});
