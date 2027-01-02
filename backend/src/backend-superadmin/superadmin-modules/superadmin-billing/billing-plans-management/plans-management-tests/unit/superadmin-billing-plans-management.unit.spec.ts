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
  SuperadminPlanConflictException,
  SuperadminPlanInvalidPayloadException,
  SuperadminPlanNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-exceptions/superadmin-billing-plans-management.exceptions';
import { mapPlansToRag } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-mappers/superadmin-billing-plans-management-rag.mapper';
import {
  mapBusinessControlsToWire,
  mapPlanRowToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-mappers/superadmin-billing-plans-management.mapper';
import { SuperadminBillingPlanUpgradesService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-services/superadmin-billing-plan-upgrades.service';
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

  it('blocks upgrade approval for deleted gyms, rejects int4 price overflow, and preserves remaining paid days', async () => {
    const queries: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: jest.fn<Promise<unknown[]>, [string, unknown[]?]>(async (sql: string, params?: unknown[]) => {
        queries.push({ sql, params });
        if (sql.includes('INNER JOIN "platform_gyms"')) return [];
        return [];
      }),
      getRepository: jest.fn(() => ({ insert: jest.fn().mockResolvedValue({}) })),
      insert: jest.fn().mockResolvedValue({}),
    };
    const svc = new SuperadminBillingPlanUpgradesService(
      { getDataSource: async () => ({}) } as never,
      { execute: async (_ds: unknown, fn: (s: { manager: unknown }) => Promise<unknown>) => fn({ manager }) } as never,
      { executeOnce: async (_in: unknown, fn: () => Promise<unknown>) => fn() } as never,
    );

    await expect(
      svc.approveUpgradeRequest('actor-1', 'SUPERADMIN', '11111111-1111-4111-8111-111111111199', { note: 'ok' }, '44444444-4444-4444-8444-444444444446'),
    ).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
    expect(queries[0]?.sql).toContain('INNER JOIN "platform_gyms" g ON g."id" = ur."gym_id" AND g."deleted_at" IS NULL');
    expect(queries[0]?.sql).toContain('FOR UPDATE OF ur');

    // Overflow price guard (> int4 max) must throw Conflict.
    manager.query.mockImplementation(async (sql: string, params?: unknown[]) => {
      queries.push({ sql, params });
      if (sql.includes('INNER JOIN "platform_gyms"')) {
        return [{ id: 'req-1', gym_id: 'gym-1', requested_plan_id: 'plan-1', status: 'PENDING', note: null }];
      }
      if (sql.includes('FROM "platform_saas_plans"')) {
        return [{ id: 'plan-1', name: 'Giant', price_minor: 3_000_000_000, price_annual_minor: 0, billing_cycle: 'MONTHLY', currency: 'INR' }];
      }
      return [];
    });
    await expect(
      svc.approveUpgradeRequest('actor-1', 'SUPERADMIN', '11111111-1111-4111-8111-111111111198', { note: 'ok' }, '44444444-4444-4444-8444-444444444447'),
    ).rejects.toBeInstanceOf(SuperadminPlanConflictException);

    // Remaining paid days (10 days in the future) must carry over on upgrade.
    const futureExpiry = new Date(Date.now() + 10 * 86_400_000);
    queries.length = 0;
    manager.query.mockImplementation(async (sql: string, params?: unknown[]) => {
      queries.push({ sql, params });
      if (sql.includes('INNER JOIN "platform_gyms"')) {
        return [{ id: 'req-2', gym_id: 'gym-2', requested_plan_id: 'plan-2', status: 'PENDING', note: null }];
      }
      if (sql.includes('FROM "platform_saas_plans"')) {
        return [{ id: 'plan-2', name: 'Pro', price_minor: 199900, price_annual_minor: 0, billing_cycle: 'MONTHLY', currency: 'INR' }];
      }
      if (sql.includes('SELECT "id", "expires_at" FROM "platform_saas_subscriptions"')) {
        return [{ id: 'sub-2', expires_at: futureExpiry.toISOString() }];
      }
      return [{ id: 'inv-2' }];
    });
    const approved = await svc.approveUpgradeRequest('actor-1', 'SUPERADMIN', '11111111-1111-4111-8111-111111111197', { note: 'ok' }, '44444444-4444-4444-8444-444444444448');
    const subUpdate = queries.find((q) => q.sql.includes('UPDATE "platform_saas_subscriptions"'));
    const nextExpiry = subUpdate?.params?.[5] as Date;
    expect(nextExpiry.getTime()).toBeGreaterThan(futureExpiry.getTime() + 29 * 86_400_000);
    expect(approved.statusCode).toBe(HttpStatus.OK);
  });
});
