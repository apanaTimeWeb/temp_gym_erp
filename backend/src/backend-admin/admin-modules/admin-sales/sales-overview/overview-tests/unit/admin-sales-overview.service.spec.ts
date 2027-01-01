// RESPONSIBILITY: Unit tests for sales-overview controller, date-window presets, BIGINT bucket merge, referral mapping, RAG output, and error guards.
// FLOW: Jest -> createSalesOverviewHarness() (zero Selenium/E2E/HTTP API testing).

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import { SalesOverviewDateRange } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';
import {
  assertOptionalIsoCurrency,
  normalizeTimezone,
  resolveOverviewDateWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-domain/admin-sales-overview.domain';
import {
  SalesOverviewBranchNotFoundException,
  SalesOverviewInvalidCurrencyException,
  SalesOverviewInvalidIdException,
  SalesOverviewInvalidRangeException,
  SalesOverviewQueryFailedException,
  SalesOverviewUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-exceptions/admin-sales-overview.exceptions';
import {
  mapReferralSourcesToRag,
  mapSalesOverviewToRag,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-mappers/admin-sales-overview-rag.mapper';
import { mergeOverviewSeries } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-mappers/admin-sales-overview.mapper';
import {
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_BRANCH_ID,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-tests/fixtures/admin-sales-overview-mock-scenarios';
import { createSalesOverviewHarness } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-tests/harness/sales-overview.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-sales-test',
  permVersion: 1,
};

describe('AdminSalesOverviewQueryController & QueryService', () => {
  it('resolves presets in tenant timezone, validates custom bounds, and rejects >366 day spans or bad currency', () => {
    const fixedNow = new Date('2026-10-15T12:00:00.000Z');
    const thisMonth = resolveOverviewDateWindow(SalesOverviewDateRange.THIS_MONTH, 'Asia/Kolkata', undefined, undefined, fixedNow);
    expect(thisMonth).toEqual({ range: 'THIS_MONTH', timezone: 'Asia/Kolkata', granularity: 'DAY', startDate: '2026-10-01', endDate: '2026-10-31' });
    const lastMonth = resolveOverviewDateWindow(SalesOverviewDateRange.LAST_MONTH, 'Invalid/Zone', undefined, undefined, fixedNow);
    expect(lastMonth.timezone).toBe('Asia/Kolkata');
    expect(lastMonth.startDate).toBe('2026-09-01');
    expect(lastMonth.endDate).toBe('2026-09-30');
    const customLong = resolveOverviewDateWindow(SalesOverviewDateRange.CUSTOM, 'UTC', '2026-01-01', '2026-06-30', fixedNow);
    expect(customLong.granularity).toBe('MONTH');

    expect(normalizeTimezone('America/New_York')).toBe('America/New_York');
    expect(() => resolveOverviewDateWindow(SalesOverviewDateRange.CUSTOM, 'UTC', '2026-10-10', '2026-10-01')).toThrow(SalesOverviewInvalidRangeException);
    expect(() => resolveOverviewDateWindow(SalesOverviewDateRange.CUSTOM, 'UTC', '2025-01-01', '2026-12-31')).toThrow(SalesOverviewInvalidRangeException);
    expect(() => resolveOverviewDateWindow(SalesOverviewDateRange.CUSTOM, 'UTC', '2026-02-30', '2026-03-01')).toThrow(SalesOverviewInvalidRangeException);
    expect(assertOptionalIsoCurrency('usd')).toBe('USD');
    expect(() => assertOptionalIsoCurrency('xx')).toThrow(SalesOverviewInvalidCurrencyException);
  });

  it('rejects unauthenticated calls with 401 and bad/foreign branchId with 400/404', async () => {
    const h = await createSalesOverviewHarness();
    await expect(h.queryController.fetchOverview(undefined, {})).rejects.toThrow(SalesOverviewUnauthenticatedException);
    await expect(h.queryController.fetchReferralSources(undefined, {})).rejects.toThrow(SalesOverviewUnauthenticatedException);
    await expect(h.queryController.fetchOverview(ACTOR, { branchId: 'g1' })).rejects.toThrow(SalesOverviewInvalidIdException);

    h.readRepo.existsActiveBranch.mockResolvedValueOnce(false);
    await expect(h.queryController.fetchOverview(ACTOR, { branchId: FIXTURE_BRANCH_ID })).rejects.toThrow(SalesOverviewBranchNotFoundException);
  });

  it('merges settled payment revenue + newMembers preserving genuine zeros, mixed-currency flag, cache hit, and RAG output', async () => {
    const merged = mergeOverviewSeries(
      [{ bucket_date: '2026-10-01', revenue_minor: '450000' }],
      [{ bucket_date: '2026-10-01', new_members: 2 }, { bucket_date: '2026-10-02', new_members: 1 }],
      'INR',
    );
    expect(merged).toEqual([
      { date: '2026-10-01', revenue: 450000, newMembers: 2, revenueMinor: '450000', currency: 'INR' },
      { date: '2026-10-02', revenue: 0, newMembers: 1, revenueMinor: '0', currency: 'INR' },
    ]);

    const h = await createSalesOverviewHarness();
    h.readRepo.queryCurrencyTotals.mockResolvedValueOnce([
      { currency: 'INR', revenue_minor: '450000', transaction_count: 2 },
      { currency: 'USD', revenue_minor: '5000', transaction_count: 1 },
    ]);
    h.readRepo.queryPaymentBuckets.mockResolvedValueOnce([{ bucket_date: '2026-10-01', revenue_minor: '450000' }]);
    h.readRepo.queryMemberBuckets.mockResolvedValueOnce([{ bucket_date: '2026-10-02', new_members: 1 }]);

    const res = await h.queryController.fetchOverview(ACTOR, { range: SalesOverviewDateRange.THIS_MONTH });
    expect(res.success).toBe(true);
    expect(res.data.hasMixedCurrencies).toBe(true);
    expect(res.data.currency).toBe('INR');
    expect(res.data.monthlyRevenue).toHaveLength(2);
    expect(mapSalesOverviewToRag(res.data)).toContain('mixedCurrencies=true');
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);

    h.redisCache.get.mockResolvedValueOnce({ status: CACHE_HEADER_VALUES.MISS, value: null }).mockResolvedValueOnce({ status: CACHE_HEADER_VALUES.HIT, value: res.data });
    const cached = await h.queryController.fetchOverview(ACTOR, { range: SalesOverviewDateRange.THIS_MONTH });
    expect(cached.data.currency).toBe('INR');
  });

  it('returns referral array matching FE schema, RAG markdown, and safe 500 on DB failure', async () => {
    const h = await createSalesOverviewHarness();
    h.referralRepo.queryReferralRevenueRows.mockResolvedValueOnce([
      { source: 'Instagram', source_code: 'INSTAGRAM', currency: 'INR', revenue_minor: '300000', transaction_count: 2 },
    ]);
    const ok = await h.queryController.fetchReferralSources(ACTOR, { range: SalesOverviewDateRange.THIS_MONTH });
    expect(ok.data).toEqual([
      { source: 'Instagram', sourceCode: 'INSTAGRAM', revenue: 300000, revenueMinor: '300000', currency: 'INR', transactionCount: 2 },
    ]);
    expect(mapReferralSourcesToRag(ok.data)).toContain('INSTAGRAM');
    expect(mapReferralSourcesToRag([])).toContain('No attributed revenue');

    h.readRepo.getTenantTimezone.mockRejectedValueOnce(new Error('PG secret'));
    await expect(h.queryController.fetchReferralSources(ACTOR, {})).rejects.toThrow(SalesOverviewQueryFailedException);
  });
});
