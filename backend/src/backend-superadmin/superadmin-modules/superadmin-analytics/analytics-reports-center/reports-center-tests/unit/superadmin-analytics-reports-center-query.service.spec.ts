// RESPONSIBILITY: Unit tests for UTC window resolver, 60-month cap, signed netRevenue mapping, empty-window handling, and PII-free RAG (Gate 8).
// FLOW: Jest -> window resolver + Mapper + QueryService -> strict assertions.

import { SuperadminReportsCenterInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-exceptions/superadmin-analytics-reports-center.exceptions';
import { mapRevenueReportToRag } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-mappers/superadmin-analytics-reports-center-rag.mapper';
import { SuperadminAnalyticsReportsCenterMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-mappers/superadmin-analytics-reports-center.mapper';
import { SuperadminAnalyticsReportsCenterReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-repositories/superadmin-analytics-reports-center-read.repository';
import { SuperadminAnalyticsReportsCenterQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-services/superadmin-analytics-reports-center-query.service';
import { resolveRevenueUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-services/superadmin-analytics-reports-center-window.utils';

import type { RawRevenueReportRow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-types/superadmin-analytics-reports-center.types';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

const NEGATIVE_NET_ROW: RawRevenueReportRow = {
  month_label: 'Dec 2026',
  mrr_minor: '300000',
  new_revenue_minor: '100000',
  cancelled_revenue_minor: '250000',
  tenant_count: 2,
};

const ZERO_ROW: RawRevenueReportRow = {
  month_label: 'Dec 2026',
  mrr_minor: '0',
  new_revenue_minor: '0',
  cancelled_revenue_minor: '0',
  tenant_count: 0,
};

describe('analytics-reports-center unit suite', () => {
  const fixedNow = new Date('2026-12-23T10:00:00.000Z');

  it('rejects missing, impossible, and inverted custom bounds and caps seriesStart at 60 months', () => {
    expect(() => resolveRevenueUtcWindow('CUSTOM', undefined, '2026-12-10', fixedNow)).toThrow(
      SuperadminReportsCenterInvalidDateRangeException,
    );
    expect(() => resolveRevenueUtcWindow('CUSTOM', '2026-02-31', '2026-03-01', fixedNow)).toThrow(
      SuperadminReportsCenterInvalidDateRangeException,
    );
    expect(() => resolveRevenueUtcWindow('CUSTOM', '2026-08-01', '2026-07-01', fixedNow)).toThrow(
      SuperadminReportsCenterInvalidDateRangeException,
    );

    const capped = resolveRevenueUtcWindow('CUSTOM', '2015-01-01', '2026-12-31', fixedNow);
    expect(capped.seriesStart.toISOString()).toBe('2022-01-01T00:00:00.000Z');
    expect(capped.rangeEnd.toISOString()).toBe('2027-01-01T00:00:00.000Z');

    const lastMonth = resolveRevenueUtcWindow('LAST_MONTH', undefined, undefined, fixedNow);
    expect(lastMonth.rangeStart.toISOString()).toBe('2026-11-01T00:00:00.000Z');
    expect(lastMonth.rangeEnd.toISOString()).toBe('2026-12-01T00:00:00.000Z');
  });

  it('preserves signed negative netRevenue and formats PII-free RAG output', () => {
    const wire = SuperadminAnalyticsReportsCenterMapper.toWire(
      SuperadminAnalyticsReportsCenterMapper.toDomain(NEGATIVE_NET_ROW),
    );
    expect(wire).toEqual({
      month: 'Dec 2026',
      mrr: 300000,
      newRevenue: 100000,
      cancelledRevenue: 250000,
      netRevenue: -150000,
      tenantCount: 2,
    });
    expect(mapRevenueReportToRag([wire])).toContain('net=-150000');
    expect(mapRevenueReportToRag([])).toContain('No subscription revenue activity');
  });

  it('returns genuine [] when window has zero activity and retains free active tenants', async () => {
    const queryMock = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([ZERO_ROW])
      .mockResolvedValueOnce([{ currency: 'USD' }])
      .mockResolvedValueOnce([
        {
          month_label: 'Dec 2026',
          mrr_minor: '0',
          new_revenue_minor: '0',
          cancelled_revenue_minor: '0',
          tenant_count: 1,
        },
      ]);
    const masterDb = {
      getDataSource: jest.fn().mockResolvedValue({ query: queryMock }),
    } as unknown as MasterDataSourceProvider;
    const repo = new SuperadminAnalyticsReportsCenterReadRepository(masterDb);
    const service = new SuperadminAnalyticsReportsCenterQueryService(repo);

    await expect(service.listRevenueReport({ preset: 'THIS_MONTH' })).resolves.toEqual([]);
    const freeActive = await service.listRevenueReport({ preset: 'THIS_MONTH' });
    expect(freeActive).toHaveLength(1);
    expect(freeActive[0]?.tenantCount).toBe(1);
    expect(queryMock.mock.calls[1]?.[1]?.[0]).toBe('INR');
    expect(queryMock.mock.calls[3]?.[1]?.[0]).toBe('USD');
  });
});
