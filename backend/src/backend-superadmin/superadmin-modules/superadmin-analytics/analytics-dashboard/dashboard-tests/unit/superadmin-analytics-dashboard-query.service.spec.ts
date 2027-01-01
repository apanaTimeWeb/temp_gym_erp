// RESPONSIBILITY: Unit tests for UTC window resolution, honest SaaS KPI math (empty DB, churn, LTV, CAC=0), and RAG projection (Gate 8).
// FLOW: Jest -> resolveAnalyticsUtcWindow + Mapper + QueryService -> strict assertions.

import { SuperadminAnalyticsInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-exceptions/superadmin-analytics-dashboard.exceptions';
import { mapAnalyticsDashboardToRag } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-mappers/superadmin-analytics-dashboard-rag.mapper';
import { SuperadminAnalyticsDashboardMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-mappers/superadmin-analytics-dashboard.mapper';
import { SuperadminAnalyticsDashboardReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-repositories/superadmin-analytics-dashboard-read.repository';
import { SuperadminAnalyticsDashboardQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-services/superadmin-analytics-dashboard-query.service';
import { resolveAnalyticsUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-services/superadmin-analytics-dashboard-window.utils';

describe('analytics-dashboard unit suite', () => {
  const fixedNow = new Date('2026-12-23T12:00:00.000Z');

  it('validates custom UTC bounds, rejects impossible/inverted dates, and caps yearly series at 60 months', () => {
    expect(() => resolveAnalyticsUtcWindow('custom', undefined, '2026-12-01', fixedNow)).toThrow(
      SuperadminAnalyticsInvalidDateRangeException,
    );
    expect(() => resolveAnalyticsUtcWindow('custom', '2026-02-31', '2026-03-01', fixedNow)).toThrow(
      SuperadminAnalyticsInvalidDateRangeException,
    );
    expect(() => resolveAnalyticsUtcWindow('custom', '2026-05-01', '2026-04-01', fixedNow)).toThrow(
      SuperadminAnalyticsInvalidDateRangeException,
    );

    const custom = resolveAnalyticsUtcWindow('custom', '2026-01-01', '2026-01-31', fixedNow);
    expect(custom.rangeStart.toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(custom.rangeEnd.toISOString()).toBe('2026-02-01T00:00:00.000Z');

    const yearly = resolveAnalyticsUtcWindow(
      'yearly',
      undefined,
      undefined,
      fixedNow,
      new Date('2018-01-01T00:00:00.000Z'),
    );
    expect(yearly.rangeStart.toISOString()).toBe('2022-01-01T00:00:00.000Z');
  });

  it('computes honest KPIs with zero NaN/Infinity on empty DB and CAC=0', () => {
    const empty = SuperadminAnalyticsDashboardMapper.toWire(
      SuperadminAnalyticsDashboardMapper.toDomain({
        currency: 'INR',
        current: { mrr_minor: '0', active_tenants: 0, cancelled_tenants: 0 },
        previous: { mrr_minor: '0', active_tenants: 0, cancelled_tenants: 0 },
        monthlyRows: [],
        planRows: [],
      }),
    );
    expect(empty.metrics.mrr).toBe(0);
    expect(empty.metrics.arr).toBe(0);
    expect(empty.metrics.arpu).toBe(0);
    expect(empty.metrics.ltv).toBe(0);
    expect(empty.metrics.cac).toBe(0);
    expect(empty.metrics.cancellationRate).toBe(0);
    expect(empty.monthly).toEqual([]);

    const real = SuperadminAnalyticsDashboardMapper.toWire(
      SuperadminAnalyticsDashboardMapper.toDomain({
        currency: 'INR',
        current: { mrr_minor: '300000', active_tenants: 3, cancelled_tenants: 1 },
        previous: { mrr_minor: '200000', active_tenants: 2, cancelled_tenants: 0 },
        monthlyRows: [
          { month_label: 'Dec 2026', mrr_minor: '300000', tenant_count: 3, cancelled_count: 1 },
        ],
        planRows: [{ plan_name: 'Pro Monthly', revenue_minor: '300000', tenant_count: 3 }],
      }),
    );
    expect(real.metrics.arr).toBe(3600000);
    expect(real.metrics.arpu).toBe(100000);
    expect(real.metrics.cancellationRate).toBe(25);
    expect(real.metrics.ltv).toBe(400000);
    expect(real.metrics.mrrDeltaPercent).toBe(50);
    expect(real.metrics.cancellationDeltaPercent).toBe(25);
    expect(mapAnalyticsDashboardToRag(real)).toContain('MRR (minor):** 300000');
  });

  it('orchestrates parallel repo calls and returns full AnalyticsApiDataWire payload', async () => {
    const readRepo = {
      getMetaBounds: jest.fn().mockResolvedValue({ currency: 'INR', earliestSubMonth: null }),
      getWindowSummary: jest
        .fn()
        .mockResolvedValueOnce({ mrr_minor: '100000', active_tenants: 1, cancelled_tenants: 0 })
        .mockResolvedValueOnce({ mrr_minor: '100000', active_tenants: 1, cancelled_tenants: 0 }),
      getMonthlySeries: jest.fn().mockResolvedValue([]),
      getPlanRevenue: jest.fn().mockResolvedValue([]),
    } as unknown as SuperadminAnalyticsDashboardReadRepository;
    const service = new SuperadminAnalyticsDashboardQueryService(readRepo);
    const out = await service.getRevenueMetrics({ timeRange: 'this_month' });
    expect(out.metrics.currency).toBe('INR');
    expect(out.metrics.mrrDeltaPercent).toBe(0);
    expect(out.metrics.ltv).toBe(0);
  });
});
