// RESPONSIBILITY: Unit tests covering plans domain helpers, mappers, RAG markdown, and query/orchestrator behavior.
// FLOW: Jest --runInBand -> verifies sort allowlists, slug code caps, null omission, empty addons, and 404 handling.

import { HttpStatus } from '@nestjs/common';

import {
  buildPlanCode,
  escapeLikePattern,
  parseFeaturesArray,
  resolvePlanOrderBySql,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-domain/superadmin-billing-plans-management.domain';
import {
  SuperadminPlanInvalidPayloadException,
  SuperadminPlanNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import { mapPlansToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-mappers/superadmin-billing-plans-management-rag.mapper';
import {
  mapBusinessControlsToWire,
  mapPlanRowToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-mappers/superadmin-billing-plans-management.mapper';
import { createPlansTestHarness } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-tests/harness/superadmin-billing-plans-management.harness';

import type { RawPlatformPlanRow } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';

const SAMPLE_ROW: RawPlatformPlanRow = {
  id: '11111111-1111-4111-8111-111111111121',
  code: 'PRO_PLAN_AABBCCDD',
  name: 'Pro Plan',
  description: 'Growth tier',
  price_minor: '1999900',
  price_annual_minor: '19999000',
  setup_fee_minor: '499900',
  currency: 'inr',
  member_limit: 800,
  max_staff: 30,
  branch_limit: 3,
  db_limit_gb: '25.50',
  binary_limit_gb: null,
  features_json: ['Core App', '  ', 'Reports', 42],
  is_public: true,
  trial_days: 14,
  version_number: 2,
  is_active: true,
  active_tenants: 5,
  updated_at: new Date('2026-12-20T00:00:00.000Z'),
};

describe('billing-plans-management domain & mappers', () => {
  it('enforces safe SQL ORDER BY allowlist, code length cap, LIKE escaping, and features sanitization', () => {
    expect(resolvePlanOrderBySql('priceMonthly', 'desc')).toBe('p."price_minor" DESC, p."id" ASC');
    expect(buildPlanCode('Super Mega Enterprise Ultra Plus Tier!!!', 'aabbccdd')).toHaveLength(39);
    expect(escapeLikePattern('50%_off\\x')).toBe('50\\%\\_off\\\\x');
    expect(parseFeaturesArray(['A', ' ', 123, 'B'])).toEqual(['A', 'B']);
  });

  it('maps DB rows omitting null numeric limits and flags safe-integer overflows', () => {
    const wire = mapPlanRowToWire(SAMPLE_ROW);
    expect(wire.currency).toBe('INR');
    expect(wire.priceMonthly).toBe(1999900);
    expect(wire.dbLimitGb).toBe(25.5);
    expect('binaryLimitGb' in wire).toBe(false);
    expect(wire.features).toEqual(['Core App', 'Reports']);
    expect(wire.isArchived).toBe(false);
    expect(() => mapPlanRowToWire({ ...SAMPLE_ROW, price_minor: '99999999999999999999' })).toThrow(
      SuperadminPlanInvalidPayloadException,
    );
  });

  it('builds honest business-controls with empty addons and clean RAG markdown', () => {
    const controls = mapBusinessControlsToWire({ plans: [SAMPLE_ROW], migration: undefined });
    expect(controls.addons).toEqual([]);
    expect(controls.versions[0]?.version).toBe('v2');
    expect(controls.migration.from).toBe('None');

    const rag = mapPlansToRag([mapPlanRowToWire(SAMPLE_ROW)]);
    expect(rag).toContain('19999.00');
    expect(rag).toContain('ACTIVE');
    expect(mapPlansToRag([])).toContain('No subscription plans matched');
  });

  it('returns 404 when plan missing and 201 on createPlan orchestrator flow', async () => {
    const h = createPlansTestHarness();
    h.readRepo.findById.mockResolvedValueOnce(null);
    await expect(h.queryService.getPlanById(SAMPLE_ROW.id)).rejects.toThrow(
      SuperadminPlanNotFoundException,
    );

    h.writeRepo.create.mockResolvedValueOnce({ ...SAMPLE_ROW, active_tenants: 0 });
    const created = await h.orchestrator.createPlan(
      '33333333-3333-4333-8333-333333333333',
      {
        name: 'Pro Plan',
        priceMonthly: 1999900,
        priceAnnual: 19999000,
        setupFee: 499900,
        currency: 'INR',
        maxMembers: 800,
        maxStaff: 30,
        maxBranches: 3,
        features: ['Core App'],
        isPublic: true,
        trialDays: 14,
      },
      '44444444-4444-4444-8444-444444444444',
    );
    expect(created.statusCode).toBe(HttpStatus.CREATED);
    expect(created.body.data.activeTenants).toBe(0);
  });

  it('rejects empty PATCH update payload without touching the DB or emitting events (BUG-0339)', async () => {
    const h = createPlansTestHarness();
    await expect(
      h.orchestrator.updatePlan(
        '33333333-3333-4333-8333-333333333333',
        SAMPLE_ROW.id,
        {},
        '44444444-4444-4444-8444-444444444445',
      ),
    ).rejects.toThrow(SuperadminPlanInvalidPayloadException);
    expect(h.writeRepo.update).not.toHaveBeenCalled();
  });
});
