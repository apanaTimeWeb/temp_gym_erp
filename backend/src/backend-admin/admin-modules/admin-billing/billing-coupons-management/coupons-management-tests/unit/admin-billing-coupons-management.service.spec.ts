// RESPONSIBILITY: Unit tests for billing-coupons-management queries, mutations, expiry guards, cache SHA-256 hash, RAG, and idempotency replay.
// FLOW: Jest -> createCouponsHarness() -> invokes controllers with stubbed repos/infra.

import { createHash } from 'node:crypto';

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES, HTTP_HEADERS } from '@/core/constants/http-headers.constants';

import {
  CouponDateRangeFilter,
  CouponStatusFilter,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';
import {
  assertValidDateRange,
  normalizeAssignedBranches,
  splitCouponDiscount,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-domain/admin-billing-coupons-management.domain';
import {
  CouponsBranchNotFoundException,
  CouponsDuplicateCodeException,
  CouponsExpiredException,
  CouponsInvalidBranchScopeException,
  CouponsInvalidCodeException,
  CouponsInvalidDateRangeException,
  CouponsInvalidDescriptionException,
  CouponsInvalidDiscountException,
  CouponsInvalidUsageLimitException,
  CouponsQueryFailedException,
  CouponsUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-exceptions/admin-billing-coupons-management.exceptions';
import {
  mapCouponBranchesToRag,
  mapCouponsKpisToRag,
  mapCouponsListToRag,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-mappers/admin-billing-coupons-management-rag.mapper';
import {
  CouponDiscountType,
  CouponStatus,
  type CouponEntity,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-repositories/coupon.entity';
import {
  COUPONS_MOCK_SCENARIOS,
  MOCK_COUPON_ITEM,
  MOCK_COUPONS_KPI_FIXTURE,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-tests/fixtures/admin-billing-coupons-management-mock-scenarios';
import {
  createCouponsHarness,
  type CouponsHarness,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-tests/harness/billing-coupons-management.harness';

import type { RawCouponRow } from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import type { Response } from 'express';

const GYM_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const REQ_ID = '99999999-9999-4999-8999-999999999999';
const COUPON_ID = '92000000-0000-4000-8000-000000000001';
const BRANCH_ID = '11111111-1111-4111-8111-111111111111';
const IDEM_KEY = '77777777-7777-4777-8777-777777777777';
const ACTOR: AuthenticatedActor = {
  userId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-1',
  permVersion: 1,
};

function makeRawRow(overrides: Partial<RawCouponRow> = {}): RawCouponRow {
  return {
    id: COUPON_ID,
    gym_id: GYM_ID,
    code: 'WELCOME20',
    description: '20% off',
    discount_type: CouponDiscountType.PERCENT,
    discount_value_minor: 0,
    discount_percent: 20,
    min_order_amount_minor: 100000,
    max_discount_minor: 50000,
    currency: 'INR',
    assigned_branch_ids: ['all'],
    assigned_branch_names: ['All Gyms'],
    valid_from_date: '2026-01-01',
    valid_until_date: '2099-12-31',
    max_uses: 200,
    used_count: 15,
    status: CouponStatus.ACTIVE,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeRes(): { status: jest.Mock; setHeader: jest.Mock } {
  return { status: jest.fn(), setHeader: jest.fn() };
}

function makeCacheMock(): {
  buildKey: jest.Mock;
  get: jest.Mock;
  set: jest.Mock;
  delMany: jest.Mock;
} {
  return {
    buildKey: jest.fn((ns: string, tenant: string, id: string) => `cache:${ns}:${tenant}:${id}`),
    get: jest.fn().mockResolvedValue({ status: 'MISS', value: null }),
    set: jest.fn().mockResolvedValue(undefined),
    delMany: jest.fn().mockResolvedValue(undefined),
  };
}

function makeUowMock(): { execute: jest.Mock; runAfterCommit: () => Promise<void> } {
  const hooks: Array<() => Promise<void> | void> = [];
  const execute = jest.fn(
    async (
      _ds: unknown,
      work: (s: { manager: unknown; onAfterCommit(fn: () => Promise<void> | void): void }) => Promise<unknown>,
    ) => {
      const result = await work({ manager: {}, onAfterCommit: (fn) => { hooks.push(fn); } });
      return result;
    },
  );
  const runAfterCommit = async (): Promise<void> => {
    for (const h of hooks) await h();
  };
  return { execute, runAfterCommit };
}

describe('AdminBillingCouponsManagement Service & Domain', () => {
  it('validates domain rules: Feb-30 rollover, range order, branch exclusivity, discount split', () => {
    expect(() => assertValidDateRange('2026-02-30', '2026-03-10')).toThrow(CouponsInvalidDateRangeException);
    expect(() => assertValidDateRange('2026-06-01', '2026-05-01')).toThrow(CouponsInvalidDateRangeException);
    expect(() => normalizeAssignedBranches(['all', BRANCH_ID])).toThrow(CouponsInvalidBranchScopeException);
    expect(() => normalizeAssignedBranches(['not-a-uuid'])).toThrow(CouponsInvalidBranchScopeException);
    expect(normalizeAssignedBranches([BRANCH_ID, BRANCH_ID])).toEqual([BRANCH_ID]);
    expect(() => splitCouponDiscount(CouponDiscountType.PERCENT, 101)).toThrow(CouponsInvalidDiscountException);
    expect(splitCouponDiscount(CouponDiscountType.FLAT, 50000)).toEqual({ discountValueMinor: 50000, discountPercent: 0 });
    expect(Object.keys(COUPONS_MOCK_SCENARIOS)).toHaveLength(8);
  });

  it('lists coupons with SHA-256 searchHash cache key, KPIs, branch refs, and RAG projections', async () => {
    const cache = makeCacheMock();
    const h: CouponsHarness = await createCouponsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      redisCache: cache,
      readRepo: {
        getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
        findPaginated: jest.fn().mockResolvedValue({ rows: [makeRawRow({ valid_until_date: '2020-01-01' })], total: 1 }),
        getKpis: jest.fn().mockResolvedValue({
          total_coupons: 2, active_coupons: 1, total_redeemed: 15, revenue_lost_minor: 75000, distinct_currencies: 2, primary_currency: 'INR',
        }),
        findBranchRefs: jest.fn().mockResolvedValue([{ id: BRANCH_ID, name: 'Main Branch' }]),
      },
    });

    const list = await h.queryController.fetchCoupons(ACTOR, {
      search: 'WELCOME', status: CouponStatusFilter.ALL, dateRange: CouponDateRangeFilter.ALL_TIME, page: 1, limit: 10,
    });
    expect(list.data[0]?.status).toBe(CouponStatus.EXPIRED);
    const expectedHash = createHash('sha256').update('WELCOME').digest('hex').slice(0, 16);
    const setKey = String(cache.set.mock.calls[0]?.[0] ?? '');
    expect(setKey).toContain(expectedHash);
    expect(setKey).not.toContain('WELCOME');

    const kpis = await h.queryController.fetchKpis(ACTOR, {});
    expect(kpis.revenueLostMinor).toBe(75000);
    expect(kpis.hasMixedCurrencies).toBe(true);

    const refs = await h.queryController.fetchBranchReferences(ACTOR, {});
    expect(refs).toHaveLength(1);
    expect(mapCouponsListToRag([MOCK_COUPON_ITEM])).toContain('WELCOME20');
    expect(mapCouponsKpisToRag(MOCK_COUPONS_KPI_FIXTURE)).toContain('75000 INR');
    expect(mapCouponBranchesToRag(refs)).toContain('Main Branch');
    await h.moduleRef.close();
  });

  it('rejects unauthenticated requests and maps DB errors safely without faking zero', async () => {
    const h = await createCouponsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      redisCache: makeCacheMock(),
      readRepo: {
        getTenantTimezone: jest.fn().mockRejectedValue(new Error('pg password leak')),
      },
    });
    await expect(h.queryController.fetchCoupons(undefined, {})).rejects.toThrow(CouponsUnauthenticatedException);
    await expect(h.queryController.fetchKpis(ACTOR, {})).rejects.toThrow(CouponsQueryFailedException);
    await h.moduleRef.close();
  });

  it('guards expired edit/toggle (409), usageLimit < usedCount (400), missing branch (404), duplicate code (409), and preserves DISABLED on edit', async () => {
    const cache = makeCacheMock();
    const uow = makeUowMock();
    const lockActiveById = jest.fn();
    const updateCoupon = jest.fn().mockResolvedValue(undefined);
    const insertCoupon = jest.fn().mockResolvedValue(COUPON_ID);
    const h = await createCouponsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      unitOfWork: { execute: uow.execute },
      idempotency: {
        executeOnce: (async <T extends Record<string, unknown>>(
          _i: unknown,
          fn: () => Promise<{ statusCode: number; body: T }>,
        ) => ({ replayed: false, ...(await fn()) })) as IdempotencyService['executeOnce'],
      },
      redisCache: cache,
      readRepo: {
        getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
        findBranchRefs: jest.fn().mockResolvedValue([]),
        findById: jest.fn().mockResolvedValue(makeRawRow({ status: CouponStatus.DISABLED })),
      },
      writeRepo: {
        lockActiveById,
        insertCoupon,
        updateCoupon,
        softDeleteCoupon: jest.fn().mockResolvedValue(1),
        recordEventAndAudit: jest.fn().mockResolvedValue(undefined),
      },
    });

    await expect(h.commandController.createCoupon(ACTOR, {
      code: 'NEW20', description: 'Valid desc', type: CouponDiscountType.PERCENT, value: 20,
      minOrderAmount: 0, maxDiscount: 0, usageLimit: 10, assignedGyms: [BRANCH_ID], validFrom: '2026-01-01', validUntil: '2099-01-01',
    }, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(CouponsBranchNotFoundException);

    insertCoupon.mockRejectedValueOnce({ code: '23505' });
    await expect(h.commandController.createCoupon(ACTOR, {
      code: 'DUP20', description: 'Valid desc', type: CouponDiscountType.PERCENT, value: 20,
      minOrderAmount: 0, maxDiscount: 0, usageLimit: 10, assignedGyms: ['all'], validFrom: '2026-01-01', validUntil: '2099-01-01',
    }, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(CouponsDuplicateCodeException);

    lockActiveById.mockResolvedValueOnce({ id: COUPON_ID, status: CouponStatus.ACTIVE, validUntilDate: '2020-01-01', usedCount: 0 } as CouponEntity);
    await expect(h.commandController.toggleCoupon(ACTOR, COUPON_ID, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(CouponsExpiredException);

    lockActiveById.mockResolvedValueOnce({ id: COUPON_ID, status: CouponStatus.ACTIVE, validUntilDate: '2099-01-01', usedCount: 15 } as CouponEntity);
    await expect(h.commandController.updateCoupon(ACTOR, COUPON_ID, { usageLimit: 5 }, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(CouponsInvalidUsageLimitException);

    lockActiveById.mockResolvedValueOnce({
      id: COUPON_ID, code: 'THANE25', status: CouponStatus.DISABLED, discountType: CouponDiscountType.PERCENT,
      discountPercent: 25, discountValueMinor: 0, validFromDate: '2026-01-01', validUntilDate: '2099-01-01', usedCount: 0,
    } as CouponEntity);
    const updated = await h.commandController.updateCoupon(ACTOR, COUPON_ID, { description: 'Updated text' }, IDEM_KEY, undefined, makeRes() as unknown as Response);
    expect(updated.data.status).toBe(CouponStatus.DISABLED);
    const patchArg = updateCoupon.mock.calls[0]?.[3] as Record<string, unknown>;
    expect(patchArg).not.toHaveProperty('status');
    expect(cache.delMany).not.toHaveBeenCalled();
    await uow.runAfterCommit();
    expect(cache.delMany).toHaveBeenCalledTimes(1);
    expect(cache.set).toHaveBeenCalledTimes(1);
    await h.moduleRef.close();
  });

  it('sets X-Cache: IDEMPOTENCY_HIT header on replayed mutation', async () => {
    const res = makeRes();
    const h = await createCouponsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      idempotency: {
        executeOnce: jest.fn().mockResolvedValue({
          replayed: true, statusCode: HttpStatus.OK,
          body: { success: true, message: 'ok', data: null, requestId: REQ_ID },
        }),
      },
    });
    const out = await h.commandController.deleteCoupon(ACTOR, COUPON_ID, IDEM_KEY, undefined, res as unknown as Response);
    expect(out.data).toBeNull();
    expect(res.status).toHaveBeenCalledWith(HttpStatus.OK);
    expect(res.setHeader).toHaveBeenCalledWith(HTTP_HEADERS.X_CACHE, CACHE_HEADER_VALUES.IDEMPOTENCY_HIT);
    await h.moduleRef.close();
  });

  it('rejects HTML-only code/description (BUG-0383) and skips outbox on empty PATCH (BUG-0385)', async () => {
    const uow = makeUowMock();
    const updateCoupon = jest.fn();
    const recordEventAndAudit = jest.fn();
    const h = await createCouponsHarness({
      tenantContext: { getGymId: () => GYM_ID, getRequestId: () => REQ_ID },
      tenantDbManager: { getCurrentTenantDataSource: jest.fn().mockResolvedValue({}) },
      unitOfWork: { execute: uow.execute },
      idempotency: {
        executeOnce: (async <T extends Record<string, unknown>>(
          _i: unknown,
          fn: () => Promise<{ statusCode: number; body: T }>,
        ) => ({ replayed: false, ...(await fn()) })) as IdempotencyService['executeOnce'],
      },
      readRepo: {
        getTenantTimezone: jest.fn().mockResolvedValue('Asia/Kolkata'),
        findById: jest.fn().mockResolvedValue(makeRawRow()),
      },
      writeRepo: {
        lockActiveById: jest.fn().mockResolvedValue({
          id: COUPON_ID, code: 'WELCOME20', status: CouponStatus.ACTIVE,
          validFromDate: '2026-01-01', validUntilDate: '2099-12-31', usedCount: 0,
        } as CouponEntity),
        updateCoupon,
        recordEventAndAudit,
      },
    });
    const base = {
      code: 'NEW20', description: 'Valid description', type: CouponDiscountType.PERCENT, value: 20,
      minOrderAmount: 0, maxDiscount: 0, usageLimit: 10, assignedGyms: ['all'], validFrom: '2026-01-01', validUntil: '2099-01-01',
    };
    await expect(h.commandController.createCoupon(ACTOR, { ...base, code: '<b></b>' }, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(CouponsInvalidCodeException);
    await expect(h.commandController.createCoupon(ACTOR, { ...base, description: '<b></b>' }, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(CouponsInvalidDescriptionException);
    await expect(h.commandController.updateCoupon(ACTOR, COUPON_ID, { code: '<b></b>' }, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(CouponsInvalidCodeException);
    await expect(h.commandController.updateCoupon(ACTOR, COUPON_ID, { description: '<b></b>' }, IDEM_KEY, undefined, makeRes() as unknown as Response)).rejects.toThrow(CouponsInvalidDescriptionException);

    const noop = await h.commandController.updateCoupon(ACTOR, COUPON_ID, {}, IDEM_KEY, undefined, makeRes() as unknown as Response);
    expect(noop.data.id).toBe(COUPON_ID);
    expect(updateCoupon).not.toHaveBeenCalled();
    expect(recordEventAndAudit).not.toHaveBeenCalled();
    await h.moduleRef.close();
  });
});
