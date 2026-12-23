// RESPONSIBILITY: Unit tests for UTC window bounds, honest defaults, wildcard escaping, and PII-free RAG mapping (Gate 8).
// FLOW: Jest -> window resolver + Mapper + ReadRepository + QueryService -> strict assertions.

import { SuperadminCancellationsInvalidDateRangeException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-exceptions/superadmin-analytics-reports-cancellations.exceptions';
import { mapCancellationsToRag } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-mappers/superadmin-analytics-reports-cancellations-rag.mapper';
import { SuperadminAnalyticsReportsCancellationsMapper } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-mappers/superadmin-analytics-reports-cancellations.mapper';
import { SuperadminAnalyticsReportsCancellationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-repositories/superadmin-analytics-reports-cancellations-read.repository';
import { SuperadminAnalyticsReportsCancellationsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-services/superadmin-analytics-reports-cancellations-query.service';
import { resolveCancellationUtcWindow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-services/superadmin-analytics-reports-cancellations-window.utils';

import type { RawCancellationReportRow } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-types/superadmin-analytics-reports-cancellations.types';
import type { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

const RAW_ROW: RawCancellationReportRow = {
  id: '66666666-6666-4666-8666-666666666601',
  gym_name: null,
  owner_name: 'Private Owner Name',
  plan_name: null,
  plan_label: 'PRO',
  cancelled_at: new Date('2026-12-15T12:00:00.000Z'),
  reason: null,
  mrr_minor: '200000',
  days_active: 95,
};

describe('analytics-reports-cancellations unit suite', () => {
  const fixedNow = new Date('2026-12-23T10:00:00.000Z');

  it('rejects missing, impossible, and inverted custom bounds and builds UTC half-open windows', () => {
    expect(() => resolveCancellationUtcWindow('CUSTOM', undefined, '2026-12-10', fixedNow)).toThrow(
      SuperadminCancellationsInvalidDateRangeException,
    );
    expect(() =>
      resolveCancellationUtcWindow('CUSTOM', '2026-02-31', '2026-03-01', fixedNow),
    ).toThrow(SuperadminCancellationsInvalidDateRangeException);
    expect(() =>
      resolveCancellationUtcWindow('CUSTOM', '2026-08-01', '2026-07-01', fixedNow),
    ).toThrow(SuperadminCancellationsInvalidDateRangeException);

    const win = resolveCancellationUtcWindow('CUSTOM', '2026-12-01', '2026-12-15', fixedNow);
    expect(win.rangeStart.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(win.rangeEnd.toISOString()).toBe('2026-12-16T00:00:00.000Z');
  });

  it('maps nullable joins honestly without inventing reasons and omits owner PII from RAG output', () => {
    const wire = SuperadminAnalyticsReportsCancellationsMapper.toWire(
      SuperadminAnalyticsReportsCancellationsMapper.toDomain(RAW_ROW),
    );
    expect(wire.gymName).toBe('Deleted Gym');
    expect(wire.plan).toBe('PRO');
    expect(wire.reason).toBe('Not specified');
    expect(wire.cancelledAt).toBe('2026-12-15');
    expect(wire.mrr).toBe(200000);
    expect(wire.daysActive).toBe(95);

    const rag = mapCancellationsToRag([wire]);
    expect(rag).not.toContain('Private Owner Name');
    expect(rag).toContain('reason=Not specified');
    expect(mapCancellationsToRag([])).toContain('No cancelled gyms');
  });

  it('escapes LIKE wildcards on search and plan filters in ReadRepository', async () => {
    const queryMock = jest.fn().mockResolvedValueOnce([RAW_ROW]);
    const masterDb = {
      getDataSource: jest.fn().mockResolvedValue({ query: queryMock }),
    } as unknown as MasterDataSourceProvider;
    const repo = new SuperadminAnalyticsReportsCancellationsReadRepository(masterDb);
    const service = new SuperadminAnalyticsReportsCancellationsQueryService(repo);

    const rows = await service.listCancellations({
      preset: 'CUSTOM',
      startDate: '2026-12-01',
      endDate: '2026-12-23',
      search: '50%_gym\\',
      plan: 'PRO_%',
    });

    expect(rows).toHaveLength(1);
    const params = queryMock.mock.calls[0]?.[1] as unknown[];
    expect(params[2]).toBe('%50\\%\\_gym\\\\%');
    expect(params[3]).toBe('%PRO\\_\\%' + '%');
  });
});
